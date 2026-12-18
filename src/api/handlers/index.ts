import { authHandlers } from './auth';
import { blocksHandlers } from './blocks';
import { pagesHandlers } from './pages';
import { publicHandlers } from './public';
import { uploadsHandlers } from './uploads';
import { usersHandlers } from './users';

export const handlers = [
  ...authHandlers,
  ...pagesHandlers,
  ...publicHandlers,
  ...blocksHandlers,
  ...uploadsHandlers,
  ...usersHandlers,
];
