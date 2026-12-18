import { HttpResponse } from 'msw';
import type {
  Block,
  Page,
  PageShareDetail,
  PageSummary,
  PublicUser,
  User,
} from '../types';
import { getPageAccessRole } from '../lib/permissions';
import { getSimulateErrorRate, readDb, type DbState } from './db';

const TOKEN_PREFIX = 'mock.';
const DEFAULT_TTL_MS = 1000 * 60 * 60 * 4;

export async function simulateLatency(): Promise<void> {
  if (typeof process !== 'undefined' && process.env?.VITEST) return;
  const ms = 200 + Math.floor(Math.random() * 400);
  await new Promise((resolve) => setTimeout(resolve, ms));
}

export function maybeFailRandomly(): HttpResponse<{ message: string }> | null {
  const rate = getSimulateErrorRate();
  if (rate > 0 && Math.random() < rate) {
    return HttpResponse.json(
      { message: 'Simulated server error (จำลองข้อผิดพลาด)' },
      { status: 500 }
    );
  }
  return null;
}

export function toPublicUser(user: User): PublicUser {
  const { password: _, ...rest } = user;
  return rest;
}

export function createToken(userId: string, ttlMs = DEFAULT_TTL_MS): { token: string; expiresAt: number } {
  const expiresAt = Date.now() + ttlMs;
  const payload = btoa(JSON.stringify({ userId, exp: expiresAt }));
  return { token: `${TOKEN_PREFIX}${payload}`, expiresAt };
}

export function requireAuth(
  request: Request,
  db: DbState
): { user: PublicUser } | { error: HttpResponse<{ message: string }> } {
  const authHeader = request.headers.get('Authorization') ?? '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

  if (!token.startsWith(TOKEN_PREFIX)) {
    return {
      error: HttpResponse.json({ message: 'กรุณาเข้าสู่ระบบ' }, { status: 401 }),
    };
  }

  try {
    const parsed = JSON.parse(atob(token.slice(TOKEN_PREFIX.length))) as {
      userId: string;
      exp: number;
    };
    if (!parsed.exp || Date.now() > parsed.exp) {
      return {
        error: HttpResponse.json({ message: 'Session หมดอายุแล้ว' }, { status: 401 }),
      };
    }
    const found = db.users.find((u) => u.id === parsed.userId);
    if (!found || !found.isActive) {
      return {
        error: HttpResponse.json({ message: 'บัญชีไม่พร้อมใช้งาน' }, { status: 401 }),
      };
    }
    return { user: toPublicUser(found) };
  } catch {
    return {
      error: HttpResponse.json({ message: 'Token ไม่ถูกต้อง' }, { status: 401 }),
    };
  }
}

export function toPageSummary(
  page: Page,
  db: DbState,
  user: PublicUser | null
): PageSummary {
  const owner = db.users.find((u) => u.id === page.owner_id);
  const role = getPageAccessRole(user, page) ?? 'viewer';
  return {
    ...page,
    owner_name: owner?.username ?? 'Unknown',
    user_role: role,
  };
}

export function getPageShareDetails(page: Page, db: DbState): PageShareDetail[] {
  return page.shares.map((share) => {
    const u = db.users.find((item) => item.id === share.user_id);
    return {
      ...share,
      username: u?.username ?? 'Unknown',
      email: u?.email ?? '',
    };
  });
}

export function hydrateBlocks(blocks: Block[], users: User[]): Block[] {
  const userMap = new Map(users.map((u) => [u.id, u.username]));
  return blocks.map((b) => ({
    ...b,
    author_name: userMap.get(b.author_id) ?? 'Unknown',
  }));
}

export function resolvePageForUser(
  request: Request,
  pageId: string,
  check: (user: PublicUser, page: Page) => boolean,
  forbiddenMessage: string
):
  | { db: DbState; user: PublicUser; page: Page }
  | { error: HttpResponse<{ message: string }> } {
  const db = readDb();
  const auth = requireAuth(request, db);
  if ('error' in auth) return { error: auth.error };

  const page = db.pages.find((p) => p.id === pageId);
  if (!page) {
    return { error: HttpResponse.json({ message: 'ไม่พบ Page' }, { status: 404 }) };
  }
  if (!check(auth.user, page)) {
    return { error: HttpResponse.json({ message: forbiddenMessage }, { status: 403 }) };
  }
  return { db, user: auth.user, page };
}
