import api from "@/api/api";
import type { ObjectResponse } from "@/types/api/ObjectResponse";
import type { User } from "@/types";

export interface UpdateProfileRequest {
    name: string;
    email: string;
}

export interface ChangePasswordRequest {
    oldPassword: string;
    newPassword: string;
}

export const userService = {
    updateProfile: async (data: UpdateProfileRequest): Promise<User> => {
        const res = await api.put<ObjectResponse<User>>("/users/me", data);
        return res.data.data;
    },

    changePassword: async (data: ChangePasswordRequest): Promise<void> => {
        await api.patch("/users/me/password", data);
    },

    deleteAccount: async (): Promise<void> => {
        await api.delete("/users/me");
    },
};
