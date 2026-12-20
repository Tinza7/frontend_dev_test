import { useDraggable } from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';

export function DragHandle({ id }: { id: string }) {
    const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id });
    return (
        <button
            ref={setNodeRef}
            {...attributes}
            {...listeners}
            aria-label="ลากเพื่อย้าย Block"
            style={{
                cursor: isDragging ? 'grabbing' : 'grab',
                touchAction: 'none',
                position: 'relative',
                zIndex: isDragging ? 20 : 'auto',
                transform: CSS.Translate.toString(transform),
            }}
        >
            ⠿
        </button>
    );
}