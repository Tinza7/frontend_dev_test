import type { Block, Page, User } from '../types';

export interface DbState {
  users: User[];
  pages: Page[];
  blocks: Block[];
}

export function createSeedDb(): DbState {
  const now = new Date().toISOString();
  const users: User[] = [
    {
      id: 'user-admin',
      username: 'superadmin',
      email: 'admin@blockpages.local',
      password: 'Password123!',
      role: 'super_admin',
      isActive: true,
      createdAt: now,
    },
    {
      id: 'user-alice',
      username: 'alice',
      email: 'alice@blockpages.local',
      password: 'Password123!',
      role: 'general',
      isActive: true,
      createdAt: now,
    },
    {
      id: 'user-bob',
      username: 'bob',
      email: 'bob@blockpages.local',
      password: 'Password123!',
      role: 'general',
      isActive: true,
      createdAt: now,
    },
  ];

  const pages: Page[] = [
    {
      id: 'page-welcome',
      title: 'Welcome to Block Pages',
      slug: 'welcome-to-block-pages',
      owner_id: 'user-alice',
      is_published: true,
      shares: [{ user_id: 'user-bob', role: 'editor' }],
      created_at: now,
      updated_at: now,
    },
    {
      id: 'page-notes',
      title: 'Alice Private Notes',
      slug: 'alice-private-notes',
      owner_id: 'user-alice',
      is_published: false,
      shares: [{ user_id: 'user-bob', role: 'viewer' }],
      created_at: now,
      updated_at: now,
    },
  ];

  const blocks: Block[] = [
    {
      id: 'blk-1',
      page_id: 'page-welcome',
      type: 'heading',
      content: { text: 'คู่มือเริ่มต้น Block Pages', level: 1 },
      parent_id: null,
      position: 0,
      version: 1,
      created_at: now,
      author_id: 'user-alice',
    },
    {
      id: 'blk-2',
      page_id: 'page-welcome',
      type: 'text',
      content: { text: 'พิมพ์ "/" ที่ต้นบรรทัด หรือกด "+" เพื่อเพิ่ม Block ใหม่' },
      parent_id: null,
      position: 1,
      version: 1,
      created_at: now,
      author_id: 'user-alice',
    },
    {
      id: 'blk-3',
      page_id: 'page-welcome',
      type: 'toggle',
      content: { text: 'ตัวอย่าง Toggle ซ้อนได้สูงสุด 3 ชั้น', collapsed: false },
      parent_id: null,
      position: 2,
      version: 1,
      created_at: now,
      author_id: 'user-alice',
    },
    {
      id: 'blk-4',
      page_id: 'page-welcome',
      type: 'checklist',
      content: { text: 'ลากวางเพื่อเรียงลำดับหรือย้ายเข้า Toggle', checked: true },
      parent_id: 'blk-3',
      position: 0,
      version: 1,
      created_at: now,
      author_id: 'user-alice',
    },
  ];

  return { users, pages, blocks };
}
