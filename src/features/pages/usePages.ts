import { keepPreviousData, useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '../../api/client';
import type { PageListResponse, PageShareDetail, PageSummary, ShareRole } from '../../types';

export type PageWithShares = PageSummary & { share_details: PageShareDetail[] };

export interface PageUpdate {
    title?: string;
    is_published?: boolean;
    addShare?: { email: string; role: ShareRole };
    removeShareUserId?: string;
}

const PAGE_SIZE = 10;

export function usePageList(q: string) {
    return useInfiniteQuery({
        queryKey: ['pages', q],
        initialPageParam: 0,
        queryFn: ({ pageParam }) =>
            apiFetch<PageListResponse>(`/api/pages?q=${encodeURIComponent(q)}&cursor=${pageParam}&limit=${PAGE_SIZE}`),
        getNextPageParam: (last) => last.nextCursor ?? undefined,
        placeholderData: keepPreviousData, // พิมพ์ค้นหาแล้วรายการเดิมไม่กะพริบหาย
    });
}

// ใช้ใน ShareDialog เพราะรายการ Page ไม่มี share_details
export function usePageDetail(id: string) {
    return useQuery({
        queryKey: ['page', id],
        queryFn: () => apiFetch<{ page: PageWithShares }>(`/api/pages/${id}`).then((res) => res.page),
    });
}

// ทุก mutation สำเร็จแล้วให้โหลดรายการใหม่
function useRefreshingMutation<V>(request: (variables: V) => Promise<unknown>) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: request,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['pages'] });
            queryClient.invalidateQueries({ queryKey: ['page'] });
        },
    });
}

export const useCreatePage = () =>
    useRefreshingMutation((title: string) =>
        apiFetch('/api/pages', { method: 'POST', body: JSON.stringify({ title }) })
    );

export const useUpdatePage = () =>
    useRefreshingMutation(({ id, ...changes }: PageUpdate & { id: string }) =>
        apiFetch(`/api/pages/${id}`, { method: 'PATCH', body: JSON.stringify(changes) })
    );

export const useDeletePage = () =>
    useRefreshingMutation((id: string) => apiFetch(`/api/pages/${id}`, { method: 'DELETE' }));