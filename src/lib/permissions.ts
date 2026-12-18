import type { Page, PublicUser } from '../types';

export function isSuperAdmin(user: PublicUser | null | undefined): boolean {
  return user?.role === 'super_admin';
}

export function getPageAccessRole(
  user: PublicUser | null | undefined,
  page: Page | null | undefined
): 'super_admin' | 'owner' | 'editor' | 'viewer' | null {
  if (!user || !page) return null;
  if (user.role === 'super_admin') return 'super_admin';
  if (page.owner_id === user.id) return 'owner';
  const share = page.shares.find((s) => s.user_id === user.id);
  return share ? share.role : null;
}

export function canView(
  user: PublicUser | null | undefined,
  page: Page | null | undefined
): boolean {
  if (!page) return false;
  if (page.is_published) return true;
  return getPageAccessRole(user, page) !== null;
}

export function canEdit(
  user: PublicUser | null | undefined,
  page: Page | null | undefined
): boolean {
  const role = getPageAccessRole(user, page);
  return role === 'super_admin' || role === 'owner' || role === 'editor';
}

export function canShare(
  user: PublicUser | null | undefined,
  page: Page | null | undefined
): boolean {
  const role = getPageAccessRole(user, page);
  return role === 'super_admin' || role === 'owner';
}

export function canPublish(
  user: PublicUser | null | undefined,
  page: Page | null | undefined
): boolean {
  return canShare(user, page);
}

export function canDeletePage(
  user: PublicUser | null | undefined,
  page: Page | null | undefined
): boolean {
  return canShare(user, page);
}

export function canManageUsers(user: PublicUser | null | undefined): boolean {
  return isSuperAdmin(user);
}
