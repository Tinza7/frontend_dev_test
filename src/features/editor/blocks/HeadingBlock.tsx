import { EditableText } from '../EditableText';
import type { BlockProps } from '../types';

const SIZES = { 1: '2em', 2: '1.5em', 3: '1.17em' } as const;

export function HeadingBlock({ node, api }: BlockProps) {
    const level = node.content.level ?? 1;
    return (
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <EditableText
                value={node.content.text}
                readOnly={api.readOnly}
                placeholder="หัวข้อ"
                style={{ fontSize: SIZES[level], fontWeight: 700 }}
                onCommit={(text) => api.updateContent(node, { text })}
            />
            {!api.readOnly && (
                <select
                    value={level}
                    onChange={(e) => api.updateContent(node, { level: Number(e.target.value) as 1 | 2 | 3 })}
                >
                    {[1, 2, 3].map((l) => <option key={l} value={l}>H{l}</option>)}
                </select>
            )}
        </div>
    );
}