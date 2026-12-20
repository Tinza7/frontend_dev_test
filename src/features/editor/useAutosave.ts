import { useEffect, useMemo, useRef, useState } from 'react';
import { ApiError, apiFetch } from '../../api/client';
import { patchBlockInTree } from '../../lib/tree';
import type { Block, BlockContent, BlockTreeNode } from '../../types';

const DEBOUNCE_MS = 800;

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error' | 'conflict';

// สิ่งที่ผู้ใช้แก้แล้วแต่ยังไม่ยืนยันว่า server ได้รับ (1 รายการต่อ 1 block)
interface Entry {
    content: BlockContent; // เนื้อหาล่าสุดที่ผู้ใช้พิมพ์
    version: number; // version ที่ใช้ยืนยันตอนบันทึก
    timer?: number;
    sending?: boolean;
    dirty?: boolean; // มีการแก้เพิ่มระหว่างที่กำลังส่ง
    error?: Error;
    conflict?: Block; // เวอร์ชันล่าสุดบน server เมื่อเจอ 409
}

export interface Conflict {
    id: string;
    mine: BlockContent;
    latest: Block;
}

export function useAutosave(patchBlock: (id: string, patch: Partial<BlockTreeNode>) => void) {
    const entries = useRef(new Map<string, Entry>());
    const patchRef = useRef(patchBlock);
    patchRef.current = patchBlock;
    const savedOnce = useRef(false);
    const [, setTick] = useState(0);

    const actions = useMemo(() => {
        const map = entries.current;
        const notify = () => setTick((t) => t + 1);

        function schedule(id: string) {
            const entry = map.get(id);
            if (!entry) return;
            window.clearTimeout(entry.timer);
            entry.timer = window.setTimeout(() => send(id), DEBOUNCE_MS);
        }

        async function send(id: string) {
            const entry = map.get(id);
            if (!entry || entry.sending || entry.conflict) return;
            window.clearTimeout(entry.timer);
            entry.sending = true;
            entry.dirty = false;
            notify();
            try {
                const { block } = await apiFetch<{ block: Block }>(`/api/blocks/${id}`, {
                    method: 'PATCH',
                    body: JSON.stringify({ content: entry.content, version: entry.version }),
                });
                entry.version = block.version; // ใช้ version ใหม่ในการบันทึกครั้งถัดไป
                entry.error = undefined;
                savedOnce.current = true;
                patchRef.current(id, { version: block.version });
                if (entry.dirty) schedule(id); // พิมพ์เพิ่มระหว่างส่ง → ส่งรอบใหม่
                else map.delete(id);
            } catch (e) {
                if (e instanceof ApiError && e.status === 404) map.delete(id); // block ถูกลบไปแล้ว ไม่ต้องแจ้ง
                else if (e instanceof ApiError && e.status === 409) entry.conflict = (e.data as { latestBlock: Block }).latestBlock;
                else entry.error = e instanceof Error ? e : new Error('บันทึกไม่สำเร็จ');
            } finally {
                entry.sending = false;
                notify();
            }
        }

        return {
            // เรียกทุกครั้งที่ผู้ใช้แก้ (พิมพ์/ติ๊ก/เปลี่ยนระดับ): แสดงผลทันที แล้วบันทึกหลังหยุดแก้ 800ms
            queue(node: BlockTreeNode, changes: Partial<BlockContent>) {
                const entry = map.get(node.id) ?? { content: node.content, version: node.version };
                entry.content = { ...entry.content, ...changes };
                entry.dirty = true;
                entry.error = undefined; // พิมพ์ต่อ = ลองบันทึกใหม่อัตโนมัติ
                map.set(node.id, entry);
                patchRef.current(node.id, { content: entry.content });
                if (!entry.conflict && !entry.sending) schedule(node.id);
                notify();
            },

            retry() {
                map.forEach((entry, id) => {
                    if (entry.error) {
                        entry.error = undefined;
                        void send(id);
                    }
                });
            },

            resolve(id: string, choice: 'reload' | 'overwrite') {
                const entry = map.get(id);
                const latest = entry?.conflict;
                if (!entry || !latest) return;
                if (choice === 'reload') {
                    map.delete(id); // ทิ้งของเรา ใช้ของล่าสุด
                    patchRef.current(id, { content: latest.content, version: latest.version });
                    notify();
                } else {
                    entry.version = latest.version; // ยืนยันว่ารู้แล้ว แล้วบันทึกทับ
                    entry.conflict = undefined;
                    void send(id);
                }
            },

            // ข้อมูลใหม่จาก server → เอาสิ่งที่ยังไม่ได้บันทึกทับคืน ข้อความจะไม่หาย
            restoreUnsaved(tree: BlockTreeNode[]) {
                let result = tree;
                map.forEach((entry, id) => {
                    result = patchBlockInTree(result, id, { content: entry.content, version: entry.version });
                });
                return result;
            },

            flushAll() {
                map.forEach((_, id) => void send(id));
            },
        };
    }, []);

    useEffect(() => {
        const warn = (e: BeforeUnloadEvent) => {
            if (entries.current.size > 0) {
                e.preventDefault();
                e.returnValue = '';
            }
        };
        window.addEventListener('beforeunload', warn);
        return () => {
            window.removeEventListener('beforeunload', warn);
            actions.flushAll(); // ออกจากหน้านี้ → ส่งที่ค้างอยู่ทันที
        };
    }, [actions]);

    const list = [...entries.current.entries()];
    const conflicts: Conflict[] = list
        .filter(([, e]) => e.conflict)
        .map(([id, e]) => ({ id, mine: e.content, latest: e.conflict as Block }));
    const failed = list.find(([, e]) => e.error);
    const status: SaveStatus = conflicts.length
        ? 'conflict'
        : failed
            ? 'error'
            : list.length
                ? 'saving'
                : savedOnce.current
                    ? 'saved'
                    : 'idle';

    return { ...actions, status, conflicts, errorMessage: failed?.[1].error?.message };
}