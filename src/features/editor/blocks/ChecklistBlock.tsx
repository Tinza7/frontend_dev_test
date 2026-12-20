import { EditableText } from '../EditableText';
import type { BlockProps } from '../types';

export function ChecklistBlock({ node, api }: BlockProps) {
    const checked = !!node.content.checked;
    return (
        <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
            <input
                type="checkbox"
                checked={checked}
                disabled={api.readOnly}
                onChange={(e) => api.updateContent(node, { checked: e.target.checked })}
                style={{ marginTop: 4 }}
            />
            <EditableText
                value={node.content.text}
                readOnly={api.readOnly}
                placeholder="รายการ"
                style={{ textDecoration: checked ? 'line-through' : 'none', opacity: checked ? 0.6 : 1 }}
                onCommit={(text) => api.updateContent(node, { text })}
            />
        </div>
    );
}