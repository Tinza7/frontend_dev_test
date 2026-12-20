import type { Block, BlockTreeNode } from '../types';

export const MAX_TREE_DEPTH = 3;

export function buildBlockTree(blocks: Block[]): BlockTreeNode[] {
  const nodeMap = new Map<string, BlockTreeNode>();
  for (const block of blocks) {
    nodeMap.set(block.id, { ...block, children: [] });
  }
  const roots: BlockTreeNode[] = [];
  for (const node of nodeMap.values()) {
    if (node.parent_id && nodeMap.has(node.parent_id)) {
      nodeMap.get(node.parent_id)!.children.push(node);
    } else {
      roots.push(node);
    }
  }
  const sortRecursive = (items: BlockTreeNode[]) => {
    items.sort((a, b) => a.position - b.position);
    items.forEach((item) => sortRecursive(item.children));
  };
  sortRecursive(roots);
  return roots;
}

export function flattenBlockTree(nodes: BlockTreeNode[]): Block[] {
  const result: Block[] = [];
  const walk = (items: BlockTreeNode[]) => {
    for (const { children, ...block } of items) {
      result.push(block);
      if (children.length > 0) walk(children);
    }
  };
  walk(nodes);
  return result;
}

export function getNodeDepth(blocks: Block[], blockId: string): number {
  const map = new Map(blocks.map((b) => [b.id, b]));
  let depth = 0;
  let currentId: string | null = blockId;
  const seen = new Set<string>();
  while (currentId && map.has(currentId) && !seen.has(currentId)) {
    seen.add(currentId);
    depth += 1;
    currentId = map.get(currentId)!.parent_id;
  }
  return depth;
}

export function getSubtreeHeight(blocks: Block[], rootId: string): number {
  const children = blocks.filter((b) => b.parent_id === rootId);
  if (children.length === 0) return 1;
  return 1 + Math.max(...children.map((c) => getSubtreeHeight(blocks, c.id)));
}

export function isDescendant(
  blocks: Block[],
  ancestorId: string,
  candidateId: string
): boolean {
  const map = new Map(blocks.map((b) => [b.id, b]));
  let currentId: string | null = candidateId;
  const seen = new Set<string>();
  while (currentId && map.has(currentId) && !seen.has(currentId)) {
    if (currentId === ancestorId) return true;
    seen.add(currentId);
    currentId = map.get(currentId)!.parent_id;
  }
  return false;
}

export function collectDescendantIds(blocks: Block[], rootId: string): string[] {
  const ids = [rootId];
  const queue = [rootId];
  while (queue.length > 0) {
    const id = queue.shift()!;
    for (const block of blocks) {
      if (block.parent_id === id && !ids.includes(block.id)) {
        ids.push(block.id);
        queue.push(block.id);
      }
    }
  }
  return ids;
}

export function canMoveBlock(
  blocks: Block[],
  blockId: string,
  targetParentId: string | null
): { ok: true } | { ok: false; reason: string } {
  const target = blocks.find((b) => b.id === blockId);
  if (!target) return { ok: false, reason: 'ไม่พบ Block ที่ต้องการย้าย' };

  if (targetParentId !== null) {
    const parent = blocks.find((b) => b.id === targetParentId);
    if (!parent || parent.type !== 'toggle') {
      return { ok: false, reason: 'วางซ้อนได้เฉพาะใน Toggle เท่านั้น' };
    }
    if (isDescendant(blocks, blockId, targetParentId)) {
      return { ok: false, reason: 'ห้ามวาง Toggle ไว้ใน Block ลูกของตัวเอง' };
    }
  }

  const targetDepth = targetParentId ? getNodeDepth(blocks, targetParentId) + 1 : 1;
  const height = getSubtreeHeight(blocks, blockId);
  if (targetDepth + height - 1 > MAX_TREE_DEPTH) {
    return { ok: false, reason: `ซ้อน Block ได้สูงสุด ${MAX_TREE_DEPTH} ชั้น` };
  }
  return { ok: true };
}

export function patchBlockInTree(
  nodes: BlockTreeNode[],
  id: string,
  patch: Partial<BlockTreeNode>
): BlockTreeNode[] {
  return nodes.map((node) => {
    if (node.id === id) return { ...node, ...patch };
    const children = patchBlockInTree(node.children, id, patch);
    const changed = children.some((child, i) => child !== node.children[i]);
    return changed ? { ...node, children } : node;
  });
}

function reindexSiblings(
  blocks: Block[],
  parentId: string | null,
  orderedIds: string[]
): Block[] {
  const posMap = new Map(orderedIds.map((id, idx) => [id, idx]));
  return blocks.map((b) =>
    b.parent_id === parentId && posMap.has(b.id)
      ? { ...b, position: posMap.get(b.id)! }
      : b
  );
}

function siblingIds(blocks: Block[], parentId: string | null): string[] {
  return blocks
    .filter((b) => b.parent_id === parentId)
    .sort((a, b) => a.position - b.position)
    .map((b) => b.id);
}

// null → ต้นรายการ, หา afterId ไม่เจอ → ท้ายรายการ, เจอ → ต่อจากตัวนั้น
function insertAfter(ids: string[], id: string, afterId: string | null): string[] {
  const afterIdx = afterId === null ? -1 : ids.indexOf(afterId);
  const at = afterId !== null && afterIdx === -1 ? ids.length : afterIdx + 1;
  return [...ids.slice(0, at), id, ...ids.slice(at)];
}

export function insertBlock(blocks: Block[], newBlock: Block, afterId: string | null): Block[] {
  const ids = insertAfter(siblingIds(blocks, newBlock.parent_id), newBlock.id, afterId);
  return reindexSiblings([...blocks, newBlock], newBlock.parent_id, ids);
}

export function moveBlock(
  blocks: Block[],
  blockId: string,
  targetParentId: string | null,
  afterId: string | null
): Block[] {
  const moving = blocks.find((b) => b.id === blockId);
  if (!moving || afterId === blockId || !canMoveBlock(blocks, blockId, targetParentId).ok) return blocks;

  const moved = blocks.map((b) => (b.id === blockId ? { ...b, parent_id: targetParentId } : b));
  const others = siblingIds(moved.filter((b) => b.id !== blockId), targetParentId);
  const placed = reindexSiblings(moved, targetParentId, insertAfter(others, blockId, afterId));

  // ย้ายข้าม parent: จัดลำดับพี่น้องที่เหลือของ parent เดิมให้ต่อเนื่อง
  if (moving.parent_id === targetParentId) return placed;
  return reindexSiblings(placed, moving.parent_id, siblingIds(placed, moving.parent_id));
}

export function deleteBlockSubtree(blocks: Block[], blockId: string): Block[] {
  const toRemove = new Set(collectDescendantIds(blocks, blockId));
  return blocks.filter((b) => !toRemove.has(b.id));
}

// ตัด block (พร้อมลูก) ออกจาก tree โดย node ที่ไม่เกี่ยวข้องยังเป็น reference เดิม
export function omitBlocks(nodes: BlockTreeNode[], ids: string[]): BlockTreeNode[] {
  if (ids.length === 0) return nodes;
  return nodes
    .filter((node) => !ids.includes(node.id))
    .map((node) => {
      const children = omitBlocks(node.children, ids);
      const same = children.length === node.children.length && children.every((c, i) => c === node.children[i]);
      return same ? node : { ...node, children };
    });
}