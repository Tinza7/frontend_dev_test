export type BlockType =
  | 'heading'
  | 'text'
  | 'post'
  | 'image'
  | 'checklist'
  | 'toggle';

export interface BlockContent {
  text: string;
  level?: 1 | 2 | 3;
  checked?: boolean;
  url?: string;
  caption?: string;
  collapsed?: boolean;
}

export interface Block {
  id: string;
  page_id: string;
  type: BlockType;
  content: BlockContent;
  parent_id: string | null;
  position: number;
  version: number;
  created_at: string;
  author_id: string;
  author_name?: string;
}

export interface BlockTreeNode extends Block {
  children: BlockTreeNode[];
}
