import { useCallback } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '../../api/client';
import { patchBlockInTree } from '../../lib/tree';
import type { Block, BlockContent, BlockTreeNode, BlockType, PageDetailResponse } from '../../types';
import { DEFAULT_CONTENT } from './blockTypes';

export function useEditorPage(pageId: string) {
    const queryClient = useQueryClient();
    const key = ['editor', pageId];

    const query = useQuery({
        queryKey: key,
        queryFn: () => apiFetch<PageDetailResponse>(`/api/pages/${pageId}`),
    });

    const refresh = useCallback(
        () => queryClient.invalidateQueries({ queryKey: ['editor', pageId] }),
        [queryClient, pageId]
    );

    const patchCache = (id: string, patch: Partial<BlockTreeNode>) =>
        queryClient.setQueryData<PageDetailResponse>(key, (old) =>
            old && { ...old, blocks: patchBlockInTree(old.blocks, id, patch) }
        );

    // ----- แก้เนื้อหา -----
    const save = useMutation({
        mutationFn: (v: { id: string; content: BlockContent; version: number }) =>
            apiFetch<{ block: Block }>(`/api/blocks/${v.id}`, {
                method: 'PATCH',
                body: JSON.stringify({ content: v.content, version: v.version }),
            }),
        onMutate: ({ id, content }) => {
            patchCache(id, { content });
        },
        onSuccess: ({ block }) => {
            patchCache(block.id, { version: block.version });
        },
    });

    const updateContent = useCallback(
        (node: BlockTreeNode, changes: Partial<BlockContent>) =>
            save.mutate({ id: node.id, content: { ...node.content, ...changes }, version: node.version }),
        [save.mutate]
    );

    // ----- เพิ่ม block -----
    const add = useMutation({
        mutationFn: (v: { type: BlockType; parent_id: string | null; after_id: string | null }) =>
            apiFetch<{ block: Block }>(`/api/pages/${pageId}/blocks`, {
                method: 'POST',
                body: JSON.stringify({ ...v, content: DEFAULT_CONTENT[v.type] }),
            }),
        onSuccess: refresh,
    });

    const addBlock = useCallback(
        (type: BlockType, parentId: string | null, afterId: string | null) =>
            add.mutate({ type, parent_id: parentId, after_id: afterId }),
        [add.mutate]
    );

    // ----- ลบ block (ใช้ร่วมกับ useUndoableDelete) -----
    const deleteNow = useCallback(
        async (id: string) => {
            await apiFetch(`/api/blocks/${id}`, { method: 'DELETE' });
            await refresh();
        },
        [refresh]
    );

    // เลือกชนิดจากเมนู "/" : สร้าง block ใหม่ต่อจาก block ที่พิมพ์ "/" แล้วลบ block เดิม
    const replaceBlock = useCallback(
        async (node: BlockTreeNode, type: BlockType) => {
            try {
                await add.mutateAsync({ type, parent_id: node.parent_id, after_id: node.id });
                await deleteNow(node.id);
            } catch {
                // ข้อผิดพลาดตอนสร้างแสดงผ่าน saveError อยู่แล้ว
            }
        },
        [add.mutateAsync, deleteNow]
    );

    return { ...query, updateContent, addBlock, replaceBlock, deleteNow, saveError: save.error ?? add.error };
}