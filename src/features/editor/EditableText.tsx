import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';

interface EditableTextProps {
    value: string;
    readOnly: boolean;
    onChange: (text: string) => void;
    placeholder?: string;
    style?: CSSProperties;
}

export function EditableText({ value, readOnly, onChange, placeholder, style }: EditableTextProps) {
    const [draft, setDraft] = useState(value);
    const ref = useRef<HTMLTextAreaElement>(null);

    // ค่าจากภายนอกเปลี่ยน (เช่น โหลดเวอร์ชันล่าสุด) → อัปเดตช่องพิมพ์ตาม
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
                onChange(e.target.value);
            }}
            style={{
                width: '100%', border: 'none', outline: 'none', resize: 'none',
                background: 'transparent', font: 'inherit', color: 'inherit', ...style,
            }}
        />
    );
}