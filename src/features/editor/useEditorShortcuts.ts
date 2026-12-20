import { useEffect, useRef } from 'react';
import type { Block, BlockType } from '../../types';
import { focusBlock } from './focusBlock';

interface Options {
    enabled: boolean;
    blocks: Block[]; // block ทั้งหน้าแบบ flat
    addBlock: (type: BlockType, parentId: string | null, afterId: string | null, focus?: boolean) => void;
    moveTo: (block: Block, parentId: string | null, afterId: string | null) => void;
    undo: () => void;
    redo: () => void;
}

// Enter = เพิ่ม block ต่อท้าย · Alt+↑/↓ = เลื่อน block · Ctrl+Z / Ctrl+Shift+Z (หรือ Ctrl+Y) = เลิกทำ/ทำซ้ำ
export function useEditorShortcuts(options: Options) {
    const latest = useRef(options);
    latest.current = options;
    const { enabled } = options;

    useEffect(() => {
        if (!enabled) return;

        const shiftBlock = (id: string, direction: -1 | 1) => {
            const { blocks, moveTo } = latest.current;
            const block = blocks.find((b) => b.id === id);
            if (!block) return;
            const siblings = blocks.filter((b) => b.parent_id === block.parent_id).sort((a, b) => a.position - b.position);
            const target = siblings.findIndex((b) => b.id === id) + direction;
            if (target < 0 || target >= siblings.length) return;
            // ขึ้น: วางต่อจากตัวก่อนหน้าของปลายทาง · ลง: วางต่อจากตัวปลายทาง
            const afterId = direction < 0 ? (siblings[target - 1]?.id ?? null) : siblings[target].id;
            moveTo(block, block.parent_id, afterId);
            setTimeout(() => focusBlock(id), 50);
        };

        const addAfter = (id: string) => {
            const { blocks, addBlock } = latest.current;
            const block = blocks.find((b) => b.id === id);
            if (block) addBlock(block.type === 'checklist' ? 'checklist' : 'text', block.parent_id, block.id, true);
        };

        const onKeyDown = (e: KeyboardEvent) => {
            const target = e.target as HTMLElement;
            const inTextField = !!target.closest('textarea, input:not([type=checkbox])');
            const blockId = target.closest<HTMLElement>('[data-block-id]')?.dataset.blockId;
            const mod = e.ctrlKey || e.metaKey;
            const key = e.key.toLowerCase();

            if (mod && !inTextField && (key === 'z' || key === 'y')) {
                e.preventDefault();
                const redo = key === 'y' || e.shiftKey;
                (redo ? latest.current.redo : latest.current.undo)();
            } else if (e.altKey && blockId && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
                e.preventDefault();
                shiftBlock(blockId, e.key === 'ArrowUp' ? -1 : 1);
            } else if (
                e.key === 'Enter' && !e.shiftKey && !mod && !e.altKey && !e.isComposing &&
                target instanceof HTMLTextAreaElement && blockId
            ) {
                e.preventDefault(); // Shift+Enter ยังขึ้นบรรทัดใหม่ในช่องเดิมได้
                addAfter(blockId);
            }
        };

        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [enabled]);
}