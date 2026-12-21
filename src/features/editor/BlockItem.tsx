import { memo, type ComponentType } from 'react';
import type { BlockType } from '../../types';
import { ChecklistBlock } from './blocks/ChecklistBlock';
import { HeadingBlock } from './blocks/HeadingBlock';
import { ImageBlock } from './blocks/ImageBlock';
import { PostBlock } from './blocks/PostBlock';
import { TextBlock } from './blocks/TextBlock';
import { ToggleBlock } from './blocks/ToggleBlock';
import { DragHandle } from './dnd/DragHandle';
import { AddBlockButton } from './TypeMenu';
import type { BlockProps } from './types';

const RENDERERS: Record<BlockType, ComponentType<BlockProps>> = {
    heading: HeadingBlock,
    text: TextBlock,
    post: PostBlock,
    image: ImageBlock,
    checklist: ChecklistBlock,
    toggle: ToggleBlock,
};

export const BlockItem = memo(function BlockItem({ node, api, depth }: BlockProps) {
    const Renderer = RENDERERS[node.type];
    return (
        <div data-block-id={node.id} style={{ display: 'flex', gap: 4, margin: '4px 0', alignItems: 'flex-start' }}>
            {!api.readOnly && (
                <div className="gutter" style={{ display: 'flex', gap: 2, flexShrink: 0 }}>
                    <DragHandle id={node.id} />
                    <AddBlockButton onPick={(type) => api.addBlock(type, node.parent_id, node.id)} />
                    <button onClick={() => api.removeBlock(node.id)} aria-label="ลบ Block">🗑</button>
                </div>
            )}
            <div style={{ flex: 1, minWidth: 0 }}>
                <Renderer node={node} api={api} depth={depth} />
            </div>
        </div>
    );
});