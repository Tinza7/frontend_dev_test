import { useState } from 'react';
import { EditableText } from '../EditableText';
import { TypeMenu } from '../TypeMenu';
import type { BlockProps } from '../types';

export function TextBlock({ node, api }: BlockProps) {
    const [slashOpen, setSlashOpen] = useState(false);
    return (
        <>
            <EditableText
                value={node.content.text}
                readOnly={api.readOnly}
                placeholder="พิมพ์ข้อความ หรือพิมพ์ / เพื่อเลือกชนิด"
                onChange={(text) => {
                    setSlashOpen(text === '/');
                    api.updateContent(node, { text });
                }}
            />
            {slashOpen && <TypeMenu onPick={(type) => api.replaceBlock(node, type)} />}
        </>
    );
}