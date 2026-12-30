import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircleIcon, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { FieldGroup, FieldSet } from "@/components/ui/field";
import InputField from "@/components/auth/input-field";
import { updateProfileSchema, type UpdateProfileValues } from "@/lib/validations/user-schema";
import { useUpdateProfile } from "@/hooks/use-user";
import { getAuthErrorMessage } from "@/lib/auth-errors";
import type { User } from "@/types";
import { useTranslation } from "react-i18next";

export function AccountProfileCard({ user }: { user: User }) {
    const { t } = useTranslation();
    const updateProfileMutation = useUpdateProfile();

    const {
        register,
        handleSubmit,
        setError,
        clearErrors,
        formState: { errors, isSubmitting, isDirty },
    } = useForm<UpdateProfileValues>({
        resolver: zodResolver(updateProfileSchema),
        values: {
            name: user.name,
            email: user.email,
        },
        resetOptions: { keepDirtyValues: true },
        mode: "onChange",
    });

    const onSubmit = async (values: UpdateProfileValues) => {
        clearErrors("root");
        try {
            await updateProfileMutation.mutateAsync(values);
            toast.success(t("account.profileUpdated"));
        } catch (error) {
            setError("root", {
                type: "server",
                message: getAuthErrorMessage(error, t("account.profileUpdateFailed"), {
                    409: t("account.emailInUse"),
                }),
            });
        }
    };

    const isPending = isSubmitting || updateProfileMutation.isPending;

    return (
        <Card className="border-border/60 shadow-sm">
            <CardHeader>
                <CardTitle>{t("account.profileTitle")}</CardTitle>
                <CardDescription>{t("account.profileDesc")}</CardDescription>
            </CardHeader>
            <CardContent>
                <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
                    {errors.root && (
                        <Alert variant="destructive">
                            <AlertCircleIcon aria-hidden="true" />
                            <AlertTitle>{errors.root.message}</AlertTitle>
                        </Alert>
                    )}

                    <FieldSet>
                        <FieldGroup>
                            <InputField
                                id="account-name"
                                label={t("auth.fullNameLabel")}
                                type="text"
                                autoComplete="name"
                                placeholder={t("account.namePlaceholder")}
                                registration={register("name")}
                                error={errors.name}
                                minLength={2}
                                maxLength={50}
                                disabled={isPending}
                            />
                            <InputField
                                id="account-email"
                                label={t("auth.emailLabel")}
                                type="email"
                                autoComplete="email"
                                spellCheck={false}
                                placeholder={t("auth.emailPlaceholder")}
                                registration={register("email")}
                                error={errors.email}
                                disabled={isPending}
                            />
                        </FieldGroup>
                    </FieldSet>

                    <div className="flex justify-end pt-2">
                        <Button
                            type="submit"
                            disabled={!isDirty || isPending}
                            className="primary-btn-text cursor-pointer"
                        >
                            {isPending && <Loader2 className="w-4 h-4 animate-spin mr-2" aria-hidden="true" />}
                            {t("common.saveChanges")}
                        </Button>
                    </div>
                </form>
            </CardContent>
        </Card>
    );
}
