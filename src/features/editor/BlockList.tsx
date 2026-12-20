import { MAX_TREE_DEPTH } from '../../lib/tree';
import type { BlockTreeNode } from '../../types';
import { BlockItem } from './BlockItem';
import { AddBlockButton } from './TypeMenu';
import type { EditorApi } from './types';

interface BlockListProps {
    nodes: BlockTreeNode[];
    api: EditorApi;
    parentId: string | null;
    depth: number; // ชั้นของ block ในรายการนี้
}

export function BlockList({ nodes, api, parentId, depth }: BlockListProps) {
    const lastId = nodes.length > 0 ? nodes[nodes.length - 1].id : null;
    return (
        <>
            {nodes.map((node) => (
                <BlockItem key={node.id} node={node} api={api} depth={depth} />
            ))}
            {!api.readOnly && depth <= MAX_TREE_DEPTH && (
                <AddBlockButton label="+ เพิ่ม Block" onPick={(type) => api.addBlock(type, parentId, lastId)} />
            )}
        </>
    );
}