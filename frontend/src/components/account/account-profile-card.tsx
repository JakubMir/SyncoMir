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

export function AccountProfileCard({ user }: { user: User }) {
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
        mode: "onChange",
    });

    const onSubmit = async (values: UpdateProfileValues) => {
        clearErrors("root");
        try {
            await updateProfileMutation.mutateAsync(values);
            toast.success("Profile updated");
        } catch (error) {
            setError("root", {
                type: "server",
                message: getAuthErrorMessage(error, "Failed to update profile.", {
                    409: "This email address is already in use.",
                }),
            });
        }
    };

    const isPending = isSubmitting || updateProfileMutation.isPending;

    return (
        <Card className="border-border/60 shadow-sm">
            <CardHeader>
                <CardTitle>Profile</CardTitle>
                <CardDescription>Update your display name and account email address.</CardDescription>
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
                                id="account-name"
                                label="Full Name"
                                type="text"
                                autoComplete="name"
                                placeholder="Your name"
                                registration={register("name")}
                                error={errors.name}
                                minLength={2}
                                maxLength={50}
                                disabled={isPending}
                            />
                            <InputField
                                id="account-email"
                                label="Email"
                                type="email"
                                autoComplete="email"
                                spellCheck={false}
                                placeholder="m@example.com"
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
                            Save Changes
                        </Button>
                    </div>
                </form>
            </CardContent>
        </Card>
    );
}
