import type { BlockContent, BlockType } from '../../types';

export const BLOCK_OPTIONS: { type: BlockType; label: string }[] = [
    { type: 'text', label: 'ข้อความ' },
    { type: 'heading', label: 'หัวข้อ' },
    { type: 'checklist', label: 'Checklist' },
    { type: 'toggle', label: 'Toggle' },
    { type: 'post', label: 'โพสต์' },
    { type: 'image', label: 'รูปภาพ' },
];

export const DEFAULT_CONTENT: Record<BlockType, BlockContent> = {
    text: { text: '' },
    heading: { text: '', level: 1 },
    checklist: { text: '', checked: false },
    toggle: { text: '', collapsed: false },
    post: { text: '' },
    image: { text: '' },
};