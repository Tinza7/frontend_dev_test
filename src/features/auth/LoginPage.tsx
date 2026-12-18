import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { ApiError } from '../../api/client';
import { Field } from './Field';
import { useAuth } from './AuthContext';

export function LoginPage() {
    const { user, login } = useAuth();
    const navigate = useNavigate();
    const from = (useLocation().state as { from?: string } | null)?.from ?? '/';
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');

    const mutation = useMutation({
        mutationFn: () => login(email.trim(), password),
        onSuccess: () => navigate(from, { replace: true }),
    });

    if (user) return <Navigate to="/" replace />;

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        mutation.mutate();
    };

    // 403 = บัญชียังไม่ Active (เตือนสีส้ม), อย่างอื่น = รหัสผิด/ผิดพลาด (สีแดง)
    const notActive = mutation.error instanceof ApiError && mutation.error.status === 403;

    return (
        <main style={{ maxWidth: 360, margin: '4rem auto' }}>
            <h1>เข้าสู่ระบบ</h1>
            <form onSubmit={handleSubmit}>
                <Field label="Email" type="email" value={email} onChange={setEmail} />
                <Field label="Password" type="password" value={password} onChange={setPassword} />
                {mutation.isError && (
                    <p role="alert" style={{ color: notActive ? 'darkorange' : 'crimson' }}>
                        {notActive ? '⏳ ' : ''}{mutation.error.message}
                    </p>
                )}
                <button type="submit" disabled={mutation.isPending}>
                    {mutation.isPending ? 'กำลังเข้าสู่ระบบ...' : 'เข้าสู่ระบบ'}
                </button>
            </form>
            <p>ยังไม่มีบัญชี? <Link to="/register">สมัครสมาชิก</Link></p>
        </main>
    );
}