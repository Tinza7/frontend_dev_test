import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { apiFetch, saveStoredSession } from '../../api/client';
import { readDb, writeDb } from '../../api/db';
import type { AuthSession } from '../../types';
import { AuthProvider } from '../auth/AuthContext';
import { EditorPage } from './EditorPage';

async function renderEditor(email: string, pageId: string) {
    const session = await apiFetch<AuthSession>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password: 'Password123!' }),
    });
    saveStoredSession(session);
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    return render(
        <QueryClientProvider client={queryClient}>
            <MemoryRouter initialEntries={[`/pages/${pageId}`]}>
                <AuthProvider>
                    <Routes>
                        <Route path="/pages/:pageId" element={<EditorPage />} />
                    </Routes>
                </AuthProvider>
            </MemoryRouter>
        </QueryClientProvider>
    );
}

const dbText = (id: string) => readDb().blocks.find((b) => b.id === id)!.content.text;

describe('EditorPage', () => {
    it('renders the page blocks including nested ones', async () => {
        await renderEditor('alice@blockpages.local', 'page-welcome');
        expect(await screen.findByDisplayValue('คู่มือเริ่มต้น Block Pages')).toBeInTheDocument();
        expect(screen.getByDisplayValue('ตัวอย่าง Toggle ซ้อนได้สูงสุด 3 ชั้น')).toBeInTheDocument();
        expect(screen.getByDisplayValue('ลากวางเพื่อเรียงลำดับหรือย้ายเข้า Toggle')).toBeInTheDocument(); // checklist ในลูกของ toggle
    });

    it('autosaves typed text and shows the saved status', async () => {
        const user = userEvent.setup();
        await renderEditor('alice@blockpages.local', 'page-welcome');
        const field = await screen.findByDisplayValue(/พิมพ์ "\/" ที่ต้นบรรทัด/);
        await user.clear(field);
        await user.type(field, 'hello');
        await waitFor(() => expect(screen.getByText('บันทึกแล้ว ✓')).toBeInTheDocument(), { timeout: 4000 });
        expect(dbText('blk-2')).toBe('hello');
    });

    it('adds a block from the "+" menu', async () => {
        const user = userEvent.setup();
        await renderEditor('alice@blockpages.local', 'page-welcome');
        await screen.findByDisplayValue('คู่มือเริ่มต้น Block Pages');
        const before = screen.getAllByRole('textbox').length;
        await user.click(screen.getAllByRole('button', { name: 'เพิ่ม Block' })[0]);
        await user.click(screen.getByRole('menuitem', { name: 'ข้อความ' }));
        await waitFor(() => expect(screen.getAllByRole('textbox').length).toBe(before + 1));
    });

    it('adds a block with Enter and moves focus to it', async () => {
        const user = userEvent.setup();
        await renderEditor('alice@blockpages.local', 'page-welcome');
        const field = await screen.findByDisplayValue(/พิมพ์ "\/" ที่ต้นบรรทัด/);
        const before = screen.getAllByRole('textbox').length;
        await user.click(field);
        await user.keyboard('{Enter}');
        await waitFor(() => expect(screen.getAllByRole('textbox').length).toBe(before + 1));
        await waitFor(() => expect(document.activeElement).toHaveValue(''));
    });

    it('Ctrl+Z undoes a checkbox change', async () => {
        const user = userEvent.setup();
        await renderEditor('alice@blockpages.local', 'page-welcome');
        const checkbox = await screen.findByRole('checkbox');
        expect(checkbox).toBeChecked();
        await user.click(checkbox);
        expect(checkbox).not.toBeChecked();
        await user.keyboard('{Control>}z{/Control}');
        await waitFor(() => expect(checkbox).toBeChecked());
        await user.keyboard('{Control>}{Shift>}z{/Shift}{/Control}');
        await waitFor(() => expect(checkbox).not.toBeChecked());
    });

    it('Alt+ArrowDown moves the focused block down', async () => {
        const user = userEvent.setup();
        await renderEditor('alice@blockpages.local', 'page-welcome');
        const heading = await screen.findByDisplayValue('คู่มือเริ่มต้น Block Pages');
        await user.click(heading);
        await user.keyboard('{Alt>}{ArrowDown}{/Alt}');
        await waitFor(() => {
            const root = readDb().blocks.filter((b) => b.page_id === 'page-welcome' && !b.parent_id).sort((a, b) => a.position - b.position);
            expect(root.map((b) => b.id)).toEqual(['blk-2', 'blk-1', 'blk-3']);
        });
    });

    it('viewer sees a read-only page without any editing tools', async () => {
        const db = readDb();
        db.blocks.push({
            id: 'xss', page_id: 'page-notes', type: 'text', content: { text: '<img src=x onerror=alert(1)>' },
            parent_id: null, position: 0, version: 1, created_at: new Date().toISOString(), author_id: 'user-alice',
        });
        writeDb(db);
        const { container } = await renderEditor('bob@blockpages.local', 'page-notes');
        expect(await screen.findByText('โหมดอ่านอย่างเดียว')).toBeInTheDocument();
        expect(screen.getByText('<img src=x onerror=alert(1)>')).toBeInTheDocument(); // แสดงเป็นข้อความ ไม่ใช่ HTML
        expect(container.querySelector('img')).toBeNull();
        expect(screen.queryAllByRole('textbox')).toHaveLength(0);
        expect(screen.queryByText('+ เพิ่ม Block')).toBeNull();
        expect(screen.queryAllByRole('button', { name: 'ลากเพื่อย้าย Block' })).toHaveLength(0);
    });

    it('typed HTML stays plain text for editors too', async () => {
        const user = userEvent.setup();
        const { container } = await renderEditor('alice@blockpages.local', 'page-welcome');
        await screen.findByDisplayValue(/พิมพ์ "\/" ที่ต้นบรรทัด/);
        await new Promise((r) => setTimeout(r, 100)); // รอให้หน้าโหลดนิ่งก่อนค้นหาช่องพิมพ์อีกครั้ง
        const field = screen.getByDisplayValue(/พิมพ์ "\/" ที่ต้นบรรทัด/);
        await user.clear(field);
        await user.type(field, '<img src=x onerror=alert(1)>');
        await waitFor(() => expect(screen.getByDisplayValue('<img src=x onerror=alert(1)>')).toBeInTheDocument());
        expect(container.querySelector('img')).toBeNull();
    });
});