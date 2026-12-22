import {type ClassValue, clsx} from "clsx"
import {twMerge} from "tailwind-merge"
import React from "react";
import {toast} from "sonner";
import i18n from "@/i18n";

export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs))
}

export function hexWithOpacity(hex: string, opacity: number): string {
    const cleanHex = hex.replace('#', '');

    // Specify lower alpha via simple math - 255 * 0.X to HEX - note for me bcs I'm stupid lol
    const alphaHex = Math.round(opacity * 255)
        .toString(16)
        .padStart(2, '0');

    return `#${cleanHex}${alphaHex}`;
}

export const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2)
};

export function preventSubmitOnEnterKey(e: React.KeyboardEvent<HTMLFormElement>) {
    if (e.key === 'Enter') {
        e.preventDefault();
    }
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isValidUuid(id?: string | null): boolean {
    if (!id) return false;
    return UUID_REGEX.test(id);
}

export const withUndo = <T>(
    mutationFn: (args: T) => Promise<void>,
    toastMessage: string | (() => string) = () => i18n.t("shopping.deletedToast")
): ((args: T) => Promise<void>) => {
    return async (args: T) => {
        // Resolve message lazily at mutation time so runtime language switches are respected
        const resolvedMessage = typeof toastMessage === "function" ? toastMessage() : toastMessage;
        return new Promise<void>((resolve, reject) => {
            let timeLeft = 4;
            let intervalId: ReturnType<typeof setInterval> | undefined = undefined;
            let isExecutedOrCancelled = false;

            const executeMutation = async () => {
                if (isExecutedOrCancelled) return;
                isExecutedOrCancelled = true;
                window.clearTimeout(timeoutId);
                window.clearInterval(intervalId);

                try {
                    const result = await mutationFn(args);
                    resolve(result);
                } catch (err) {
                    reject(err);
                }
            };

            const timeoutId = setTimeout(() => {
                void executeMutation();
            }, 4000);

            const toastId = toast(resolvedMessage, {
                description: i18n.t("common.deletingIn", { seconds: timeLeft }),
                duration: 4000,
                action: {
                    label: i18n.t("common.undo"),
                    onClick: () => {
                        if (isExecutedOrCancelled) return;
                        isExecutedOrCancelled = true;
                        window.clearTimeout(timeoutId);
                        window.clearInterval(intervalId);
                        toast.dismiss(toastId);
                        reject(new Error("UNDO_ACTION"));
                    }
                },
                onDismiss: () => {
                    void executeMutation();
                },
                onAutoClose: () => {
                    window.clearInterval(intervalId);
                    void executeMutation();
                },
            });

            intervalId = setInterval(() => {
                timeLeft -= 1;
                if (timeLeft > 0 && !isExecutedOrCancelled) {
                    toast(resolvedMessage, {
                        id: toastId, description: i18n.t("common.deletingIn", { seconds: timeLeft }),
                    });
                } else {
                    clearInterval(intervalId);
                }
            }, 1000);
        });
    };
};