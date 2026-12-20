import { useState } from 'react';
import { BlockList } from '../BlockList';
import { EditableText } from '../EditableText';
import type { BlockProps } from '../types';

export function ToggleBlock({ node, api, depth }: BlockProps) {
    const [open, setOpen] = useState(!node.content.collapsed);
    return (
        <div>
            <div style={{ display: 'flex', gap: 4, alignItems: 'flex-start' }}>
                <button onClick={() => setOpen(!open)} aria-expanded={open} aria-label={open ? 'พับ' : 'กาง'}>
                    {open ? '▼' : '▶'}
                </button>
                <EditableText
                    value={node.content.text}
                    readOnly={api.readOnly}
                    placeholder="หัวข้อ Toggle"
                    style={{ fontWeight: 600 }}
                    onChange={(text) => api.updateContent(node, { text })}
                />
            </div>
            {open && (
                <div style={{ marginLeft: 28 }}>
                    <BlockList nodes={node.children} api={api} parentId={node.id} depth={depth + 1} />
                </div>
            )}
        </div>
    );
}