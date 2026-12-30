import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { fetchEventSource, EventStreamContentType } from '@microsoft/fetch-event-source';
import { API_BASE_URL, refreshAccessToken } from '@/api/api';
import { useAuthStore } from '@/store/authStore';
import { taskKeys } from '@/hooks/use-tasks';
import { shopItemKeys } from '@/hooks/use-shop-items';
import { mealKeys } from '@/hooks/use-meals';
import { recipeKeys } from '@/hooks/use-recipes';
import { WORKSPACES_QUERY_KEY, workspaceKeys } from '@/hooks/use-workspaces';
import { GROUPS_QUERY_KEY, groupKeys } from '@/hooks/use-groups';
import { ROUTES } from '@/config/routes';
import type { TaskResponse } from '@/types/api/task/TaskResponse';
import type { WorkspaceMemberResponse } from '@/types/api/workspace/WorkspaceMemberResponse';
import type { ShopItem, Workspace, WorkspaceGroup } from '@/types';

class FatalSseError extends Error {}

export function useUserRealtimeSync() {
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const token = useAuthStore((state) => state.accessToken);
    // Subscribe to primitive userId so unrelated user object updates never reconnect SSE
    const userId = useAuthStore((state) => state.user?.id);

    useEffect(() => {
        if (!token || !userId) return;

        const ctrl = new AbortController();

        const handleWorkspaceEviction = async (evictedWorkspaceId: string) => {
            // Cancel all current or planned refetches in parallel (prevent 403 due to race condition)
            await Promise.all([
                queryClient.cancelQueries({ queryKey: workspaceKeys.detail(evictedWorkspaceId) }),
                queryClient.cancelQueries({ queryKey: taskKeys.list(evictedWorkspaceId) }),
                queryClient.cancelQueries({ queryKey: shopItemKeys.list(evictedWorkspaceId) }),
                queryClient.cancelQueries({ queryKey: mealKeys.list(evictedWorkspaceId) }),
                queryClient.cancelQueries({ queryKey: workspaceKeys.overview(evictedWorkspaceId) }),
            ]);

            // Clear cache
            queryClient.removeQueries({ queryKey: workspaceKeys.detail(evictedWorkspaceId) });
            queryClient.removeQueries({ queryKey: taskKeys.list(evictedWorkspaceId) });
            queryClient.removeQueries({ queryKey: shopItemKeys.list(evictedWorkspaceId) });
            queryClient.removeQueries({ queryKey: mealKeys.list(evictedWorkspaceId) });
            queryClient.removeQueries({ queryKey: workspaceKeys.overview(evictedWorkspaceId) });

            // Strip evicted workspace from cached group details immediately so mounted group views don't re-fire 403s
            queryClient.setQueriesData<WorkspaceGroup>(
                { queryKey: [...GROUPS_QUERY_KEY, 'detail'] },
                (oldGroup) =>
                    oldGroup
                        ? {
                              ...oldGroup,
                              workspaces: oldGroup.workspaces.filter((ws) => ws.id !== evictedWorkspaceId),
                          }
                        : oldGroup
            );

            // Invalidate global lists (workspaces + groups in sidebar)
            queryClient.invalidateQueries({ queryKey: WORKSPACES_QUERY_KEY });
            queryClient.invalidateQueries({ queryKey: GROUPS_QUERY_KEY });

            // Safe redirect if user is in the workspace
            if (window.location.pathname.includes(`/workspace/${evictedWorkspaceId}`)) {
                navigate(ROUTES.DASHBOARD, { replace: true });
            }
        };

        const invalidateOverview = (wsId: string) => {
            queryClient.invalidateQueries({ queryKey: workspaceKeys.overview(wsId) });
        };

        let hasConnectedOnce = false;

        const connectSse = async () => {
            const url = `${API_BASE_URL}/users/me/events`;

            await fetchEventSource(url, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Accept': 'text/event-stream',
                },
                signal: ctrl.signal,
                async onopen(response) {
                    const contentType = response.headers.get('content-type') ?? '';
                    if (response.ok && contentType.includes(EventStreamContentType)) {
                        if (hasConnectedOnce) {
                            // Reconcile queries after an SSE reconnect so missed events never stay stale
                            queryClient.invalidateQueries({ queryKey: taskKeys.all });
                            queryClient.invalidateQueries({ queryKey: ['workspace'] });
                            queryClient.invalidateQueries({ queryKey: mealKeys.all });
                            queryClient.invalidateQueries({ queryKey: recipeKeys.all });
                            queryClient.invalidateQueries({ queryKey: WORKSPACES_QUERY_KEY });
                            queryClient.invalidateQueries({ queryKey: GROUPS_QUERY_KEY });
                        }
                        hasConnectedOnce = true;
                        return;
                    }
                    // On 401 refresh token once via shared single-flight helper; updated token triggers effect reconnect
                    if (response.status === 401) {
                        await refreshAccessToken();
                        throw new FatalSseError('SSE unauthorized, refreshing token');
                    }
                    if (response.status >= 400 && response.status < 500 && response.status !== 429) {
                        throw new FatalSseError(`SSE client error: ${response.status}`);
                    }
                    throw new Error(`SSE unexpected response: ${response.status}`);
                },
                onmessage(event) {
                    if (!event.data || event.event === 'INIT') return;

                    let parsed: { workspaceId: string; data: unknown };
                    try {
                        parsed = JSON.parse(event.data);
                    } catch {
                        return;
                    }
                    const workspaceId = parsed.workspaceId;
                    const payload = parsed.data;

                    // GROUPS
                    if (event.event === 'GROUPS_CHANGED') {
                        const groupPayload = payload as { groupId?: string; action?: string } | null;
                        const changedGroupId = groupPayload?.groupId;

                        if (groupPayload?.action === 'DELETED' && changedGroupId) {
                            void queryClient.cancelQueries({ queryKey: groupKeys.detail(changedGroupId) });
                            queryClient.removeQueries({ queryKey: groupKeys.detail(changedGroupId) });
                            if (window.location.pathname.includes(`/group/${changedGroupId}`)) {
                                navigate(ROUTES.DASHBOARD, { replace: true });
                            }
                        } else if (changedGroupId) {
                            queryClient.invalidateQueries({ queryKey: groupKeys.detail(changedGroupId) });
                        }
                        queryClient.invalidateQueries({ queryKey: GROUPS_QUERY_KEY });
                        return;
                    }

                    // WORKSPACE & MEMBERS
                    if (event.event === 'WORKSPACE_UPDATED') {
                        const updatedWs = payload as Workspace;
                        queryClient.setQueryData<Workspace>(
                            [...WORKSPACES_QUERY_KEY, workspaceId],
                            updatedWs
                        );
                        queryClient.invalidateQueries({ queryKey: WORKSPACES_QUERY_KEY });
                        queryClient.invalidateQueries({ queryKey: GROUPS_QUERY_KEY });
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
                        queryClient.invalidateQueries({ queryKey: GROUPS_QUERY_KEY });
                    }

                    if (event.event === 'MEMBERS_REMOVED' || event.event === 'MEMBER_REMOVED') {
                        const rawPayload = payload as string | string[];
                        const removedIds = Array.isArray(rawPayload) ? rawPayload : [rawPayload];
                        const removedSet = new Set(removedIds);

                        if (userId && removedSet.has(userId)) {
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
                        queryClient.invalidateQueries({ queryKey: GROUPS_QUERY_KEY });
                    }

                    if (event.event === 'WORKSPACE_OWNER_CHANGED') {
                        const newOwnerId = payload as string;
                        queryClient.setQueryData<Workspace>(
                            [...WORKSPACES_QUERY_KEY, workspaceId],
                            (oldWs) => oldWs ? { ...oldWs, ownerId: newOwnerId } : oldWs
                        );
                        queryClient.invalidateQueries({ queryKey: WORKSPACES_QUERY_KEY });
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
                        const deletedSet = new Set(payload as string[]);
                        queryClient.setQueryData<TaskResponse[]>(
                            taskKeys.list(workspaceId),
                            (oldTasks) => oldTasks ? oldTasks.filter(t => !deletedSet.has(t.id)) : oldTasks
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
                        const deletedSet = new Set(payload as string[]);
                        queryClient.setQueryData<ShopItem[]>(
                            shopItemKeys.list(workspaceId),
                            (oldItems) => oldItems ? oldItems.filter(i => !deletedSet.has(i.id)) : oldItems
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
                    if (err instanceof DOMException && err.name === 'AbortError') {
                        throw err; // Stop retrying on intentional abort
                    }
                    if (err instanceof FatalSseError) {
                        throw err; // Stop retrying on 401 (effect reconnects with new token) or 4xx
                    }
                    console.error('SSE Error, will retry:', err);
                    // Return retry interval in ms for transient network / 5xx errors
                    return 3000;
                }
            });
        };

        connectSse().catch((err) => {
            if (!(err instanceof FatalSseError) && !(err instanceof DOMException && err.name === 'AbortError')) {
                console.error('SSE connection closed:', err);
            }
        });

        return () => {
            ctrl.abort();
        };
    }, [token, userId, queryClient, navigate]);
}