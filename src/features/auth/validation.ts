import type { RegisterPayload } from '../../types';

export type FieldErrors = Partial<Record<keyof RegisterPayload, string>>;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateRegister({ username, email, password }: RegisterPayload): FieldErrors {
    const errors: FieldErrors = {};
    const name = username.trim();
    if (name.length < 4 || name.length > 20) errors.username = 'Username ต้องมีความยาว 4–20 ตัวอักษร';
    if (!EMAIL_REGEX.test(email.trim())) errors.email = 'รูปแบบ Email ไม่ถูกต้อง';
    if (password.length < 8) errors.password = 'Password ต้องมีอย่างน้อย 8 ตัวอักษร';
    return errors;
}