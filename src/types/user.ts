export type Role = 'super_admin' | 'general';

export interface User {
  id: string;
  username: string;
  email: string;
  password: string;
  role: Role;
  isActive: boolean;
  createdAt: string;
}

export type PublicUser = Omit<User, 'password'>;

export interface AuthSession {
  token: string;
  expiresAt: number;
  user: PublicUser;
}

export interface RegisterPayload {
  username: string;
  email: string;
  password: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}
