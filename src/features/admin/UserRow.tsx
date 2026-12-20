import { useState, type FormEvent } from 'react';
import type { PublicUser } from '../../types';
import { Field } from '../auth/Field';
import { validateProfile, type FieldErrors } from '../auth/validation';
import { useDeleteUser, useUpdateUser } from './useUsers';

export function UserRow({ user, isSelf }: { user: PublicUser; isSelf: boolean }) {
    const update = useUpdateUser();
    const remove = useDeleteUser();
    const [editing, setEditing] = useState(false);
    const [form, setForm] = useState({ username: user.username, email: user.email });
    const [errors, setErrors] = useState<FieldErrors>({});

    const startEdit = () => {
        setForm({ username: user.username, email: user.email });
        setErrors({});
        setEditing(true);
    };

    const handleSave = (e: FormEvent) => {
        e.preventDefault();
        const found = validateProfile(form);
        setErrors(found);
        if (Object.keys(found).length > 0) return;
        update.mutate({ id: user.id, ...form }, { onSuccess: () => setEditing(false) });
    };

    const handleDelete = () => {
        if (window.confirm(`ลบผู้ใช้ "${user.username}" ?\nการลบไม่สามารถกู้คืนได้`)) remove.mutate(user.id);
    };

    const error = update.error ?? remove.error;

    return (
        <li style={{ padding: '12px 0', borderBottom: '1px solid #ddd' }}>
            {editing ? (
                <form onSubmit={handleSave} noValidate>
                    <Field label="Username" value={form.username} error={errors.username}
                        onChange={(username) => setForm((f) => ({ ...f, username }))} />
                    <Field label="Email" type="email" value={form.email} error={errors.email}
                        onChange={(email) => setForm((f) => ({ ...f, email }))} />
                    <button type="submit" disabled={update.isPending}>บันทึก</button>
                    <button type="button" onClick={() => setEditing(false)}>ยกเลิก</button>
                </form>
            ) : (
                <>
                    <strong>{user.username}</strong> <small>{user.email} · {user.role}</small>{' '}
                    <span style={{ color: user.isActive ? 'green' : 'darkorange' }}>
                        {user.isActive ? 'Active' : 'รออนุมัติ'}
                    </span>
                    <div style={{ marginTop: 6 }}>
                        <button
                            disabled={update.isPending || isSelf}
                            onClick={() => update.mutate({ id: user.id, isActive: !user.isActive })}
                        >
                            {user.isActive ? 'ปิดการใช้งาน' : 'Active'}
                        </button>
                        <button onClick={startEdit}>แก้ไข</button>
                        <button onClick={handleDelete} disabled={remove.isPending || isSelf}>ลบ</button>
                    </div>
                </>
            )}
            {error && <p role="alert" style={{ color: 'crimson' }}>{error.message}</p>}
        </li>
    );
}