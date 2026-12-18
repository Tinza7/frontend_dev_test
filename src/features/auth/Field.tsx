interface FieldProps {
    label: string;
    type?: string;
    value: string;
    onChange: (value: string) => void;
    error?: string;
}

export function Field({ label, type = 'text', value, onChange, error }: FieldProps) {
    return (
        <label style={{ display: 'block', marginBottom: 12 }}>
            {label}
            <input
                type={type}
                value={value}
                aria-invalid={!!error}
                onChange={(e) => onChange(e.target.value)}
                style={{ display: 'block', width: '100%', padding: 8 }}
            />
            {error && <small role="alert" style={{ color: 'crimson' }}>{error}</small>}
        </label>
    );
}