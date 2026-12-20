import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '../../api/client';
import type { PageDetailResponse } from '../../types';
import { BlockList } from '../editor/BlockList';
import type { EditorApi } from '../editor/types';

const noop = () => { };
const READ_ONLY_API: EditorApi = {
    readOnly: true,
    updateContent: noop,
    addBlock: noop,
    replaceBlock: noop,
    removeBlock: noop,
};

export function PublicPage() {
    const { slug = '' } = useParams();
    const { data, isPending, isError } = useQuery({
        queryKey: ['public', slug],
        queryFn: () => apiFetch<PageDetailResponse>(`/api/public/${encodeURIComponent(slug)}`),
        retry: false, // 404 = ไม่มีหน้านี้ ไม่ต้องลองซ้ำ
    });

    if (isPending) return <p style={{ padding: '2rem' }}>กำลังโหลด...</p>;
    if (isError) {
        return (
            <main style={{ padding: '2rem' }}>
                <h1>ไม่พบหน้านี้</h1>
                <p>หน้านี้อาจถูกยกเลิกการเผยแพร่ หรือลิงก์ไม่ถูกต้อง</p>
                <Link to="/login">เข้าสู่ระบบ</Link>
            </main>
        );
    }

    return (
        <main style={{ maxWidth: 760, margin: '2rem auto', padding: '0 1rem' }}>
            <h1>{data.page.title}</h1>
            <BlockList nodes={data.blocks} api={READ_ONLY_API} parentId={null} depth={1} />
        </main>
    );
}