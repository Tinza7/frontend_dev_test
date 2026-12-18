import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import type { RegisterPayload } from '../../types';
import { ApiError, apiFetch } from '../../api/client';
import { Field } from './Field';
import { validateRegister, type FieldErrors } from './validation';

export function RegisterPage() {
    const [form, setForm] = useState<RegisterPayload>({ username: '', email: '', password: '' });
    const [errors, setErrors] = useState<FieldErrors>({});

    const register = useMutation({
        mutationFn: (payload: RegisterPayload) =>
            apiFetch<{ message: string }>('/api/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
        onError: (error) => {
            // API บอกว่าผิดที่ช่องไหน (เช่น email ซ้ำ) → แสดงใต้ช่องนั้น
            const field = error instanceof ApiError ? (error.data as { field?: keyof RegisterPayload })?.field : undefined;
            if (field) setErrors({ [field]: error.message });
        },
    });

    const update = (key: keyof RegisterPayload) => (value: string) => setForm((f) => ({ ...f, [key]: value }));

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        const found = validateRegister(form);
        setErrors(found);
        if (Object.keys(found).length === 0) register.mutate(form);
    };

    if (register.isSuccess) {
        return (
            <main style={{ maxWidth: 360, margin: '4rem auto' }}>
                <h1>สมัครสมาชิกสำเร็จ</h1>
                <p>{register.data.message}</p>
                <Link to="/login">ไปหน้าเข้าสู่ระบบ</Link>
            </main>
        );
    }

    const hasFieldError = Object.keys(errors).length > 0;

    return (
        <main style={{ maxWidth: 360, margin: '4rem auto' }}>
            <h1>สมัครสมาชิก</h1>
            <form onSubmit={handleSubmit} noValidate>
                <Field label="Username" value={form.username} onChange={update('username')} error={errors.username} />
                <Field label="Email" type="email" value={form.email} onChange={update('email')} error={errors.email} />
                <Field label="Password" type="password" value={form.password} onChange={update('password')} error={errors.password} />
                {register.isError && !hasFieldError && <p role="alert" style={{ color: 'crimson' }}>{register.error.message}</p>}
                <button type="submit" disabled={register.isPending}>
                    {register.isPending ? 'กำลังสมัคร...' : 'สมัครสมาชิก'}
                </button>
            </form>
            <p>มีบัญชีแล้ว? <Link to="/login">เข้าสู่ระบบ</Link></p>
        </main>
    );
}