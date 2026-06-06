import axios from 'axios';
import { useAuthStore } from '@/store/authStore';

const baseURL = import.meta.env.VITE_API_URL || 'http://localhost:8090';

const api = axios.create({
    baseURL,
    headers: {
        'Content-Type': 'application/json',
    },
});

let isRefreshing = false;
let failedQueue: Array<{
    resolve: (value?: string) => void;
    reject: (reason?: any) => void;
}> = [];

const processQueue = (error: any, token: string | null = null) => {
    failedQueue.forEach((prom) => {
        if (error) {
            prom.reject(error);
        } else {
            prom.resolve(token as string);
        }
    });
    failedQueue = [];
};

// TODO maybe refactor token logic and use httpCookie instead of Zustand persist ?
api.interceptors.request.use(
    (config) => {
        const token = useAuthStore.getState().accessToken;
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => Promise.reject(error)
);

api.interceptors.response.use(
    (response) => response,
    async (error) => {
        const originalRequest = error.config;

        if (originalRequest.url?.includes('/auth/login') || originalRequest.url?.includes('/auth/refresh')) {
            return Promise.reject(error);
        }

        // When 401 and we did not try silent retry
        if (error.response?.status === 401 && !originalRequest._retry) {

            // Add request to queue if token is refreshing
            if (isRefreshing) {
                return new Promise(function (resolve, reject) {
                    failedQueue.push({ resolve, reject });
                })
                    .then((token) => {
                        // Remove zombie signal from queue
                        if (originalRequest.signal) delete originalRequest.signal;

                        originalRequest.headers.Authorization = `Bearer ${token}`;
                        return api(originalRequest);
                    })
                    .catch((err) => {
                        return Promise.reject(err);
                    });
            }

            originalRequest._retry = true;

            const refreshToken = useAuthStore.getState().refreshToken;

            if (!refreshToken) {
                useAuthStore.getState().logout();
                return Promise.reject(error);
            }

            isRefreshing = true;

            try {
                const response = await axios.post(`${baseURL}/auth/refresh`, {
                    refreshToken: refreshToken
                });

                console.log("Auth refresh resp: ", response)

                const newAccessToken = response.data.data.accessToken;
                const newRefreshToken = response.data.data.refreshToken;

                const currentUser = useAuthStore.getState().user;
                if (currentUser) {
                    useAuthStore.getState().setAuth(currentUser, newAccessToken, newRefreshToken);
                }

                processQueue(null, newAccessToken);

                // Delete AbortSignal - TanStack could have invalidated it
                if (originalRequest.signal) {
                    delete originalRequest.signal;
                }

                // Set headers for new axios
                if (originalRequest.headers && typeof originalRequest.headers.set === 'function') {
                    originalRequest.headers.set('Authorization', `Bearer ${newAccessToken}`);
                } else {
                    originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
                }

                return await api(originalRequest);
            } catch (refreshError) {
                // Logout user if refresh fails
                processQueue(refreshError, null);
                useAuthStore.getState().logout();
                return Promise.reject(refreshError);
            } finally {
                isRefreshing = false;
            }
        }

        return Promise.reject(error);
    }
);

export default api;