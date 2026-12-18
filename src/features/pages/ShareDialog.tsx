import { useState, type FormEvent } from 'react';
import type { ShareRole } from '../../types';
import { usePageDetail, useUpdatePage } from './usePages';

const overlay = {
    position: 'fixed', inset: 0, background: 'rgba(0,0,0,.4)',
    display: 'grid', placeItems: 'center',
} as const;

export function ShareDialog({ pageId, onClose }: { pageId: string; onClose: () => void }) {
    const { data: page, isPending } = usePageDetail(pageId);
    const update = useUpdatePage();
    const [email, setEmail] = useState('');
    const [role, setRole] = useState<ShareRole>('viewer');

    const handleAdd = (e: FormEvent) => {
        e.preventDefault();
        update.mutate({ id: pageId, addShare: { email, role } }, { onSuccess: () => setEmail('') });
    };

    return (
        <div style={overlay} onClick={onClose}>
            <div
                role="dialog"
                aria-modal="true"
                onClick={(e) => e.stopPropagation()}
                style={{ background: 'white', color: 'black', padding: 24, minWidth: 360, borderRadius: 8 }}
            >
                <h2>แชร์ Page</h2>

                <form onSubmit={handleAdd}>
                    <input type="email" required placeholder="อีเมลผู้ใช้" value={email} onChange={(e) => setEmail(e.target.value)} />
                    <select value={role} onChange={(e) => setRole(e.target.value as ShareRole)}>
                        <option value="viewer">Viewer</option>
                        <option value="editor">Editor</option>
                    </select>
                    <button type="submit" disabled={update.isPending}>เพิ่ม</button>
                </form>
                {update.isError && <p role="alert" style={{ color: 'crimson' }}>{update.error.message}</p>}

                <h3>มีสิทธิ์เข้าถึงอยู่แล้ว</h3>
                {isPending && <p>กำลังโหลด...</p>}
                {page?.share_details.length === 0 && <p>ยังไม่ได้แชร์ให้ใคร</p>}
                <ul>
                    {page?.share_details.map((share) => (
                        <li key={share.user_id}>
                            {share.username} ({share.email}){' '}
                            <select
                                value={share.role}
                                onChange={(e) => update.mutate({ id: pageId, addShare: { email: share.email, role: e.target.value as ShareRole } })}
                            >
                                <option value="viewer">Viewer</option>
                                <option value="editor">Editor</option>
                            </select>{' '}
                            <button onClick={() => update.mutate({ id: pageId, removeShareUserId: share.user_id })}>ลบ</button>
                        </li>
                    ))}
                </ul>

                <button onClick={onClose}>ปิด</button>
            </div>
        </div>
    );
}