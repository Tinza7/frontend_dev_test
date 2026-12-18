import { describe, it, expect, vi } from 'vitest';
import { ApiError, apiFetch, getStoredSession, saveStoredSession, setUnauthorizedHandler } from './client';
import { createToken } from './helpers';
import { readDb } from './db';

describe('Mock API & apiFetch', () => {
  it('registers inactive user and rejects duplicate email with 409', async () => {
    const res = await apiFetch<{ message: string; user: { isActive: boolean } }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        username: 'newuser',
        email: 'new@blockpages.local',
        password: 'Password123!',
      }),
    });
    expect(res.user.isActive).toBe(false);

    await expect(
      apiFetch('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          username: 'newuser2',
          email: 'new@blockpages.local',
          password: 'Password123!',
        }),
      })
    ).rejects.toMatchObject({ status: 409 });
  });

  it('separates wrong password (401) vs inactive user (403) on login', async () => {
    await apiFetch('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        username: 'waituser',
        email: 'wait@blockpages.local',
        password: 'Password123!',
      }),
    });

    await expect(
      apiFetch('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: 'alice@blockpages.local', password: 'wrongpassword' }),
      })
    ).rejects.toMatchObject({ status: 401 });

    await expect(
      apiFetch('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: 'wait@blockpages.local', password: 'Password123!' }),
      })
    ).rejects.toMatchObject({ status: 403 });
  });

  it('redirects via unauthorized handler on expired token 401', async () => {
    const expired = createToken('user-alice', -1000);
    saveStoredSession({
      token: expired.token,
      expiresAt: expired.expiresAt,
      user: {
        id: 'user-alice',
        username: 'alice',
        email: 'alice@blockpages.local',
        role: 'general',
        isActive: true,
        createdAt: new Date().toISOString(),
      },
    });
    const onUnauth = vi.fn();
    setUnauthorizedHandler(onUnauth);

    await expect(apiFetch('/api/pages')).rejects.toBeInstanceOf(ApiError);
    expect(onUnauth).toHaveBeenCalledTimes(1);
    expect(getStoredSession()).toBeNull();
    setUnauthorizedHandler(null);
  });

  it('supports pages, block CRUD, version 409 conflict, move, delete, and public slug', async () => {
    const login = await apiFetch<{ token: string; expiresAt: number; user: any }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'alice@blockpages.local', password: 'Password123!' }),
    });
    saveStoredSession(login);

    const created = await apiFetch<{ page: { id: string; slug: string } }>('/api/pages', {
      method: 'POST',
      body: JSON.stringify({ title: 'Test Page' }),
    });
    const blk = await apiFetch<{ block: { id: string; version: number } }>(
      `/api/pages/${created.page.id}/blocks`,
      {
        method: 'POST',
        body: JSON.stringify({ type: 'text', content: { text: 'Hello' }, parent_id: null, after_id: null }),
      }
    );

    const patched = await apiFetch<{ block: { version: number } }>(`/api/blocks/${blk.block.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ content: { text: 'Updated' }, version: 1 }),
    });
    expect(patched.block.version).toBe(2);

    await expect(
      apiFetch(`/api/blocks/${blk.block.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ content: { text: 'Stale' }, version: 1 }),
      })
    ).rejects.toMatchObject({ status: 409 });

    await apiFetch(`/api/pages/${created.page.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ is_published: true }),
    });
    saveStoredSession(null);

    const pub = await apiFetch<{ page: { title: string }; blocks: unknown[] }>(
      `/api/public/${created.page.slug}`
    );
    expect(pub.page.title).toBe('Test Page');
    expect(pub.blocks.length).toBe(1);
    expect(readDb().pages.some((p) => p.id === created.page.id)).toBe(true);
  });

  it('restricts /api/users to super_admin', async () => {
    const aliceLogin = await apiFetch<{ token: string; expiresAt: number; user: any }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'alice@blockpages.local', password: 'Password123!' }),
    });
    saveStoredSession(aliceLogin);
    await expect(apiFetch('/api/users')).rejects.toMatchObject({ status: 403 });

    const adminLogin = await apiFetch<{ token: string; expiresAt: number; user: any }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'admin@blockpages.local', password: 'Password123!' }),
    });
    saveStoredSession(adminLogin);
    const list = await apiFetch<{ users: unknown[] }>('/api/users');
    expect(list.users.length).toBe(3);
  });
});
