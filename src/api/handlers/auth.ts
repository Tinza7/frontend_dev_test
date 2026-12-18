import { http, HttpResponse } from 'msw';
import type { LoginPayload, RegisterPayload, User } from '../../types';
import { nextId, readDb, writeDb } from '../db';
import { createToken, simulateLatency, toPublicUser } from '../helpers';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const authHandlers = [
  http.post('/api/auth/register', async ({ request }) => {
    await simulateLatency();
    const body = (await request.json()) as Partial<RegisterPayload>;
    const username = body.username?.trim() ?? '';
    const email = body.email?.trim().toLowerCase() ?? '';
    const password = body.password ?? '';

    if (username.length < 4 || username.length > 20) {
      return HttpResponse.json(
        { message: 'Username ต้องมีความยาว 4–20 ตัวอักษร', field: 'username' },
        { status: 422 }
      );
    }
    if (!EMAIL_REGEX.test(email)) {
      return HttpResponse.json(
        { message: 'รูปแบบ Email ไม่ถูกต้อง', field: 'email' },
        { status: 422 }
      );
    }
    if (password.length < 8) {
      return HttpResponse.json(
        { message: 'Password ต้องมีความยาวอย่างน้อย 8 ตัวอักษร', field: 'password' },
        { status: 422 }
      );
    }

    const db = readDb();
    if (db.users.some((u) => u.email.toLowerCase() === email)) {
      return HttpResponse.json(
        { message: 'Email นี้ถูกใช้งานแล้ว', field: 'email' },
        { status: 409 }
      );
    }

    const newUser: User = {
      id: nextId('user'),
      username,
      email,
      password,
      role: 'general',
      isActive: false,
      createdAt: new Date().toISOString(),
    };
    db.users.push(newUser);
    writeDb(db);

    return HttpResponse.json(
      {
        message: 'สมัครสมาชิกสำเร็จ กรุณารอ Super Admin กด Active บัญชีของคุณก่อนเข้าใช้งาน',
        user: toPublicUser(newUser),
      },
      { status: 201 }
    );
  }),

  http.post('/api/auth/login', async ({ request }) => {
    await simulateLatency();
    const body = (await request.json()) as Partial<LoginPayload>;
    const email = body.email?.trim().toLowerCase() ?? '';
    const password = body.password ?? '';

    const db = readDb();
    const user = db.users.find((u) => u.email.toLowerCase() === email);

    if (!user || user.password !== password) {
      return HttpResponse.json(
        { message: 'อีเมลหรือรหัสผ่านไม่ถูกต้อง' },
        { status: 401 }
      );
    }
    if (!user.isActive) {
      return HttpResponse.json(
        { message: 'บัญชีของคุณยังไม่ได้รับการ Active จาก Super Admin' },
        { status: 403 }
      );
    }

    const { token, expiresAt } = createToken(user.id);
    return HttpResponse.json({
      token,
      expiresAt,
      user: toPublicUser(user),
    });
  }),
];
