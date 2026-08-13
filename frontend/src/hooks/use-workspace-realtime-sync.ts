import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { fetchEventSource } from '@microsoft/fetch-event-source';
import { useAuthStore } from '@/store/authStore';
import { taskKeys } from '@/hooks/use-tasks';
import type { TaskResponse } from '@/types/api/task/TaskResponse';
import {WORKSPACES_QUERY_KEY} from "@/hooks/use-workspaces.ts";
import type {WorkspaceMemberResponse} from "@/types/api/workspace/WorkspaceMemberResponse.ts";
import type {ShopItem} from "@/types";
import {mealKeys} from "@/hooks/use-meals.ts";

export function useWorkspaceRealtimeSync(workspaceId: string | undefined) {
    const queryClient = useQueryClient();
    const token = useAuthStore((state) => state.accessToken);

    useEffect(() => {
        if (!workspaceId || workspaceId === "undefined" || !token) return;

        const ctrl = new AbortController();

        const connectSse = async () => {
            const url = `${import.meta.env.VITE_API_URL}/workspaces/${workspaceId}/events`;

            await fetchEventSource(url, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Accept': 'text/event-stream',
                },
                signal: ctrl.signal,

                onmessage(event) {
                    if (!event.data) return;

                    // Ignore INIT ping
                    if (event.event === 'INIT') {
                        console.log('SSE Connected:', event.data);
                        return;
                    }

                    const payload = JSON.parse(event.data);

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
                    }

                    if (event.event === 'TASK_UPDATED') {
                        const updatedTask = payload as TaskResponse;
                        queryClient.setQueryData<TaskResponse[]>(
                            taskKeys.list(workspaceId),
                            (oldTasks) => oldTasks ? oldTasks.map(t => t.id === updatedTask.id ? updatedTask : t) : oldTasks
                        );
                    }

                    if (event.event === 'TASK_DELETED') {
                        const deletedTask = payload as TaskResponse;
                        queryClient.setQueryData<TaskResponse[]>(
                            taskKeys.list(workspaceId),
                            (oldTasks) => oldTasks ? oldTasks.filter(t => t.id !== deletedTask.id) : oldTasks
                        );
                    }

                    if (event.event === 'TASKS_BULK_DELETED') {
                        const deletedIds = payload as string[];
                        queryClient.setQueryData<TaskResponse[]>(
                            taskKeys.list(workspaceId),
                            (oldTasks) => oldTasks ? oldTasks.filter(t => !deletedIds.includes(t.id)) : oldTasks
                        );
                    }

                    if (event.event === 'MEMBER_REMOVED') {
                        const removedUserId = payload as string;

                        queryClient.setQueryData<WorkspaceMemberResponse[]>(
                            [...WORKSPACES_QUERY_KEY, workspaceId, 'members'],
                            (oldMembers) => oldMembers ? oldMembers.filter(m => m.id !== removedUserId) : oldMembers
                        );

                        queryClient.setQueryData<TaskResponse[]>(
                            taskKeys.list(workspaceId),
                            (oldTasks) => {
                                if (!oldTasks) return oldTasks;
                                return oldTasks.map(t => {
                                    if (t.assignee?.id === removedUserId) {
                                        return { ...t, assignee: null };
                                    }
                                    return t;
                                });
                            }
                        );

                        const currentUser = useAuthStore.getState().user;
                        if (currentUser?.id === removedUserId) {
                            window.location.href = '/dashboard';
                        }
                    }

                    if (event.event === 'SHOP_ITEM_CREATED') {
                        const newItem = payload as ShopItem;
                        if (!newItem.id) return;

                        queryClient.setQueryData<ShopItem[]>(
                            ['workspace', workspaceId, 'shop-items'],
                            (oldItems) => {
                                if (!oldItems) return [newItem];
                                if (oldItems.some(i => i.id === newItem.id)) return oldItems;
                                return [...oldItems, newItem];
                            }
                        );
                    }

                    if (event.event === 'SHOP_ITEMS_BULK_CREATED') {
                        const newItems = payload as ShopItem[];
                        queryClient.setQueryData<ShopItem[]>(
                            ['workspace', workspaceId, 'shop-items'],
                            (oldItems) => {
                                if (!oldItems) return newItems;
                                const existingIds = new Set(oldItems.map(i => i.id));
                                const filteredNew = newItems.filter(i => !existingIds.has(i.id));
                                return [...oldItems, ...filteredNew].sort((a, b) => a.position - b.position);
                            }
                        );
                    }

                    if (event.event === 'SHOP_ITEM_UPDATED') {
                        const updatedItem = payload as ShopItem;
                        queryClient.setQueryData<ShopItem[]>(
                            ['workspace', workspaceId, 'shop-items'],
                            (oldItems) => {
                                if (!oldItems) return oldItems;
                                return oldItems.map(i => i.id === updatedItem.id ? updatedItem : i)
                                    .sort((a, b) => a.position - b.position);
                            }
                        );
                    }

                    if (event.event === 'SHOP_ITEM_DELETED') {
                        const deletedItem = payload as ShopItem;
                        queryClient.setQueryData<ShopItem[]>(
                            ['workspace', workspaceId, 'shop-items'],
                            (oldItems) => oldItems ? oldItems.filter(i => i.id !== deletedItem.id) : oldItems
                        );
                    }

                    if (event.event === 'SHOP_ITEMS_BULK_DELETED') {
                        const deletedIds = payload as string[];
                        queryClient.setQueryData<ShopItem[]>(
                            ['workspace', workspaceId, 'shop-items'],
                            (oldItems) => oldItems ? oldItems.filter(i => !deletedIds.includes(i.id)) : oldItems
                        );
                    }

                    if (
                        event.event === 'MEAL_PLAN_CREATED' ||
                        event.event === 'MEAL_PLAN_UPDATED' ||
                        event.event === 'MEAL_PLAN_DELETED' ||
                        event.event === 'MEAL_PLANS_BULK_CREATED' ||
                        event.event === 'RECIPE_DELETED' ||
                        event.event === 'RECIPE_UPDATED'
                    ) {
                        // Meal plan is dependent on date ranges - cache splice could create errors
                        // Let TanStack refetch data on SSE collision - most simple solution
                        queryClient.invalidateQueries({ queryKey: mealKeys.list(workspaceId) });
                    }
                },
                onclose() {
                    // fetchEventSource lib will try to reconnect itself
                },
                onerror(err) {
                    if (err instanceof DOMException && err.name === 'AbortError') {
                        return;
                    }
                    if (err.message && err.message.includes('content-type')) {
                        console.warn('SSE: Connection interrupted while render, reconnecting...');
                        return;
                    }
                    console.error('SSE Error:', err);
                    throw err;
                }
            });
        };

        connectSse();

        return () => {
            ctrl.abort();
        };
    }, [workspaceId, token, queryClient]);
}