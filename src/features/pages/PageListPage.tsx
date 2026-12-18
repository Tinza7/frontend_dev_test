import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { canManageUsers } from '../../lib/permissions';
import { useDebounce } from '../../lib/useDebounce';
import { useAuth } from '../auth/AuthContext';
import { PageItem } from './PageItem';
import { useCreatePage, usePageList } from './usePages';

export function PageListPage() {
    const { user, logout } = useAuth();
    const [search, setSearch] = useState('');
    const [newTitle, setNewTitle] = useState('');
    const query = useDebounce(search.trim());

    const { data, isPending, isError, error, hasNextPage, isFetchingNextPage, fetchNextPage } = usePageList(query);
    const createPage = useCreatePage();
    const sentinelRef = useRef<HTMLDivElement>(null);

    // เลื่อนจนเห็น sentinel ท้ายรายการ → โหลดหน้าถัดไป
    useEffect(() => {
        const el = sentinelRef.current;
        if (!el) return;
        const observer = new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting && hasNextPage && !isFetchingNextPage && !isError) fetchNextPage();
        });
        observer.observe(el);
        return () => observer.disconnect();
    }, [hasNextPage, isFetchingNextPage, isError, fetchNextPage]);

    const handleCreate = (e: FormEvent) => {
        e.preventDefault();
        createPage.mutate(newTitle.trim() || 'Untitled Page', { onSuccess: () => setNewTitle('') });
    };

    const pages = data?.pages.flatMap((p) => p.items) ?? [];

    return (
        <main style={{ maxWidth: 720, margin: '2rem auto', padding: '0 1rem' }}>
            <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h1>Block Pages</h1>
                <div>
                    {user?.username} ({user?.role}){' '}
                    {canManageUsers(user) && <Link to="/admin/users">จัดการผู้ใช้</Link>}{' '}
                    <button onClick={logout}>ออกจากระบบ</button>
                </div>
            </header>

            <form onSubmit={handleCreate}>
                <input placeholder="ชื่อ Page ใหม่" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} />
                <button type="submit" disabled={createPage.isPending}>สร้าง Page</button>
            </form>
            {createPage.isError && <p role="alert" style={{ color: 'crimson' }}>{createPage.error.message}</p>}

            <input
                type="search"
                placeholder="ค้นหา Page..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{ display: 'block', width: '100%', margin: '16px 0', padding: 8 }}
            />

            {isPending && <p>กำลังโหลด...</p>}
            {isError && <p role="alert" style={{ color: 'crimson' }}>{error.message}</p>}
            {!isPending && !isError && pages.length === 0 && <p>ไม่พบ Page</p>}

            <ul style={{ listStyle: 'none', padding: 0 }}>
                {pages.map((page) => <PageItem key={page.id} page={page} />)}
            </ul>

            <div ref={sentinelRef} style={{ height: 1 }} />
            {isFetchingNextPage && <p>กำลังโหลดเพิ่ม...</p>}
        </main>
    );
}