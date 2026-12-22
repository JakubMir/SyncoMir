import { useEffect } from "react";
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

export function AccountPasswordCard() {
    const navigate = useNavigate();
    const changePasswordMutation = useChangePassword();

    const {
        register,
        control,
        handleSubmit,
        trigger,
        setError,
        clearErrors,
        formState: { errors, isSubmitting },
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
        if (newPasswordValue) {
            void trigger("confirmPassword");
        }
    }, [newPasswordValue, trigger]);

    const onSubmit = async (values: ChangePasswordValues) => {
        clearErrors("root");
        try {
            await changePasswordMutation.mutateAsync({
                oldPassword: values.oldPassword,
                newPassword: values.newPassword,
            });
            toast.success("Password updated. Please sign in with your new password.");
            navigate(ROUTES.LOGIN, { replace: true });
        } catch (error) {
            setError("root", {
                type: "server",
                message: getAuthErrorMessage(error, "Failed to update password.", {
                    401: "Current password is incorrect.",
                }),
            });
        }
    };

    const isPending = isSubmitting || changePasswordMutation.isPending;

    return (
        <Card className="border-border/60 shadow-sm">
            <CardHeader>
                <CardTitle>Change Password</CardTitle>
                <CardDescription>
                    Updating your password signs you out of all active devices for security.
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
                                label="Current Password"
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
                                label="New Password"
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
                                label="Confirm New Password"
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

                    <div className="flex justify-end pt-2">
                        <Button
                            type="submit"
                            disabled={isPending}
                            className="primary-btn-text cursor-pointer"
                        >
                            {isPending && <Loader2 className="w-4 h-4 animate-spin mr-2" aria-hidden="true" />}
                            Update Password
                        </Button>
                    </div>
                </form>
            </CardContent>
        </Card>
    );
}
