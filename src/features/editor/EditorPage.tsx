import { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { canEdit } from '../../lib/permissions';
import { flattenBlockTree, omitBlocks } from '../../lib/tree';
import { useAuth } from '../auth/AuthContext';
import { BlockList } from './BlockList';
import { BlockDndProvider } from './dnd/BlockDndProvider';
import { SaveStatusBar } from './SaveStatusBar';
import type { EditorApi } from './types';
import { useEditorPage } from './useEditorPage';
import { useUndoableDelete } from './useUndoableDelete';

export function EditorPage() {
    const { pageId = '' } = useParams();
    const { user } = useAuth();
    const {
        data, isPending, isError, error,
        updateContent, addBlock, replaceBlock, moveTo, deleteNow,
        saveError, saveStatus, saveErrorMessage, conflicts, retrySave, resolveConflict,
    } = useEditorPage(pageId);
    const { hidden, canUndo, remove, undo, error: deleteError } = useUndoableDelete(deleteNow);

    const readOnly = !canEdit(user, data?.page);
    const api = useMemo<EditorApi>(
        () => ({ readOnly, updateContent, addBlock, replaceBlock, removeBlock: remove }),
        [readOnly, updateContent, addBlock, replaceBlock, remove]
    );
    const blocks = useMemo(() => (data ? omitBlocks(data.blocks, hidden) : []), [data, hidden]);
    const flatBlocks = useMemo(() => (data ? flattenBlockTree(data.blocks) : []), [data]);

    if (isPending) return <p style={{ padding: '2rem' }}>กำลังโหลด...</p>;
    if (isError) {
        return (
            <main style={{ padding: '2rem' }}>
                <p role="alert" style={{ color: 'crimson' }}>{error.message}</p>
                <Link to="/">← กลับ</Link>
            </main>
        );
    }

    const problem = saveError?.message ?? deleteError;

    return (
        <main style={{ maxWidth: 760, margin: '2rem auto', padding: '0 1rem' }}>
            <Link to="/">← กลับ</Link>
            <h1>{data.page.title}</h1>
            {readOnly ? (
                <p><small>โหมดอ่านอย่างเดียว</small></p>
            ) : (
                <SaveStatusBar
                    status={saveStatus}
                    errorMessage={saveErrorMessage}
                    conflicts={conflicts}
                    onRetry={retrySave}
                    onResolve={resolveConflict}
                />
            )}
            {problem && <p role="alert" style={{ color: 'crimson' }}>เกิดข้อผิดพลาด: {problem}</p>}

            <BlockDndProvider blocks={flatBlocks} onMove={moveTo}>
                <BlockList nodes={blocks} api={api} parentId={null} depth={1} />
            </BlockDndProvider>

            {canUndo && (
                <div
                    role="status"
                    style={{
                        position: 'fixed', bottom: 16, left: '50%', transform: 'translateX(-50%)',
                        background: '#333', color: '#fff', padding: '8px 16px', borderRadius: 8,
                    }}
                >
                    ลบ Block แล้ว <button onClick={undo}>เลิกทำ</button>
                </div>
            )}
        </main>
    );
}