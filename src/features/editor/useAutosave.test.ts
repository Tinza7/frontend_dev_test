import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiFetch, saveStoredSession } from '../../api/client';
import { readDb, setSimulateErrorRate, writeDb } from '../../api/db';
import type { AuthSession, BlockTreeNode } from '../../types';
import { useAutosave } from './useAutosave';

const dbBlock = () => readDb().blocks.find((b) => b.id === 'blk-2')!;
const node = (): BlockTreeNode => ({ ...dbBlock(), children: [] });

// ผู้อื่นแก้ block นี้ก่อนเรา
function editBehindTheScenes(text: string) {
    const db = readDb();
    const block = db.blocks.find((b) => b.id === 'blk-2')!;
    block.content = { text };
    block.version += 1;
    writeDb(db);
}

beforeEach(async () => {
    const session = await apiFetch<AuthSession>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: 'alice@blockpages.local', password: 'Password123!' }),
    });
    saveStoredSession(session);
});

describe('useAutosave', () => {
    it('debounces many edits into one PATCH and bumps version', async () => {
        const { result } = renderHook(() => useAutosave(vi.fn()));
        const spy = vi.spyOn(globalThis, 'fetch');
        const n = node();
        act(() => {
            for (const text of ['a', 'ab', 'abc']) result.current.queue(n, { text });
        });
        expect(result.current.status).toBe('saving');
        await waitFor(() => expect(result.current.status).toBe('saved'), { timeout: 3000 });
        expect(spy.mock.calls.filter(([, init]) => init?.method === 'PATCH')).toHaveLength(1);
        expect(dbBlock().content.text).toBe('abc');
        expect(dbBlock().version).toBe(2);
        spy.mockRestore();
    });

    it('keeps the text and offers retry when saving fails', async () => {
        const { result } = renderHook(() => useAutosave(vi.fn()));
        setSimulateErrorRate(1);
        act(() => result.current.queue(node(), { text: 'mine' }));
        await waitFor(() => expect(result.current.status).toBe('error'), { timeout: 3000 });
        expect(dbBlock().content.text).not.toBe('mine');
        expect(result.current.restoreUnsaved([node()])[0].content.text).toBe('mine'); // โหลดข้อมูลใหม่แล้วข้อความไม่หาย
        setSimulateErrorRate(0);
        act(() => result.current.retry());
        await waitFor(() => expect(result.current.status).toBe('saved'), { timeout: 3000 });
        expect(dbBlock().content.text).toBe('mine');
    });

    it('stops on 409 without overwriting; "overwrite" then saves mine', async () => {
        const { result } = renderHook(() => useAutosave(vi.fn()));
        act(() => result.current.queue(node(), { text: 'mine' }));
        editBehindTheScenes('theirs');
        await waitFor(() => expect(result.current.status).toBe('conflict'), { timeout: 3000 });
        expect(dbBlock().content.text).toBe('theirs');
        expect(result.current.conflicts[0].latest.content.text).toBe('theirs');
        act(() => result.current.resolve('blk-2', 'overwrite'));
        await waitFor(() => expect(result.current.status).toBe('saved'), { timeout: 3000 });
        expect(dbBlock().content.text).toBe('mine');
        expect(dbBlock().version).toBe(3);
    });

    it('"reload" on 409 discards mine and shows the latest', async () => {
        const patch = vi.fn();
        const { result } = renderHook(() => useAutosave(patch));
        act(() => result.current.queue(node(), { text: 'mine' }));
        editBehindTheScenes('theirs');
        await waitFor(() => expect(result.current.status).toBe('conflict'), { timeout: 3000 });
        act(() => result.current.resolve('blk-2', 'reload'));
        expect(patch).toHaveBeenLastCalledWith('blk-2', { content: { text: 'theirs' }, version: 2 });
        expect(dbBlock().content.text).toBe('theirs');
    });
});