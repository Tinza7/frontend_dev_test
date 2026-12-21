import { describe, expect, it } from 'vitest';
import { apiFetch, saveStoredSession } from './client';
import type { AuthSession } from '../types';

async function loginAs(email: string) {
  const session = await apiFetch<AuthSession>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password: 'Password123!' }),
  });
  saveStoredSession(session);
  return session;
}

describe('API hardening', () => {
  it('public page does not leak the share list or owner id', async () => {
    await loginAs('alice@blockpages.local');
    const list = await apiFetch<{ items: { slug: string; is_published: boolean }[] }>('/api/pages');
    const published = list.items.find((p) => p.is_published)!;
    saveStoredSession(null); // เรียกแบบไม่ login
    const pub = await apiFetch<{ page: Record<string, unknown> }>(`/api/public/${published.slug}`);
    expect(pub.page).not.toHaveProperty('shares');
    expect(pub.page).not.toHaveProperty('owner_id');
    expect(pub.page).toHaveProperty('title');
  });

  it('users PATCH validates input and stops the admin from locking themselves out', async () => {
    const admin = await loginAs('admin@blockpages.local');
    const patch = (id: string, body: object) =>
      apiFetch(`/api/users/${id}`, { method: 'PATCH', body: JSON.stringify(body) });
    await expect(patch('user-alice', { username: 'ab' })).rejects.toMatchObject({ status: 422 });
    await expect(patch('user-alice', { email: 'not-an-email' })).rejects.toMatchObject({ status: 422 });
    await expect(patch('user-alice', { role: 'root' })).rejects.toMatchObject({ status: 422 });
    await expect(patch(admin.user.id, { isActive: false })).rejects.toMatchObject({ status: 400 });
    await expect(patch(admin.user.id, { role: 'general' })).rejects.toMatchObject({ status: 400 });
    await expect(patch('user-alice', { username: 'alice2' })).resolves.toBeTruthy();
  });
});
