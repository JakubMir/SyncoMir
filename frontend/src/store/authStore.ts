import { create } from 'zustand';
import type { User } from '@/types';

// Clean up any legacy persisted tokens from earlier versions (refresh token now lives in an HttpOnly cookie)
try {
    if (typeof window !== 'undefined') {
        window.localStorage.removeItem('homesync-auth');
    }
} catch {
    // Ignore storage errors in restricted environments
}

interface AuthState {
    user: User | null;
    accessToken: string | null;
    isAuthenticated: boolean;
    isAuthInitialized: boolean;
    setAuth: (user: User, accessToken: string) => void;
    updateUser: (user: User) => void;
    logout: () => void;
}

// Keep access token strictly in memory (never persisted to localStorage) to mitigate XSS token theft
export const useAuthStore = create<AuthState>()((set) => ({
    user: null,
    accessToken: null,
    isAuthenticated: false,
    isAuthInitialized: false,
    setAuth: (user, accessToken) =>
        set({ user, accessToken, isAuthenticated: true, isAuthInitialized: true }),
    updateUser: (user) => set({ user }),
    logout: () =>
        set({ user: null, accessToken: null, isAuthenticated: false, isAuthInitialized: true }),
}));
