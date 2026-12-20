import type { BlockContent, BlockTreeNode, BlockType } from '../../types';

export interface EditorApi {
    readOnly: boolean;
    updateContent: (node: BlockTreeNode, changes: Partial<BlockContent>) => void;
    addBlock: (type: BlockType, parentId: string | null, afterId: string | null, focus?: boolean) => void;
    replaceBlock: (node: BlockTreeNode, type: BlockType) => void;
    removeBlock: (id: string) => void;
}

export interface BlockProps {
    node: BlockTreeNode;
    api: EditorApi;
    depth: number; // ชั้นของ block นี้ (ชั้นบนสุด = 1)
}