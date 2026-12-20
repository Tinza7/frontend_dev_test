import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { Block, BlockTreeNode } from '../../types';
import { useEditorHistory } from './useEditorHistory';

const block = (id: string, position: number, parent_id: string | null = null): Block => ({
    id, page_id: 'p', type: 'checklist', content: { text: id, checked: false },
    parent_id, position, version: 1, created_at: '2026-01-01', author_id: 'u',
});
const asNode = (b: Block): BlockTreeNode => ({ ...b, children: [] });

function setup() {
    const blocks = [block('a', 0), block('b', 1), block('c', 2)];
    const queue = vi.fn();
    const move = vi.fn();
    const { result } = renderHook(() => useEditorHistory({ getBlocks: () => blocks, queue, move }));
    return { blocks, queue, move, history: result.current };
}

describe('useEditorHistory', () => {
    it('undo / redo a checkbox change', () => {
        const { blocks, queue, history } = setup();
        history.updateContent(asNode(blocks[0]), { checked: true });
        expect(queue).toHaveBeenLastCalledWith(expect.objectContaining({ id: 'a' }), { checked: true });
        history.undo();
        expect(queue).toHaveBeenLastCalledWith(expect.objectContaining({ id: 'a' }), { checked: false });
        history.redo();
        expect(queue).toHaveBeenLastCalledWith(expect.objectContaining({ id: 'a' }), { checked: true });
    });

    it('does not record typed text (the browser handles undo inside the textarea)', () => {
        const { blocks, queue, history } = setup();
        history.updateContent(asNode(blocks[0]), { text: 'hello' });
        queue.mockClear();
        history.undo();
        expect(queue).not.toHaveBeenCalled();
    });

    it('undo / redo a move', () => {
        const { blocks, move, history } = setup();
        history.moveTo(blocks[2], null, null); // c ไปต้นรายการ (เดิมอยู่ต่อจาก b)
        expect(move).toHaveBeenLastCalledWith(blocks[2], null, null);
        history.undo();
        expect(move).toHaveBeenLastCalledWith(blocks[2], null, 'b');
        history.redo();
        expect(move).toHaveBeenLastCalledWith(blocks[2], null, null);
    });

    it('a new action clears the redo stack', () => {
        const { blocks, queue, history } = setup();
        history.updateContent(asNode(blocks[0]), { checked: true });
        history.undo();
        history.updateContent(asNode(blocks[1]), { checked: true });
        queue.mockClear();
        history.redo();
        expect(queue).not.toHaveBeenCalled();
    });
});