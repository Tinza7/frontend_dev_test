import { Fragment } from 'react';
import { MAX_TREE_DEPTH } from '../../lib/tree';
import type { BlockTreeNode } from '../../types';
import { BlockItem } from './BlockItem';
import { DropSlot } from './dnd/DropSlot';
import { AddBlockButton } from './TypeMenu';
import type { EditorApi } from './types';

interface BlockListProps {
    nodes: BlockTreeNode[];
    api: EditorApi;
    parentId: string | null;
    depth: number;
}

export function BlockList({ nodes, api, parentId, depth }: BlockListProps) {
    const lastId = nodes.length > 0 ? nodes[nodes.length - 1].id : null;
    return (
        <>
            {!api.readOnly && <DropSlot parentId={parentId} afterId={null} />}
            {nodes.map((node) => (
                <Fragment key={node.id}>
                    <BlockItem node={node} api={api} depth={depth} />
                    {!api.readOnly && <DropSlot parentId={parentId} afterId={node.id} />}
                </Fragment>
            ))}
            {!api.readOnly && depth <= MAX_TREE_DEPTH && (
                <AddBlockButton label="+ เพิ่ม Block" onPick={(type) => api.addBlock(type, parentId, lastId)} />
            )}
        </>
    );
}