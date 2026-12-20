import { EditableText } from '../EditableText';
import type { BlockProps } from '../types';

export function PostBlock({ node, api }: BlockProps) {
    return (
        <div style={{ borderLeft: '3px solid #888', paddingLeft: 12 }}>
            <small>
                {node.author_name ?? 'Unknown'} · {new Date(node.created_at).toLocaleString('th-TH')}
            </small>
            <EditableText
                value={node.content.text}
                readOnly={api.readOnly}
                placeholder="เขียนโพสต์..."
                onChange={(text) => api.updateContent(node, { text })}
            />
        </div>
    );
}