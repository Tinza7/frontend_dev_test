import { http, HttpResponse } from 'msw';
import type { Role } from '../../types';
import { canManageUsers } from '../../lib/permissions';
import { readDb, writeDb } from '../db';
import { requireAuth, simulateLatency, toPublicUser } from '../helpers';

export const usersHandlers = [
  http.get('/api/users', async ({ request }) => {
    await simulateLatency();
    const db = readDb();
    const auth = requireAuth(request, db);
    if ('error' in auth) return auth.error;

    if (!canManageUsers(auth.user)) {
      return HttpResponse.json({ message: 'เฉพาะ Super Admin เท่านั้น' }, { status: 403 });
    }

    return HttpResponse.json({ users: db.users.map(toPublicUser) });
  }),

  http.patch('/api/users/:id', async ({ request, params }) => {
    await simulateLatency();
    const db = readDb();
    const auth = requireAuth(request, db);
    if ('error' in auth) return auth.error;

    if (!canManageUsers(auth.user)) {
      return HttpResponse.json({ message: 'เฉพาะ Super Admin เท่านั้น' }, { status: 403 });
    }

    const user = db.users.find((u) => u.id === params.id);
    if (!user) return HttpResponse.json({ message: 'ไม่พบผู้ใช้' }, { status: 404 });

    const body = (await request.json()) as {
      username?: string;
      email?: string;
      role?: Role;
      isActive?: boolean;
    };

    if (body.username !== undefined) user.username = body.username.trim();
    if (body.email !== undefined) {
      const nextEmail = body.email.trim().toLowerCase();
      if (db.users.some((u) => u.id !== user.id && u.email.toLowerCase() === nextEmail)) {
        return HttpResponse.json({ message: 'Email นี้ถูกใช้งานแล้ว' }, { status: 409 });
      }
      user.email = nextEmail;
    }
    if (body.role !== undefined) user.role = body.role;
    if (body.isActive !== undefined) user.isActive = body.isActive;

    writeDb(db);
    return HttpResponse.json({ user: toPublicUser(user) });
  }),

  http.delete('/api/users/:id', async ({ request, params }) => {
    await simulateLatency();
    const db = readDb();
    const auth = requireAuth(request, db);
    if ('error' in auth) return auth.error;

    if (!canManageUsers(auth.user)) {
      return HttpResponse.json({ message: 'เฉพาะ Super Admin เท่านั้น' }, { status: 403 });
    }
    if (params.id === auth.user.id) {
      return HttpResponse.json({ message: 'ไม่สามารถลบบัญชีตัวเองได้' }, { status: 400 });
    }

    db.users = db.users.filter((u) => u.id !== params.id);
    writeDb(db);
    return HttpResponse.json({ ok: true });
  }),
];
