import { Link, Navigate } from 'react-router-dom';
import { canManageUsers } from '../../lib/permissions';
import { useAuth } from '../auth/AuthContext';
import { UserRow } from './UserRow';
import { useUsers } from './useUsers';

function UserTable({ currentUserId }: { currentUserId: string }) {
    const { data: users, isPending, isError, error } = useUsers();
    if (isPending) return <p>กำลังโหลด...</p>;
    if (isError) return <p role="alert" style={{ color: 'crimson' }}>{error.message}</p>;
    return (
        <ul style={{ listStyle: 'none', padding: 0 }}>
            {users.map((u) => <UserRow key={u.id} user={u} isSelf={u.id === currentUserId} />)}
        </ul>
    );
}

export function UserManagementPage() {
    const { user } = useAuth();
    // ป้องกันฝั่ง UI (ฝั่ง API ตอบ 403 อยู่แล้ว)
    if (!user || !canManageUsers(user)) return <Navigate to="/" replace />;
    return (
        <main style={{ maxWidth: 720, margin: '2rem auto', padding: '0 1rem' }}>
            <Link to="/">← กลับ</Link>
            <h1>จัดการผู้ใช้</h1>
            <UserTable currentUserId={user.id} />
        </main>
    );
}