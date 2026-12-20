import { useCallback } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '../../api/client';
import { buildBlockTree, flattenBlockTree, moveBlock, patchBlockInTree } from '../../lib/tree';
import type { Block, BlockTreeNode, BlockType, PageDetailResponse } from '../../types';
import { DEFAULT_CONTENT } from './blockTypes';
import { focusBlock } from './focusBlock';
import { useAutosave } from './useAutosave';
import { useEditorHistory } from './useEditorHistory';

export function useEditorPage(pageId: string) {
    const queryClient = useQueryClient();
    const key = ['editor', pageId];

    const patchCache = (id: string, patch: Partial<BlockTreeNode>) =>
        queryClient.setQueryData<PageDetailResponse>(key, (old) =>
            old && { ...old, blocks: patchBlockInTree(old.blocks, id, patch) }
        );

    const autosave = useAutosave(patchCache);

    const query = useQuery({
        queryKey: key,
        refetchOnWindowFocus: false, // ไม่โหลดทับระหว่างแก้ไข ถ้าชนกันให้ระบบ 409 จัดการ
        queryFn: async () => {
            const res = await apiFetch<PageDetailResponse>(`/api/pages/${pageId}`);
            return { ...res, blocks: autosave.restoreUnsaved(res.blocks) };
        },
    });

    const refresh = useCallback(
        () => queryClient.invalidateQueries({ queryKey: ['editor', pageId] }),
        [queryClient, pageId]
    );

    // ----- เพิ่ม block -----
    const add = useMutation({
        mutationFn: ({ focus: _, ...v }: { type: BlockType; parent_id: string | null; after_id: string | null; focus?: boolean }) =>
            apiFetch<{ block: Block }>(`/api/pages/${pageId}/blocks`, {
                method: 'POST',
                body: JSON.stringify({ ...v, content: DEFAULT_CONTENT[v.type] }),
            }),
        onSuccess: async ({ block }, variables) => {
            await refresh();
            if (variables.focus) focusBlock(block.id); // เพิ่มด้วยคีย์บอร์ด → พิมพ์ต่อได้เลย
        },
    });

    const addBlock = useCallback(
        (type: BlockType, parentId: string | null, afterId: string | null, focus = false) =>
            add.mutate({ type, parent_id: parentId, after_id: afterId, focus }),
        [add.mutate]
    );

    // ----- ลบ block -----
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

    // ----- ย้าย block (drag & drop) -----
    const move = useMutation({
        mutationFn: (v: { block: Block; parentId: string | null; afterId: string | null }) =>
            apiFetch<{ blocks: BlockTreeNode[] }>(`/api/blocks/${v.block.id}/move`, {
                method: 'POST',
                body: JSON.stringify({ parent_id: v.parentId, after_id: v.afterId, version: v.block.version }),
            }),
        onMutate: ({ block, parentId, afterId }) => {
            queryClient.setQueryData<PageDetailResponse>(key, (old) => {
                if (!old) return old;
                const moved = moveBlock(flattenBlockTree(old.blocks), block.id, parentId, afterId).map((b) =>
                    b.id === block.id ? { ...b, version: b.version + 1 } : b
                );
                return { ...old, blocks: buildBlockTree(moved) };
            });
        },
        onSuccess: ({ blocks }) => {
            queryClient.setQueryData<PageDetailResponse>(
                key,
                (old) => old && { ...old, blocks: autosave.restoreUnsaved(blocks) }
            );
        },
        onError: refresh,
    });

    const moveTo = useCallback(
        (block: Block, parentId: string | null, afterId: string | null) => move.mutate({ block, parentId, afterId }),
        [move.mutate]
    );

    // ประวัติ Undo/Redo ครอบการแก้ไขและการย้าย
    const history = useEditorHistory({
        getBlocks: () => flattenBlockTree(queryClient.getQueryData<PageDetailResponse>(key)?.blocks ?? []),
        queue: autosave.queue,
        move: moveTo,
    });

    return {
        ...query,
        updateContent: history.updateContent,
        addBlock,
        replaceBlock,
        moveTo: history.moveTo,
        undo: history.undo,
        redo: history.redo,
        deleteNow,
        saveError: add.error ?? move.error,
        saveStatus: autosave.status,
        saveErrorMessage: autosave.errorMessage,
        conflicts: autosave.conflicts,
        retrySave: autosave.retry,
        resolveConflict: autosave.resolve,
    };
}