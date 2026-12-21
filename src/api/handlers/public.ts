import { http, HttpResponse } from 'msw';
import { buildBlockTree } from '../../lib/tree';
import { readDb } from '../db';
import { hydrateBlocks, simulateLatency, toPageSummary } from '../helpers';

export const publicHandlers = [
  http.get('/api/public/:slug', async ({ params }) => {
    await simulateLatency();
    const db = readDb();
    const page = db.pages.find((p) => p.slug === params.slug && p.is_published);
    if (!page) {
      return HttpResponse.json({ message: 'ไม่พบหน้าเว็บที่เผยแพร่' }, { status: 404 });
    }
    const pageBlocks = hydrateBlocks(
      db.blocks.filter((b) => b.page_id === page.id),
      db.users
    );
    // ตัด shares / owner_id ออก ไม่เปิดเผยรายชื่อผู้ที่ถูกแชร์ให้คนที่ไม่ได้ login
    const { shares: _shares, owner_id: _owner, ...publicPage } = toPageSummary(page, db, null);
    return HttpResponse.json({
      page: publicPage,
      blocks: buildBlockTree(pageBlocks),
    });
  }),
];
