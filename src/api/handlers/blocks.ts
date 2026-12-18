import { http, HttpResponse } from 'msw';
import type { Block, BlockContent, BlockType, Page, PublicUser } from '../../types';
import { canEdit } from '../../lib/permissions';
import {
  MAX_TREE_DEPTH,
  buildBlockTree,
  canMoveBlock,
  deleteBlockSubtree,
  getNodeDepth,
  insertBlock,
  moveBlock,
} from '../../lib/tree';
import { nextId, readDb, writeDb, type DbState } from '../db';
import { hydrateBlocks, maybeFailRandomly, requireAuth, resolvePageForUser, simulateLatency } from '../helpers';

function resolveBlockEditor(
  request: Request,
  blockId: string
): { db: DbState; user: PublicUser; page: Page; block: Block } | { error: HttpResponse<{ message: string }> } {
  const db = readDb();
  const auth = requireAuth(request, db);
  if ('error' in auth) return { error: auth.error };

  const block = db.blocks.find((b) => b.id === blockId);
  if (!block) return { error: HttpResponse.json({ message: 'ไม่พบ Block' }, { status: 404 }) };

  const page = db.pages.find((p) => p.id === block.page_id);
  if (!page || !canEdit(auth.user, page)) {
    return { error: HttpResponse.json({ message: 'ไม่มีสิทธิ์แก้ไข Block นี้' }, { status: 403 }) };
  }
  return { db, user: auth.user, page, block };
}

export const blocksHandlers = [
  http.post('/api/pages/:id/blocks', async ({ request, params }) => {
    await simulateLatency();
    const fail = maybeFailRandomly();
    if (fail) return fail;

    const resolved = resolvePageForUser(request, String(params.id), canEdit, 'ไม่มีสิทธิ์แก้ไข Page นี้');
    if ('error' in resolved) return resolved.error;
    const { db, user, page } = resolved;

    const body = (await request.json()) as {
      type: BlockType;
      content?: BlockContent;
      parent_id?: string | null;
      after_id?: string | null;
    };
    const pageBlocks = db.blocks.filter((b) => b.page_id === page.id);
    const parentId = body.parent_id ?? null;

    if (parentId) {
      const parent = pageBlocks.find((b) => b.id === parentId);
      if (!parent || parent.type !== 'toggle') {
        return HttpResponse.json({ message: 'เพิ่ม Block ลูกได้เฉพาะใน Toggle' }, { status: 400 });
      }
      if (getNodeDepth(pageBlocks, parentId) + 1 > MAX_TREE_DEPTH) {
        return HttpResponse.json({ message: `ซ้อน Block ได้สูงสุด ${MAX_TREE_DEPTH} ชั้น` }, { status: 400 });
      }
    }

    const newBlock: Block = {
      id: nextId('blk'),
      page_id: page.id,
      type: body.type,
      content: body.content ?? { text: '' },
      parent_id: parentId,
      position: 0,
      version: 1,
      created_at: new Date().toISOString(),
      author_id: user.id,
    };

    const updatedPageBlocks = insertBlock(pageBlocks, newBlock, body.after_id ?? null);
    db.blocks = [...db.blocks.filter((b) => b.page_id !== page.id), ...updatedPageBlocks];
    page.updated_at = new Date().toISOString();
    writeDb(db);

    const saved = updatedPageBlocks.find((b) => b.id === newBlock.id)!;
    return HttpResponse.json({ block: hydrateBlocks([saved], db.users)[0] }, { status: 201 });
  }),

  http.patch('/api/blocks/:id', async ({ request, params }) => {
    await simulateLatency();
    const fail = maybeFailRandomly();
    if (fail) return fail;

    const resolved = resolveBlockEditor(request, String(params.id));
    if ('error' in resolved) return resolved.error;
    const { db, page, block } = resolved;

    const body = (await request.json()) as { content: BlockContent; version: number };
    if (block.version !== body.version) {
      return HttpResponse.json(
        { message: 'Block ถูกแก้ไขโดยผู้อื่นก่อนหน้านี้ (Version ไม่ตรง)', latestBlock: hydrateBlocks([block], db.users)[0] },
        { status: 409 }
      );
    }

    block.content = body.content;
    block.version += 1;
    page.updated_at = new Date().toISOString();
    writeDb(db);
    return HttpResponse.json({ block: hydrateBlocks([block], db.users)[0] });
  }),

  http.post('/api/blocks/:id/move', async ({ request, params }) => {
    await simulateLatency();
    const fail = maybeFailRandomly();
    if (fail) return fail;

    const resolved = resolveBlockEditor(request, String(params.id));
    if ('error' in resolved) return resolved.error;
    const { db, page, block } = resolved;

    const body = (await request.json()) as { parent_id: string | null; after_id: string | null; version: number };
    if (block.version !== body.version) {
      return HttpResponse.json(
        { message: 'ตำแหน่ง Block ถูกเปลี่ยนแปลงก่อนหน้านี้ (Version ไม่ตรง)', latestBlock: hydrateBlocks([block], db.users)[0] },
        { status: 409 }
      );
    }

    const pageBlocks = db.blocks.filter((b) => b.page_id === page.id);
    const check = canMoveBlock(pageBlocks, block.id, body.parent_id);
    if (!check.ok) return HttpResponse.json({ message: check.reason }, { status: 400 });

    const moved = moveBlock(pageBlocks, block.id, body.parent_id, body.after_id).map((b) =>
      b.id === block.id ? { ...b, version: b.version + 1 } : b
    );
    db.blocks = [...db.blocks.filter((b) => b.page_id !== page.id), ...moved];
    page.updated_at = new Date().toISOString();
    writeDb(db);
    return HttpResponse.json({ blocks: buildBlockTree(hydrateBlocks(moved, db.users)) });
  }),

  http.delete('/api/blocks/:id', async ({ request, params }) => {
    await simulateLatency();
    const fail = maybeFailRandomly();
    if (fail) return fail;

    const resolved = resolveBlockEditor(request, String(params.id));
    if ('error' in resolved) return resolved.error;
    const { db, page, block } = resolved;

    const pageBlocks = db.blocks.filter((b) => b.page_id === page.id);
    const remaining = deleteBlockSubtree(pageBlocks, block.id);
    db.blocks = [...db.blocks.filter((b) => b.page_id !== page.id), ...remaining];
    page.updated_at = new Date().toISOString();
    writeDb(db);
    return HttpResponse.json({ ok: true });
  }),
];
