export type PermissionAction =
  | 'view'
  | 'edit'
  | 'share'
  | 'delete'
  | 'publish'
  | 'manage_users';

export interface PageDetailResponse {
  page: import('./page').PageSummary;
  blocks: import('./block').BlockTreeNode[];
}
