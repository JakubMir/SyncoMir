import { useMutation, useQueryClient } from "@tanstack/react-query";
import { userService, type ChangePasswordRequest, type UpdateProfileRequest } from "@/services/userService";
import { useAuthStore } from "@/store/authStore";
import { WORKSPACES_QUERY_KEY } from "@/hooks/use-workspaces";

export function useUpdateProfile() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: UpdateProfileRequest) => userService.updateProfile(data),
        onSuccess: (updatedUser) => {
            useAuthStore.getState().updateUser(updatedUser);
            // Refresh workspace member lists so updated name/email is reflected everywhere
            queryClient.invalidateQueries({ queryKey: WORKSPACES_QUERY_KEY });
        },
    });
}

export function useChangePassword() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: ChangePasswordRequest) => userService.changePassword(data),
        onSuccess: () => {
            // Backend revokes all sessions on password change; clear local auth state cleanly
            queryClient.clear();
            useAuthStore.getState().logout();
        },
    });
}

export function useDeleteAccount() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: () => userService.deleteAccount(),
        onSuccess: () => {
            queryClient.clear();
            useAuthStore.getState().logout();
        },
    });
}
