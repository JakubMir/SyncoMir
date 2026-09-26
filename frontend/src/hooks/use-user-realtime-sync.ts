import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { fetchEventSource } from '@microsoft/fetch-event-source';
import { useAuthStore } from '@/store/authStore';
import { taskKeys } from '@/hooks/use-tasks';
import { shopItemKeys } from '@/hooks/use-shop-items';
import { mealKeys } from '@/hooks/use-meals';
import { WORKSPACES_QUERY_KEY } from '@/hooks/use-workspaces';
import { ROUTES } from '@/config/routes';
import type { TaskResponse } from '@/types/api/task/TaskResponse';
import type { WorkspaceMemberResponse } from '@/types/api/workspace/WorkspaceMemberResponse';
import type { ShopItem, Workspace } from '@/types';

export function useUserRealtimeSync() {
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const token = useAuthStore((state) => state.accessToken);
    const user = useAuthStore((state) => state.user);

    useEffect(() => {
        if (!token || !user) return;

        const ctrl = new AbortController();

        const handleWorkspaceEviction = async (evictedWorkspaceId: string) => {
            // Cancel all current or planned refetch (prevent 403 due to race condition)
            await queryClient.cancelQueries({ queryKey: ['workspace', evictedWorkspaceId] });
            await queryClient.cancelQueries({ queryKey: taskKeys.list(evictedWorkspaceId) });
            await queryClient.cancelQueries({ queryKey: shopItemKeys.list(evictedWorkspaceId) });
            await queryClient.cancelQueries({ queryKey: mealKeys.list(evictedWorkspaceId) });
            await queryClient.cancelQueries({ queryKey: [...WORKSPACES_QUERY_KEY, evictedWorkspaceId, 'overview'] });

            // Clear cache
            queryClient.removeQueries({ queryKey: ['workspace', evictedWorkspaceId] });
            queryClient.removeQueries({ queryKey: taskKeys.list(evictedWorkspaceId) });
            queryClient.removeQueries({ queryKey: shopItemKeys.list(evictedWorkspaceId) });
            queryClient.removeQueries({ queryKey: mealKeys.list(evictedWorkspaceId) });
            queryClient.removeQueries({ queryKey: [...WORKSPACES_QUERY_KEY, evictedWorkspaceId, 'overview'] });

            // Invalidate only global list of workspaces (for sidebar etc.)
            queryClient.invalidateQueries({ queryKey: WORKSPACES_QUERY_KEY });

            // Safe redirect if user is in the workspace
            if (window.location.pathname.includes(`/workspace/${evictedWorkspaceId}`)) {
                navigate(ROUTES.DASHBOARD, { replace: true });
            }
        };

        const invalidateOverview = (wsId: string) => {
            queryClient.invalidateQueries({ queryKey: [...WORKSPACES_QUERY_KEY, wsId, 'overview'] });
        };

        const connectSse = async () => {
            const url = `${import.meta.env.VITE_API_URL}/users/me/events`;

            await fetchEventSource(url, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Accept': 'text/event-stream',
                },
                signal: ctrl.signal,
                onmessage(event) {
                    if (!event.data || event.event === 'INIT') return;

                    const parsed = JSON.parse(event.data);
                    const workspaceId = parsed.workspaceId;
                    const payload = parsed.data;

                    // WORKSPACE & MEMBERS
                    if (event.event === 'WORKSPACE_UPDATED') {
                        const updatedWs = payload as Workspace;
                        queryClient.setQueryData<Workspace>(
                            [...WORKSPACES_QUERY_KEY, workspaceId],
                            updatedWs
                        );
                        queryClient.invalidateQueries({ queryKey: WORKSPACES_QUERY_KEY });
                    }

                    if (event.event === 'WORKSPACE_DELETED') {
                        handleWorkspaceEviction(workspaceId);
                    }

                    if (event.event === 'MEMBERS_ADDED') {
                        const newMembers = payload as WorkspaceMemberResponse[];
                        queryClient.setQueryData<WorkspaceMemberResponse[]>(
                            [...WORKSPACES_QUERY_KEY, workspaceId, 'members'],
                            (oldMembers) => {
                                if (!oldMembers) return newMembers;
                                const existingIds = new Set(oldMembers.map(m => m.id));
                                const filtered = newMembers.filter(m => !existingIds.has(m.id));
                                return [...oldMembers, ...filtered];
                            }
                        );
                        queryClient.invalidateQueries({ queryKey: WORKSPACES_QUERY_KEY });
                    }

                    if (event.event === 'MEMBERS_REMOVED' || event.event === 'MEMBER_REMOVED') {
                        const rawPayload = payload as string | string[];
                        const removedIds = Array.isArray(rawPayload) ? rawPayload : [rawPayload];
                        const removedSet = new Set(removedIds);

                        if (user?.id && removedSet.has(user.id)) {
                            handleWorkspaceEviction(workspaceId);
                            return;
                        }

                        queryClient.setQueryData<WorkspaceMemberResponse[]>(
                            [...WORKSPACES_QUERY_KEY, workspaceId, 'members'],
                            (oldMembers) => oldMembers ? oldMembers.filter(m => !removedSet.has(m.id)) : oldMembers
                        );

                        queryClient.setQueryData<TaskResponse[]>(
                            taskKeys.list(workspaceId),
                            (oldTasks) => {
                                if (!oldTasks) return oldTasks;
                                return oldTasks.map(t => {
                                    if (t.assignee?.id && removedSet.has(t.assignee.id)) {
                                        return { ...t, assignee: null };
                                    }
                                    return t;
                                });
                            }
                        );

                        invalidateOverview(workspaceId);
                    }

                    if (event.event === 'WORKSPACE_OWNER_CHANGED') {
                        const newOwnerId = payload as string;
                        queryClient.setQueryData<Workspace>(
                            [...WORKSPACES_QUERY_KEY, workspaceId],
                            (oldWs) => oldWs ? { ...oldWs, ownerId: newOwnerId } : oldWs
                        );
                        queryClient.invalidateQueries({ queryKey: [...WORKSPACES_QUERY_KEY, workspaceId, 'members'] });
                    }

                    // TASKS
                    if (event.event === 'TASK_CREATED') {
                        const newTask = payload as TaskResponse;
                        if (!newTask.id) return;
                        queryClient.setQueryData<TaskResponse[]>(
                            taskKeys.list(workspaceId),
                            (oldTasks) => {
                                if (!oldTasks) return [newTask];
                                if (oldTasks.some(t => t.id === newTask.id)) return oldTasks;
                                return [...oldTasks, newTask];
                            }
                        );
                        invalidateOverview(workspaceId);
                    }

                    if (event.event === 'TASK_UPDATED') {
                        const updatedTask = payload as TaskResponse;
                        queryClient.setQueryData<TaskResponse[]>(
                            taskKeys.list(workspaceId),
                            (oldTasks) => oldTasks ? oldTasks.map(t => t.id === updatedTask.id ? updatedTask : t) : oldTasks
                        );
                        invalidateOverview(workspaceId);
                    }

                    if (event.event === 'TASKS_STATUS_UPDATED') {
                        const { completed } = payload as { completed: boolean };
                        queryClient.setQueryData<TaskResponse[]>(
                            taskKeys.list(workspaceId),
                            (oldTasks) => oldTasks ? oldTasks.map((t) => ({ ...t, completed })) : oldTasks
                        );
                        invalidateOverview(workspaceId);
                    }

                    if (event.event === 'TASK_DELETED') {
                        const deletedTask = payload as TaskResponse;
                        queryClient.setQueryData<TaskResponse[]>(
                            taskKeys.list(workspaceId),
                            (oldTasks) => oldTasks ? oldTasks.filter(t => t.id !== deletedTask.id) : oldTasks
                        );
                        invalidateOverview(workspaceId);
                    }

                    if (event.event === 'TASKS_BULK_DELETED') {
                        const deletedIds = payload as string[];
                        queryClient.setQueryData<TaskResponse[]>(
                            taskKeys.list(workspaceId),
                            (oldTasks) => oldTasks ? oldTasks.filter(t => !deletedIds.includes(t.id)) : oldTasks
                        );
                        invalidateOverview(workspaceId);
                    }

                    // SHOPPING ITEMS
                    if (event.event === 'SHOP_ITEM_CREATED') {
                        const newItem = payload as ShopItem;
                        if (!newItem.id) return;
                        queryClient.setQueryData<ShopItem[]>(
                            shopItemKeys.list(workspaceId),
                            (oldItems) => {
                                if (!oldItems) return [newItem];
                                if (oldItems.some(i => i.id === newItem.id)) return oldItems;
                                return [...oldItems, newItem];
                            }
                        );
                        invalidateOverview(workspaceId);
                    }

                    if (event.event === 'SHOP_ITEMS_BULK_CREATED') {
                        const newItems = payload as ShopItem[];
                        queryClient.setQueryData<ShopItem[]>(
                            shopItemKeys.list(workspaceId),
                            (oldItems) => {
                                if (!oldItems) return newItems;
                                const existingIds = new Set(oldItems.map(i => i.id));
                                const filteredNew = newItems.filter(i => !existingIds.has(i.id));
                                return [...oldItems, ...filteredNew].sort((a, b) => a.position - b.position);
                            }
                        );
                        invalidateOverview(workspaceId);
                    }

                    if (event.event === 'SHOP_ITEM_UPDATED') {
                        const updatedItem = payload as ShopItem;
                        queryClient.setQueryData<ShopItem[]>(
                            shopItemKeys.list(workspaceId),
                            (oldItems) => {
                                if (!oldItems) return oldItems;
                                return oldItems.map(i => i.id === updatedItem.id ? updatedItem : i)
                                    .sort((a, b) => a.position - b.position);
                            }
                        );
                        invalidateOverview(workspaceId);
                    }

                    if (event.event === 'SHOP_ITEMS_STATUS_UPDATED') {
                        const { isBought } = payload as { isBought: boolean };
                        queryClient.setQueryData<ShopItem[]>(
                            shopItemKeys.list(workspaceId),
                            (oldItems) => oldItems ? oldItems.map((i) => ({ ...i, isBought })) : oldItems
                        );
                        invalidateOverview(workspaceId);
                    }

                    if (event.event === 'SHOP_ITEM_DELETED') {
                        const deletedItem = payload as ShopItem;
                        queryClient.setQueryData<ShopItem[]>(
                            shopItemKeys.list(workspaceId),
                            (oldItems) => oldItems ? oldItems.filter(i => i.id !== deletedItem.id) : oldItems
                        );
                        invalidateOverview(workspaceId);
                    }

                    if (event.event === 'SHOP_ITEMS_BULK_DELETED') {
                        const deletedIds = payload as string[];
                        queryClient.setQueryData<ShopItem[]>(
                            shopItemKeys.list(workspaceId),
                            (oldItems) => oldItems ? oldItems.filter(t => !deletedIds.includes(t.id)) : oldItems
                        );
                        invalidateOverview(workspaceId);
                    }

                    // MEAL PLANS
                    if (
                        event.event === 'MEAL_PLAN_CREATED' ||
                        event.event === 'MEAL_PLAN_UPDATED' ||
                        event.event === 'MEAL_PLAN_DELETED' ||
                        event.event === 'MEAL_PLANS_BULK_CREATED' ||
                        event.event === 'RECIPE_DELETED' ||
                        event.event === 'RECIPE_UPDATED'
                    ) {
                        queryClient.invalidateQueries({ queryKey: mealKeys.list(workspaceId) });
                        invalidateOverview(workspaceId);
                    }
                },
                onerror(err) {
                    if (err instanceof DOMException && err.name === 'AbortError') return;
                    if (err.message && err.message.includes('content-type')) return;
                    console.error('SSE Error:', err);
                    throw err;
                }
            });
        };

        connectSse();

        return () => {
            ctrl.abort();
        };
    }, [token, user, queryClient, navigate]);
}