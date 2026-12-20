import { describe, expect, it } from 'vitest';
import type { Block, BlockType } from '../types';
import {
    buildBlockTree,
    canMoveBlock,
    deleteBlockSubtree,
    getNodeDepth,
    insertBlock,
    moveBlock,
    patchBlockInTree,
    omitBlocks,
} from './tree';

const block = (id: string, parent_id: string | null = null, position = 0, type: BlockType = 'text'): Block => ({
    id,
    page_id: 'p1',
    type,
    content: { text: id },
    parent_id,
    position,
    version: 1,
    created_at: '2026-01-01T00:00:00.000Z',
    author_id: 'u1',
});

const idsUnder = (blocks: Block[], parentId: string | null) =>
    blocks
        .filter((b) => b.parent_id === parentId)
        .sort((a, b) => a.position - b.position)
        .map((b) => b.id);

// root: a, b, t(toggle)   |   t > c
const base = () => [block('a', null, 0), block('b', null, 1), block('t', null, 2, 'toggle'), block('c', 't', 0)];

// t1 > t2 > t3 (ลึก 3 ชั้นพอดี)  |  root: x
const nested = () => [
    block('t1', null, 0, 'toggle'),
    block('t2', 't1', 0, 'toggle'),
    block('t3', 't2', 0, 'toggle'),
    block('x', null, 1),
];

describe('buildBlockTree', () => {
    it('nests children and sorts by position', () => {
        const tree = buildBlockTree([block('b', null, 1), block('a', null, 0), block('c', 'a', 0)]);
        expect(tree.map((n) => n.id)).toEqual(['a', 'b']);
        expect(tree[0].children.map((n) => n.id)).toEqual(['c']);
    });

    it('treats a block whose parent is missing as a root', () => {
        expect(buildBlockTree([block('x', 'ghost', 0)])).toHaveLength(1);
    });
});

describe('insertBlock', () => {
    it('inserts after the given sibling and reindexes positions', () => {
        const result = insertBlock(base(), block('n'), 'a');
        expect(idsUnder(result, null)).toEqual(['a', 'n', 'b', 't']);
        expect(result.find((b) => b.id === 'n')!.position).toBe(1);
    });

    it('inserts first when afterId is null', () => {
        expect(idsUnder(insertBlock(base(), block('n'), null), null)).toEqual(['n', 'a', 'b', 't']);
    });

    it('appends when afterId does not exist', () => {
        expect(idsUnder(insertBlock(base(), block('n'), 'ghost'), null)).toEqual(['a', 'b', 't', 'n']);
    });

    it('inserts inside a toggle without touching root order', () => {
        const result = insertBlock(base(), block('n', 't'), 'c');
        expect(idsUnder(result, 't')).toEqual(['c', 'n']);
        expect(idsUnder(result, null)).toEqual(['a', 'b', 't']);
    });
});

describe('moveBlock', () => {
    it('reorders within the same parent', () => {
        expect(idsUnder(moveBlock(base(), 'a', null, 'b'), null)).toEqual(['b', 'a', 't']);
    });

    it('moves a block into a toggle and closes the gap in the old parent', () => {
        const result = moveBlock(base(), 'a', 't', null);
        expect(idsUnder(result, 't')).toEqual(['a', 'c']);
        expect(idsUnder(result, null)).toEqual(['b', 't']);
        expect(result.find((b) => b.id === 'b')!.position).toBe(0);
        expect(result.find((b) => b.id === 't')!.position).toBe(1);
    });

    it('moves a block out of a toggle to the root', () => {
        const result = moveBlock(base(), 'c', null, 'a');
        expect(idsUnder(result, null)).toEqual(['a', 'c', 'b', 't']);
        expect(idsUnder(result, 't')).toEqual([]);
    });

    it('ignores moving a block after itself', () => {
        expect(moveBlock(base(), 'a', null, 'a')).toEqual(base());
    });

    it('returns blocks unchanged when the move is illegal', () => {
        expect(moveBlock(base(), 't', 't', null)).toEqual(base());
    });
});

describe('canMoveBlock', () => {
    it('allows moving to the root', () => {
        expect(canMoveBlock(base(), 'c', null).ok).toBe(true);
    });

    it('rejects a target that is not a toggle', () => {
        expect(canMoveBlock(base(), 'a', 'b').ok).toBe(false);
    });

    it('rejects an unknown block', () => {
        expect(canMoveBlock(base(), 'ghost', null).ok).toBe(false);
    });

    it('rejects putting a toggle inside itself', () => {
        expect(canMoveBlock(base(), 't', 't').ok).toBe(false);
    });

    it('rejects putting a toggle inside its own descendant', () => {
        expect(canMoveBlock(nested(), 't1', 't3').ok).toBe(false);
    });

    it('allows nesting up to 3 levels', () => {
        expect(canMoveBlock(nested(), 'x', 't2').ok).toBe(true);
    });

    it('rejects a 4th level', () => {
        expect(canMoveBlock(nested(), 'x', 't3').ok).toBe(false);
    });

    it('counts the height of the moved subtree', () => {
        const blocks = [...nested(), block('y', null, 2, 'toggle'), block('z', 'y', 0)]; // y สูง 2 ชั้น
        expect(canMoveBlock(blocks, 'y', 't2').ok).toBe(false); // 3 + 2 - 1 = 4
        expect(canMoveBlock(blocks, 'y', 't1').ok).toBe(true); // 2 + 2 - 1 = 3
    });
});

describe('getNodeDepth', () => {
    it('counts levels from the root', () => {
        expect(getNodeDepth(nested(), 'x')).toBe(1);
        expect(getNodeDepth(nested(), 't3')).toBe(3);
        expect(getNodeDepth(nested(), 'ghost')).toBe(0);
    });
});

describe('deleteBlockSubtree', () => {
    it('removes the block with all its descendants', () => {
        expect(deleteBlockSubtree(nested(), 't1').map((b) => b.id)).toEqual(['x']);
    });

    it('keeps unrelated blocks', () => {
        expect(deleteBlockSubtree(base(), 't').map((b) => b.id)).toEqual(['a', 'b']);
    });

    it('does nothing for an unknown id', () => {
        expect(deleteBlockSubtree(base(), 'ghost')).toHaveLength(4);
    });
});

describe('patchBlockInTree', () => {
    const tree = () => buildBlockTree(base());

    it('patches only the target block', () => {
        const result = patchBlockInTree(tree(), 'c', { version: 9 });
        expect(result[2].children[0].version).toBe(9);
    });

    it('keeps the same reference for untouched nodes', () => {
        const before = tree();
        const after = patchBlockInTree(before, 'c', { version: 9 });
        expect(after[0]).toBe(before[0]);
        expect(after[2]).not.toBe(before[2]);
    });
});

describe('omitBlocks', () => {
    const tree = () => buildBlockTree(base());

    it('returns the same array when nothing is hidden', () => {
        const t = tree();
        expect(omitBlocks(t, [])).toBe(t);
    });

    it('removes a block together with its subtree', () => {
        expect(omitBlocks(tree(), ['t']).map((n) => n.id)).toEqual(['a', 'b']);
    });

    it('removes a nested block and keeps other references', () => {
        const before = tree();
        const after = omitBlocks(before, ['c']);
        expect(after[2].children).toHaveLength(0);
        expect(after[0]).toBe(before[0]);
    });
});