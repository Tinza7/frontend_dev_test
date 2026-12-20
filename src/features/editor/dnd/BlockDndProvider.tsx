import { createContext, useContext, useMemo, useRef, useState, type ReactNode } from 'react';
import {
    DndContext,
    PointerSensor,
    closestCenter,
    useSensor,
    useSensors,
    type DragEndEvent,
    type DragOverEvent,
} from '@dnd-kit/core';
import { canMoveBlock } from '../../../lib/tree';
import type { Block } from '../../../types';

export interface SlotData {
    parentId: string | null;
    afterId: string | null;
}

interface DragState {
    activeId: string | null;
    verdictFor: (parentId: string | null) => ReturnType<typeof canMoveBlock> | null;
}

const DragContext = createContext<DragState>({ activeId: null, verdictFor: () => null });
export const useDragState = () => useContext(DragContext);

interface Props {
    blocks: Block[]; // block ทั้งหน้าแบบ flat ใช้ตรวจกฎ
    onMove: (block: Block, parentId: string | null, afterId: string | null) => void;
    children: ReactNode;
}

export function BlockDndProvider({ blocks, onMove, children }: Props) {
    const blocksRef = useRef(blocks);
    blocksRef.current = blocks; // อ่านค่าล่าสุดโดยไม่ทำให้ context เปลี่ยนทุกครั้งที่พิมพ์
    const [activeId, setActiveId] = useState<string | null>(null);
    const [hint, setHint] = useState('');
    // ลากเกิน 5px ถึงเริ่ม เพื่อให้ปุ่มบนที่จับยังคลิกได้ตามปกติ
    const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

    const state = useMemo<DragState>(
        () => ({
            activeId,
            verdictFor: (parentId) => (activeId ? canMoveBlock(blocksRef.current, activeId, parentId) : null),
        }),
        [activeId]
    );

    const finish = () => {
        setActiveId(null);
        setHint('');
    };

    const handleDragOver = ({ active, over }: DragOverEvent) => {
        const slot = over?.data.current as SlotData | undefined;
        const verdict = slot ? canMoveBlock(blocks, String(active.id), slot.parentId) : null;
        setHint(verdict && !verdict.ok ? verdict.reason : '');
    };

    const handleDragEnd = ({ active, over }: DragEndEvent) => {
        finish();
        const slot = over?.data.current as SlotData | undefined;
        const block = blocks.find((b) => b.id === String(active.id));
        if (!slot || !block || slot.afterId === block.id) return;
        if (!canMoveBlock(blocks, block.id, slot.parentId).ok) return; // ตรวจซ้ำก่อนเรียก API เสมอ
        onMove(block, slot.parentId, slot.afterId);
    };

    return (
        <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragStart={({ active }) => setActiveId(String(active.id))}
            onDragOver={handleDragOver}
            onDragEnd={handleDragEnd}
            onDragCancel={finish}
        >
            <DragContext.Provider value={state}>{children}</DragContext.Provider>
            {hint && (
                <div
                    role="alert"
                    style={{
                        position: 'fixed', bottom: 64, left: '50%', transform: 'translateX(-50%)',
                        background: '#b71c1c', color: '#fff', padding: '8px 16px', borderRadius: 8,
                    }}
                >
                    ⛔ วางตรงนี้ไม่ได้: {hint}
                </div>
            )}
        </DndContext>
    );
}