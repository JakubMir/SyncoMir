import { useMutation, useQueryClient } from "@tanstack/react-query";
import { userService, type ChangePasswordRequest, type UpdateProfileRequest } from "@/services/userService";
import { useAuthStore } from "@/store/authStore";
import { WORKSPACES_QUERY_KEY } from "@/hooks/use-workspaces";
import { taskKeys } from "@/hooks/use-tasks";

export function useUpdateProfile() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: UpdateProfileRequest) => userService.updateProfile(data),
        onSuccess: (updatedUser) => {
            useAuthStore.getState().updateUser(updatedUser);
            // Refresh workspace members and task assignees so updated name/email is reflected everywhere
            queryClient.invalidateQueries({ queryKey: WORKSPACES_QUERY_KEY });
            queryClient.invalidateQueries({ queryKey: taskKeys.all });
        },
    });
}

export function useChangePassword() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: ChangePasswordRequest) => userService.changePassword(data),
        onSuccess: () => {
            // Backend revokes all sessions on password change; callers navigate before calling logout()
            queryClient.clear();
        },
    });
}

export function useDeleteAccount() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: () => userService.deleteAccount(),
        onSuccess: () => {
            queryClient.clear();
        },
    });
}
