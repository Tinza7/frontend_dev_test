import { http, HttpResponse } from 'msw';
import type { Page, ShareRole } from '../../types';
import {
  canDeletePage,
  canEdit,
  canPublish,
  canShare,
  canView,
  getPageAccessRole,
} from '../../lib/permissions';
import { buildBlockTree } from '../../lib/tree';
import { nextId, readDb, writeDb } from '../db';
import {
  getPageShareDetails,
  hydrateBlocks,
  maybeFailRandomly,
  requireAuth,
  resolvePageForUser,
  simulateLatency,
  toPageSummary,
} from '../helpers';

function toSlug(title: string, existingSlugs: Set<string>): string {
  const base =
    title.toLowerCase().trim().replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-') || 'page';
  if (!existingSlugs.has(base)) return base;
  let count = 2;
  while (existingSlugs.has(`${base}-${count}`)) count += 1;
  return `${base}-${count}`;
}

export const pagesHandlers = [
  http.get('/api/pages', async ({ request }) => {
    await simulateLatency();
    const fail = maybeFailRandomly();
    if (fail) return fail;

    const db = readDb();
    const auth = requireAuth(request, db);
    if ('error' in auth) return auth.error;

    const url = new URL(request.url);
    const q = (url.searchParams.get('q') ?? '').trim().toLowerCase();
    const cursor = Number(url.searchParams.get('cursor') ?? '0') || 0;
    const limit = Math.min(50, Number(url.searchParams.get('limit') ?? '10') || 10);

    const accessible = db.pages
      .filter((p) => getPageAccessRole(auth.user, p) !== null)
      .filter((p) => !q || p.title.toLowerCase().includes(q))
      .sort((a, b) => b.updated_at.localeCompare(a.updated_at));

    const slice = accessible.slice(cursor, cursor + limit);
    return HttpResponse.json({
      items: slice.map((p) => toPageSummary(p, db, auth.user)),
      nextCursor: cursor + limit < accessible.length ? cursor + limit : null,
      total: accessible.length,
    });
  }),

  http.post('/api/pages', async ({ request }) => {
    await simulateLatency();
    const fail = maybeFailRandomly();
    if (fail) return fail;

    const db = readDb();
    const auth = requireAuth(request, db);
    if ('error' in auth) return auth.error;

    const body = (await request.json()) as { title?: string };
    const title = body.title?.trim() || 'Untitled Page';
    const now = new Date().toISOString();
    const page: Page = {
      id: nextId('page'),
      title,
      slug: toSlug(title, new Set(db.pages.map((p) => p.slug))),
      owner_id: auth.user.id,
      is_published: false,
      shares: [],
      created_at: now,
      updated_at: now,
    };
    db.pages.push(page);
    writeDb(db);
    return HttpResponse.json({ page: toPageSummary(page, db, auth.user) }, { status: 201 });
  }),

  http.get('/api/pages/:id', async ({ request, params }) => {
    await simulateLatency();
    const resolved = resolvePageForUser(request, String(params.id), canView, 'ไม่มีสิทธิ์เข้าถึง Page นี้');
    if ('error' in resolved) return resolved.error;
    const { db, user, page } = resolved;

    const pageBlocks = hydrateBlocks(db.blocks.filter((b) => b.page_id === page.id), db.users);
    return HttpResponse.json({
      page: { ...toPageSummary(page, db, user), share_details: getPageShareDetails(page, db) },
      blocks: buildBlockTree(pageBlocks),
    });
  }),

  http.patch('/api/pages/:id', async ({ request, params }) => {
    await simulateLatency();
    const fail = maybeFailRandomly();
    if (fail) return fail;

    const resolved = resolvePageForUser(request, String(params.id), canView, 'ไม่มีสิทธิ์เข้าถึง Page นี้');
    if ('error' in resolved) return resolved.error;
    const { db, user, page } = resolved;

    const body = (await request.json()) as {
      title?: string;
      is_published?: boolean;
      addShare?: { email: string; role: ShareRole };
      removeShareUserId?: string;
    };

    if (body.title !== undefined) {
      if (!canEdit(user, page)) return HttpResponse.json({ message: 'ไม่มีสิทธิ์แก้ไขชื่อ Page' }, { status: 403 });
      page.title = body.title.trim() || 'Untitled Page';
    }
    if (body.is_published !== undefined) {
      if (!canPublish(user, page)) return HttpResponse.json({ message: 'ไม่มีสิทธิ์ตั้งค่า Publish' }, { status: 403 });
      page.is_published = body.is_published;
    }
    if (body.addShare) {
      if (!canShare(user, page)) return HttpResponse.json({ message: 'ไม่มีสิทธิ์แชร์ Page' }, { status: 403 });
      const target = db.users.find((u) => u.email.toLowerCase() === body.addShare!.email.trim().toLowerCase() && u.isActive);
      if (!target) return HttpResponse.json({ message: 'ไม่พบผู้ใช้ที่ใช้งานอยู่สำหรับอีเมลนี้' }, { status: 404 });
      if (target.id === page.owner_id) return HttpResponse.json({ message: 'ไม่สามารถแชร์ให้เจ้าของ Page เองได้' }, { status: 400 });
      const existing = page.shares.find((s) => s.user_id === target.id);
      if (existing) existing.role = body.addShare.role;
      else page.shares.push({ user_id: target.id, role: body.addShare.role });
    }
    if (body.removeShareUserId) {
      if (!canShare(user, page)) return HttpResponse.json({ message: 'ไม่มีสิทธิ์จัดการการแชร์' }, { status: 403 });
      page.shares = page.shares.filter((s) => s.user_id !== body.removeShareUserId);
    }

    page.updated_at = new Date().toISOString();
    writeDb(db);
    return HttpResponse.json({
      page: { ...toPageSummary(page, db, user), share_details: getPageShareDetails(page, db) },
    });
  }),

  http.delete('/api/pages/:id', async ({ request, params }) => {
    await simulateLatency();
    const resolved = resolvePageForUser(request, String(params.id), canDeletePage, 'ไม่มีสิทธิ์ลบ Page นี้');
    if ('error' in resolved) return resolved.error;
    const { db, page } = resolved;

    db.pages = db.pages.filter((p) => p.id !== page.id);
    db.blocks = db.blocks.filter((b) => b.page_id !== page.id);
    writeDb(db);
    return HttpResponse.json({ ok: true });
  }),
];
