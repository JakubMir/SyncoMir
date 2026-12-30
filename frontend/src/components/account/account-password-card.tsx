import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircleIcon, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { FieldGroup, FieldSet } from "@/components/ui/field";
import InputField from "@/components/auth/input-field";
import { changePasswordSchema, type ChangePasswordValues } from "@/lib/validations/user-schema";
import { useChangePassword } from "@/hooks/use-user";
import { getAuthErrorMessage } from "@/lib/auth-errors";
import { ROUTES } from "@/config/routes";
import { authService } from "@/services/authService";
import { useAuthStore } from "@/store/authStore";
import { useTranslation } from "react-i18next";

export function AccountPasswordCard() {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const changePasswordMutation = useChangePassword();

    const [isLoggingOut, setIsLoggingOut] = useState(false);

    const {
        register,
        control,
        handleSubmit,
        trigger,
        setError,
        clearErrors,
        formState: { errors, isSubmitting, dirtyFields },
    } = useForm<ChangePasswordValues>({
        resolver: zodResolver(changePasswordSchema),
        defaultValues: {
            oldPassword: "",
            newPassword: "",
            confirmPassword: "",
        },
        mode: "onChange",
    });

    const newPasswordValue = useWatch({ control, name: "newPassword" });

    useEffect(() => {
        if (newPasswordValue && dirtyFields.confirmPassword) {
            void trigger("confirmPassword");
        }
    }, [newPasswordValue, dirtyFields.confirmPassword, trigger]);

    const onSubmit = async (values: ChangePasswordValues) => {
        if (isLoggingOut) return;
        clearErrors("root");
        try {
            await changePasswordMutation.mutateAsync({
                oldPassword: values.oldPassword,
                newPassword: values.newPassword,
            });
            toast.success(t("account.passwordUpdatedToast"));
            useAuthStore.getState().logout();
            navigate(ROUTES.LOGIN, { replace: true });
        } catch (error) {
            setError("root", {
                type: "server",
                message: getAuthErrorMessage(error, t("account.passwordUpdateFailed"), {
                    401: t("account.currentPasswordIncorrect"),
                }),
            });
        }
    };

    // Google-only users have no known password; sign out cleanly before opening the public reset page
    const handleResetFlow = async () => {
        if (isLoggingOut || isSubmitting || changePasswordMutation.isPending) return;
        setIsLoggingOut(true);
        try {
            await authService.logout();
            navigate(ROUTES.FORGOT_PASSWORD, { replace: true });
        } finally {
            setIsLoggingOut(false);
        }
    };

    const isPending = isSubmitting || changePasswordMutation.isPending || isLoggingOut;

    return (
        <Card className="border-border/60 shadow-sm">
            <CardHeader>
                <CardTitle>{t("account.passwordTitle")}</CardTitle>
                <CardDescription>
                    {t("account.passwordDesc")}
                </CardDescription>
            </CardHeader>
            <CardContent>
                <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                    {errors.root && (
                        <Alert variant="destructive">
                            <AlertCircleIcon aria-hidden="true" />
                            <AlertTitle>{errors.root.message}</AlertTitle>
                        </Alert>
                    )}

                    <FieldSet>
                        <FieldGroup>
                            <InputField
                                id="current-password"
                                label={t("account.currentPasswordLabel")}
                                type="password"
                                autoComplete="current-password"
                                placeholder="••••••••"
                                registration={register("oldPassword")}
                                error={errors.oldPassword}
                                maxLength={72}
                                disabled={isPending}
                            />
                            <InputField
                                id="new-password"
                                label={t("account.newPasswordLabel")}
                                type="password"
                                autoComplete="new-password"
                                placeholder="••••••••"
                                registration={register("newPassword")}
                                error={errors.newPassword}
                                maxLength={72}
                                disabled={isPending}
                            />
                            <InputField
                                id="confirm-new-password"
                                label={t("account.confirmNewPasswordLabel")}
                                type="password"
                                autoComplete="new-password"
                                placeholder="••••••••"
                                registration={register("confirmPassword")}
                                error={errors.confirmPassword}
                                maxLength={72}
                                disabled={isPending}
                            />
                        </FieldGroup>
                    </FieldSet>

                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-2">
                        <p className="text-xs text-muted-foreground">
                            {t("account.googlePasswordHint")}{" "}
                            <button
                                type="button"
                                onClick={handleResetFlow}
                                disabled={isPending}
                                className="text-foreground underline font-medium hover:text-primary transition-colors cursor-pointer"
                            >
                                {t("account.setPasswordViaReset")}
                            </button>
                        </p>
                        <Button
                            type="submit"
                            disabled={isPending}
                            className="primary-btn-text cursor-pointer shrink-0"
                        >
                            {isPending && <Loader2 className="w-4 h-4 animate-spin mr-2" aria-hidden="true" />}
                            {t("auth.updatePassword")}
                        </Button>
                    </div>
                </form>
            </CardContent>
        </Card>
    );
}
