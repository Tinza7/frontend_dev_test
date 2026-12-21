import { useState } from 'react';
import { BlockList } from '../BlockList';
import { useDragState } from '../dnd/BlockDndProvider';
import { EditableText } from '../EditableText';
import type { BlockProps } from '../types';

export function ToggleBlock({ node, api, depth }: BlockProps) {
    const [open, setOpen] = useState(!node.content.collapsed);
    const { activeId } = useDragState();
    const expanded = open || activeId !== null; // ระหว่างลาก กางทุก Toggle เพื่อให้วางเข้าได้
    return (
        <div>
            <div style={{ display: 'flex', gap: 4, alignItems: 'flex-start' }}>
                <button onClick={() => setOpen(!open)} aria-expanded={expanded} aria-label={expanded ? 'พับ' : 'กาง'}>
                    {expanded ? '▼' : '▶'}
                </button>
                <EditableText
                    value={node.content.text}
                    readOnly={api.readOnly}
                    placeholder="หัวข้อ Toggle"
                    style={{ fontWeight: 600 }}
                    onChange={(text) => api.updateContent(node, { text })}
                />
            </div>
            {expanded && (
                <div style={{ marginLeft: 28 }}>
                    <BlockList nodes={node.children} api={api} parentId={node.id} depth={depth + 1} />
                </div>
            )}
        </div>
    );
}