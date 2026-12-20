import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';

interface EditableTextProps {
    value: string;
    readOnly: boolean;
    onCommit: (text: string) => void;
    onDraftChange?: (draft: string) => void;
    placeholder?: string;
    style?: CSSProperties;
}

export function EditableText({ value, readOnly, onCommit, onDraftChange, placeholder, style }: EditableTextProps) {
    const [draft, setDraft] = useState(value);
    const ref = useRef<HTMLTextAreaElement>(null);

    useEffect(() => {
        setDraft(value);
    }, [value]);

    useLayoutEffect(() => {
        const el = ref.current;
        if (!el) return;
        el.style.height = 'auto';
        el.style.height = `${el.scrollHeight}px`;
    }, [draft]);

    if (readOnly) {
        return <p style={{ margin: 0, whiteSpace: 'pre-wrap', ...style }}>{value}</p>;
    }

    return (
        <textarea
            ref={ref}
            rows={1}
            value={draft}
            placeholder={placeholder}
            onChange={(e) => {
                setDraft(e.target.value);
                onDraftChange?.(e.target.value);
            }}
            onBlur={() => draft !== value && onCommit(draft)}
            style={{
                width: '100%', border: 'none', outline: 'none', resize: 'none',
                background: 'transparent', font: 'inherit', color: 'inherit', ...style,
            }}
        />
    );
}