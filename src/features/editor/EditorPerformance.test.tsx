import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { apiFetch, saveStoredSession } from '../../api/client';
import { readDb, writeDb } from '../../api/db';
import type { AuthSession } from '../../types';
import { AuthProvider } from '../auth/AuthContext';
import { EditorPage } from './EditorPage';

// นับจำนวนครั้งที่ TextBlock ถูก render
const renders = vi.hoisted(() => ({ count: 0 }));
vi.mock('./blocks/TextBlock', async (importOriginal) => {
    const original = await importOriginal<typeof import('./blocks/TextBlock')>();
    return {
        TextBlock: (props: Parameters<typeof original.TextBlock>[0]) => {
            renders.count += 1;
            return original.TextBlock(props);
        },
    };
});

const TOTAL = 300;

describe('EditorPage performance', () => {
    it(`typing in one of ${TOTAL} blocks re-renders only that block`, async () => {
        const user = userEvent.setup();
        const db = readDb();
        for (let i = 0; i < TOTAL; i++) {
            db.blocks.push({
                id: `perf-${i}`, page_id: 'page-welcome', type: 'text', content: { text: `perf ${i}` },
                parent_id: null, position: 100 + i, version: 1, created_at: new Date().toISOString(), author_id: 'user-alice',
            });
        }
        writeDb(db);

        const session = await apiFetch<AuthSession>('/api/auth/login', {
            method: 'POST',
            body: JSON.stringify({ email: 'alice@blockpages.local', password: 'Password123!' }),
        });
        saveStoredSession(session);
        render(
            <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
                <MemoryRouter initialEntries={['/pages/page-welcome']}>
                    <AuthProvider>
                        <Routes><Route path="/pages/:pageId" element={<EditorPage />} /></Routes>
                    </AuthProvider>
                </MemoryRouter>
            </QueryClientProvider>
        );

        await screen.findByDisplayValue('perf 150');
        await new Promise((r) => setTimeout(r, 100));
        renders.count = 0;
        await user.type(screen.getByDisplayValue('perf 150'), 'xyz');
        await waitFor(() => expect(screen.getByDisplayValue('perf 150xyz')).toBeInTheDocument());
        // พิมพ์ 3 ตัวอักษร: ถ้าไม่มี memo จะ render ~900 ครั้ง ตอนนี้ควรไม่กี่ครั้ง
        expect(renders.count).toBeLessThan(20);
    });
});