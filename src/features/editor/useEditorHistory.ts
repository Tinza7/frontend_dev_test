import { useMemo, useRef } from 'react';
import { canMoveBlock } from '../../lib/tree';
import type { Block, BlockContent, BlockTreeNode } from '../../types';

const MAX_HISTORY = 50;
// ข้อความที่พิมพ์ใช้ Undo ของเบราว์เซอร์ในช่องพิมพ์อยู่แล้ว จึงไม่เก็บซ้ำ
const TYPED_KEYS = ['text', 'caption'];

interface Command {
    undo: () => void;
    redo: () => void;
}

interface Position {
    parentId: string | null;
    afterId: string | null;
}

interface Deps {
    getBlocks: () => Block[];
    queue: (node: BlockTreeNode, changes: Partial<BlockContent>) => void;
    move: (block: Block, parentId: string | null, afterId: string | null) => void;
}

// เก็บประวัติการ ติ๊ก / เปลี่ยนระดับหัวข้อ / ใส่รูป / ย้าย block เพื่อ Undo-Redo
export function useEditorHistory(deps: Deps) {
    const latest = useRef(deps);
    latest.current = deps;
    const past = useRef<Command[]>([]);
    const future = useRef<Command[]>([]);

    return useMemo(() => {
        const blocks = () => latest.current.getBlocks();
        const find = (id: string) => blocks().find((b) => b.id === id);

        function record(command: Command) {
            past.current = [...past.current.slice(-(MAX_HISTORY - 1)), command];
            future.current = [];
        }

        // ตอน undo/redo เรียกตัวที่ไม่บันทึกประวัติ เพื่อไม่ให้ประวัติซ้อนกันเอง
        function applyContent(id: string, values: Partial<BlockContent>) {
            const block = find(id);
            if (block) latest.current.queue({ ...block, children: [] }, values);
        }

        function applyMove(id: string, to: Position) {
            const block = find(id);
            if (block && canMoveBlock(blocks(), id, to.parentId).ok) latest.current.move(block, to.parentId, to.afterId);
        }

        return {
            updateContent(node: BlockTreeNode, changes: Partial<BlockContent>) {
                const keys = Object.keys(changes) as (keyof BlockContent)[];
                if (!keys.some((key) => TYPED_KEYS.includes(key))) {
                    const before = Object.fromEntries(keys.map((key) => [key, node.content[key]])) as Partial<BlockContent>;
                    record({ undo: () => applyContent(node.id, before), redo: () => applyContent(node.id, changes) });
                }
                latest.current.queue(node, changes);
            },

            moveTo(block: Block, parentId: string | null, afterId: string | null) {
                const siblings = blocks()
                    .filter((b) => b.parent_id === block.parent_id)
                    .sort((a, b) => a.position - b.position);
                const index = siblings.findIndex((b) => b.id === block.id);
                const from: Position = { parentId: block.parent_id, afterId: index > 0 ? siblings[index - 1].id : null };
                record({
                    undo: () => applyMove(block.id, from),
                    redo: () => applyMove(block.id, { parentId, afterId }),
                });
                latest.current.move(block, parentId, afterId);
            },

            undo() {
                const command = past.current.pop();
                if (!command) return;
                future.current.push(command);
                command.undo();
            },

            redo() {
                const command = future.current.pop();
                if (!command) return;
                past.current.push(command);
                command.redo();
            },
        };
    }, []);
}