export type ShareRole = 'editor' | 'viewer';

export interface PageShare {
  user_id: string;
  role: ShareRole;
}

export interface PageShareDetail extends PageShare {
  username: string;
  email: string;
}

export interface Page {
  id: string;
  title: string;
  slug: string;
  owner_id: string;
  is_published: boolean;
  shares: PageShare[];
  created_at: string;
  updated_at: string;
}

export interface PageSummary extends Page {
  owner_name: string;
  user_role: 'owner' | ShareRole | 'super_admin';
}

export interface PageListResponse {
  items: PageSummary[];
  nextCursor: number | null;
  total: number;
}
