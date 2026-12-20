import axios, { type InternalAxiosRequestConfig } from 'axios';
import { useAuthStore } from '@/store/authStore';
import { queryClient } from '@/lib/query-client';

export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8090';

const api = axios.create({
    baseURL: API_BASE_URL,
    headers: {
        'Content-Type': 'application/json',
    },
});

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
    _retry?: boolean;
}

let refreshPromise: Promise<string | null> | null = null;

const forceLogout = () => {
    queryClient.clear();
    useAuthStore.getState().logout();
};

const setAuthHeader = (config: InternalAxiosRequestConfig, token: string) => {
    if (config.headers && typeof config.headers.set === 'function') {
        config.headers.set('Authorization', `Bearer ${token}`);
    } else if (config.headers) {
        config.headers.Authorization = `Bearer ${token}`;
    }
};

// Single-flight refresh shared by both Axios 401 interceptor and SSE reconnects
export const refreshAccessToken = async (): Promise<string | null> => {
    if (refreshPromise) {
        return refreshPromise;
    }

    const refreshToken = useAuthStore.getState().refreshToken;
    if (!refreshToken) {
        forceLogout();
        return null;
    }

    refreshPromise = (async () => {
        try {
            const response = await axios.post(`${API_BASE_URL}/auth/refresh`, {
                refreshToken,
            });

            const newAccessToken: string = response.data.data.accessToken;
            const newRefreshToken: string = response.data.data.refreshToken;

            const currentUser = useAuthStore.getState().user;
            if (currentUser) {
                useAuthStore.getState().setAuth(currentUser, newAccessToken, newRefreshToken);
            }

            return newAccessToken;
        } catch {
            // Logout user and clear cached data if refresh fails
            forceLogout();
            return null;
        } finally {
            refreshPromise = null;
        }
    })();

    return refreshPromise;
};

// TODO maybe refactor token logic and use httpCookie instead of Zustand persist ?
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

        // Never trigger refresh retry on auth lifecycle endpoints (prevents logout race condition)
        if (url.includes('/auth/login') || url.includes('/auth/refresh') || url.includes('/auth/logout')) {
            return Promise.reject(error);
        }

        // When 401 and we did not try silent retry
        if (error.response?.status === 401 && !originalRequest._retry) {
            originalRequest._retry = true;

            const newAccessToken = await refreshAccessToken();
            if (!newAccessToken) {
                return Promise.reject(error);
            }

            // Delete AbortSignal - TanStack could have invalidated it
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