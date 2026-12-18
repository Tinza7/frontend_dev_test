import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import type { PageSummary } from '../../types';
import { canDeletePage, canEdit, canPublish, canShare } from '../../lib/permissions';
import { useAuth } from '../auth/AuthContext';
import { ShareDialog } from './ShareDialog';
import { useDeletePage, useUpdatePage } from './usePages';

const ROLE_LABEL: Record<PageSummary['user_role'], string> = {
    super_admin: 'Super Admin',
    owner: 'เจ้าของ',
    editor: 'Editor',
    viewer: 'Viewer',
};

export function PageItem({ page }: { page: PageSummary }) {
    const { user } = useAuth();
    const update = useUpdatePage();
    const remove = useDeletePage();
    const [renaming, setRenaming] = useState(false);
    const [title, setTitle] = useState(page.title);
    const [sharing, setSharing] = useState(false);

    const startRename = () => {
        setTitle(page.title);
        setRenaming(true);
    };

    const saveTitle = (e: FormEvent) => {
        e.preventDefault();
        if (title.trim() && title !== page.title) update.mutate({ id: page.id, title });
        setRenaming(false);
    };

    const handleDelete = () => {
        if (window.confirm(`ลบ Page "${page.title}" ?\nข้อมูลทั้งหมดใน Page นี้จะหายถาวร`)) {
            remove.mutate(page.id);
        }
    };

    const error = update.error ?? remove.error;

    return (
        <li style={{ padding: '12px 0', borderBottom: '1px solid #ddd' }}>
            {renaming ? (
                <form onSubmit={saveTitle} style={{ display: 'inline' }}>
                    <input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} />
                    <button type="submit">บันทึก</button>
                    <button type="button" onClick={() => setRenaming(false)}>ยกเลิก</button>
                </form>
            ) : (
                <Link to={`/pages/${page.id}`}><strong>{page.title}</strong></Link>
            )}
            <small> โดย {page.owner_name} · {ROLE_LABEL[page.user_role]}</small>
            {page.is_published && <> · <a href={`/p/${page.slug}`} target="_blank" rel="noreferrer">เผยแพร่แล้ว</a></>}

            <div style={{ marginTop: 6 }}>
                {canEdit(user, page) && <button onClick={startRename}>เปลี่ยนชื่อ</button>}
                {canPublish(user, page) && (
                    <label>
                        <input
                            type="checkbox"
                            checked={page.is_published}
                            disabled={update.isPending}
                            onChange={(e) => update.mutate({ id: page.id, is_published: e.target.checked })}
                        />
                        Publish
                    </label>
                )}
                {canShare(user, page) && <button onClick={() => setSharing(true)}>แชร์</button>}
                {canDeletePage(user, page) && <button onClick={handleDelete} disabled={remove.isPending}>ลบ</button>}
            </div>

            {error && <p role="alert" style={{ color: 'crimson' }}>{error.message}</p>}
            {sharing && <ShareDialog pageId={page.id} onClose={() => setSharing(false)} />}
        </li>
    );
}