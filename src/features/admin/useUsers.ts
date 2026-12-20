import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '../../api/client';
import type { PublicUser } from '../../types';

export type UserChanges = Partial<Pick<PublicUser, 'username' | 'email' | 'isActive'>>;

export function useUsers() {
    return useQuery({
        queryKey: ['users'],
        queryFn: () => apiFetch<{ users: PublicUser[] }>('/api/users').then((res) => res.users),
    });
}

function useUsersMutation<V>(request: (variables: V) => Promise<unknown>) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: request,
        onSuccess: () => queryClient.invalidateQueries({ queryKey: ['users'] }),
    });
}

export const useUpdateUser = () =>
    useUsersMutation(({ id, ...changes }: UserChanges & { id: string }) =>
        apiFetch(`/api/users/${id}`, { method: 'PATCH', body: JSON.stringify(changes) })
    );

export const useDeleteUser = () =>
    useUsersMutation((id: string) => apiFetch(`/api/users/${id}`, { method: 'DELETE' }));