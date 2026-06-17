import api from '@/api/api.ts';
import { useAuthStore } from '@/store/authStore';
import type { LoginValues } from '@/lib/validations/auth/login-schema';
import type {AuthResponseDTO} from "@/types";
import type {RegisterRequest} from "@/types/api/auth/RegisterRequest.ts";
import {queryClient} from "@/lib/query-client.ts";

const handleAuthSuccess = (authData: AuthResponseDTO) => {
    const { userId, email, name, accessToken, refreshToken } = authData;

    const user = { id: userId, email, name, workspaceIds: [] };

    useAuthStore.getState().setAuth(user, accessToken, refreshToken);

    return authData;
};

interface VerifyInviteResponse {
    email: string;
    workspaceName: string;
}

export const authService = {
    login: async (data: LoginValues) => {
        const response = await api.post('/auth/login', {
            email: data.email,
            password: data.password,
            rememberMe: data.remember
        });

        return handleAuthSuccess(response.data.data);
    },

    register: async (data: RegisterRequest) => {
        const response = await api.post('/auth/register', data);

        return handleAuthSuccess(response.data.data);
    },

    loginWithGoogle: async (googleToken: string, inviteToken?: string | null) => {
        const response = await api.post('/auth/google', {
            idToken: googleToken,
            token: inviteToken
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

        queryClient.clear();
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
    },

    verifyInvite: async (token: string): Promise<VerifyInviteResponse> => {
        const response = await api.get(`/auth/verify-invite?token=${token}`);
        return response.data.data;
    },
};