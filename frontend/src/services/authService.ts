import api from '@/api/api.ts';
import { useAuthStore } from '@/store/authStore';
import type { LoginValues } from '@/lib/validations/auth/login-schema';
import type {RegisterValues} from "@/lib/validations/auth/register-schema.ts";
import type {AuthResponseDTO} from "@/types";

const handleAuthSuccess = (authData: AuthResponseDTO) => {
    const { userId, email, name, accessToken, refreshToken } = authData;

    const user = { id: userId, email, name, workspaceIds: [] };

    useAuthStore.getState().setAuth(user, accessToken, refreshToken);

    return authData;
};

export const authService = {
    login: async (data: LoginValues) => {
        const response = await api.post('/auth/login', {
            email: data.email,
            password: data.password,
            rememberMe: data.remember
        });

        return handleAuthSuccess(response.data.data);
    },

    register: async (data: RegisterValues) => {
        const response = await api.post('/auth/register', {
            email: data.email,
            name: data.name,
            password: data.password
        });

        return handleAuthSuccess(response.data.data);
    },

    loginWithGoogle: async (googleToken: string) => {
        const response = await api.post('/auth/google', {
            idToken: googleToken
        });

        return handleAuthSuccess(response.data.data);
    },

    logout: async () => {
        const { refreshToken } = useAuthStore.getState();

        if (refreshToken) {
            try {
                await api.post('/auth/logout', { refreshToken });
            } catch (error) {
                console.error("Failed to logout on backend", error);
            }
        }

        useAuthStore.getState().logout();
    },

    forgotPassword: async (email: string) => {
        await api.post("/auth/forgot-password", {email});
    },

    validateResetToken: async (token: string) => {
        await api.get(`/auth/reset-password?token=${token}`);
    },

    resetPassword: async (token: string, newPassword: string) => {
        await api.post("/auth/reset-password", {
            token: token,
            newPassword: newPassword
        })
    }
};