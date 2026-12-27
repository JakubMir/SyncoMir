import axios, { type InternalAxiosRequestConfig } from 'axios';
import { useAuthStore } from '@/store/authStore';
import { queryClient } from '@/lib/query-client';
import { cancelAllPendingUndos } from '@/lib/utils';
import type { AuthResponseDTO } from '@/types';

// Default to same-origin /api (proxied by Vite in dev and Caddy in production) so HttpOnly cookies stay first-party
export const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

const CSRF_HEADER = { 'X-Requested-With': 'XMLHttpRequest' };

const api = axios.create({
    baseURL: API_BASE_URL,
    withCredentials: true,
    headers: {
        'Content-Type': 'application/json',
        ...CSRF_HEADER,
    },
});

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
    _retry?: boolean;
}

let refreshPromise: Promise<string | null> | null = null;

export const clearSessionCache = () => {
    cancelAllPendingUndos();
    void queryClient.cancelQueries();
    queryClient.clear();
};

const forceLogout = () => {
    clearSessionCache();
    useAuthStore.getState().logout();
};

const setAuthHeader = (config: InternalAxiosRequestConfig, token: string) => {
    if (config.headers && typeof config.headers.set === 'function') {
        config.headers.set('Authorization', `Bearer ${token}`);
    } else if (config.headers) {
        config.headers.Authorization = `Bearer ${token}`;
    }
};

// Single-flight refresh shared by initial app bootstrap, Axios 401 interceptor, and SSE reconnects
export const refreshAccessToken = async (): Promise<string | null> => {
    if (refreshPromise) {
        return refreshPromise;
    }

    refreshPromise = (async () => {
        try {
            const response = await axios.post<{ data: AuthResponseDTO }>(
                `${API_BASE_URL}/auth/refresh`,
                null,
                {
                    withCredentials: true,
                    headers: CSRF_HEADER,
                }
            );

            const { userId, email, name, accessToken } = response.data.data;
            const previousUserId = useAuthStore.getState().user?.id;
            if (previousUserId && previousUserId !== userId) {
                clearSessionCache();
            }
            useAuthStore.getState().setAuth({ id: userId, email, name }, accessToken);

            return accessToken;
        } catch {
            // Logout user and clear cached data if refresh cookie is missing, expired, or revoked
            forceLogout();
            return null;
        } finally {
            refreshPromise = null;
        }
    })();

    return refreshPromise;
};

api.interceptors.request.use(
    (config) => {
        const token = useAuthStore.getState().accessToken;
        if (token) {
            setAuthHeader(config, token);
        }
        return config;
    },
    (error: unknown) => Promise.reject(error)
);

api.interceptors.response.use(
    (response) => response,
    async (error: unknown) => {
        if (!axios.isAxiosError(error) || !error.config) {
            return Promise.reject(error);
        }

        const originalRequest = error.config as RetryableRequestConfig;
        const url = originalRequest.url ?? '';

        // Never trigger refresh retry on auth lifecycle or credential-verification endpoints
        if (
            url.includes('/auth/login') ||
            url.includes('/auth/google') ||
            url.includes('/auth/refresh') ||
            url.includes('/auth/logout') ||
            url.includes('/users/me/password')
        ) {
            return Promise.reject(error);
        }

        // When 401 and we did not try silent retry yet
        if (error.response?.status === 401 && !originalRequest._retry) {
            originalRequest._retry = true;
            const requestUserId = useAuthStore.getState().user?.id;

            const newAccessToken = await refreshAccessToken();
            const currentUserId = useAuthStore.getState().user?.id;
            if (!newAccessToken || (requestUserId && currentUserId && requestUserId !== currentUserId)) {
                return Promise.reject(error);
            }

            // Delete AbortSignal - TanStack Query could have invalidated it
            if (originalRequest.signal) {
                delete originalRequest.signal;
            }

            setAuthHeader(originalRequest, newAccessToken);
            return api(originalRequest);
        }

        return Promise.reject(error);
    }
);

export default api;
