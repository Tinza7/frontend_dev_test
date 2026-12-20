import { useDroppable } from '@dnd-kit/core';
import { useDragState, type SlotData } from './BlockDndProvider';
import { memo } from 'react';

export const DropSlot = memo(function DropSlot({ parentId, afterId }: SlotData) {
    const { activeId, verdictFor } = useDragState();
    const data: SlotData = { parentId, afterId };
    const { setNodeRef, isOver } = useDroppable({ id: `slot:${parentId}:${afterId}`, data });

    // ระหว่างลาก: เขียว = วางได้, แดง = วางไม่ได้ (ตัดสินด้วย canMoveBlock)
    const verdict = activeId ? verdictFor(parentId) : null;
    const color = verdict?.ok ? '#4caf50' : '#e53935';

    return (
        <div
            ref={setNodeRef}
            style={{
                height: 8,
                borderRadius: 4,
                background: verdict ? `${color}${isOver ? '99' : '33'}` : 'transparent',
                outline: verdict && isOver ? `2px solid ${color}` : 'none',
            }}
        />
    );
});
