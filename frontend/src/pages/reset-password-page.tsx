import {Link, useSearchParams} from "react-router-dom";
import AuthCard from "@/components/auth/auth-card.tsx";
import {useEffect, useState} from "react";
import {useForm} from "react-hook-form";
import {zodResolver} from "@hookform/resolvers/zod";
import {passwordResetSchema, type PasswordResetValues} from "@/lib/validations/auth/password-reset-schema.ts";
import InputField from "@/components/auth/input-field.tsx";
import {authService} from "@/services/authService.ts";
import {getAuthErrorMessage} from "@/lib/auth-errors.ts";
import {AlertCircleIcon, CheckCircle2, Loader2} from "lucide-react";
import {Button} from "@/components/ui/button.tsx";
import {ROUTES} from "@/config/routes.ts";
import {FieldGroup, FieldSet} from "@/components/ui/field.tsx";
import {Alert, AlertTitle} from "@/components/ui/alert.tsx";

function ResetPasswordPage() {
    const [searchParams] = useSearchParams();
    const token = searchParams.get("token");

    const [isValidating, setIsValidating] = useState(true);
    const [isTokenValid, setIsTokenValid] = useState(false);
    const [isSuccess, setIsSuccess] = useState(false);

    const {
        register, handleSubmit, watch, trigger, setError, formState: {errors, isSubmitting}
    } = useForm<PasswordResetValues>({
        resolver: zodResolver(passwordResetSchema),
        defaultValues: {
            newPassword: "", confirmPassword: ""
        },
        mode: "onChange"
    })

    const passwordValue = watch("newPassword");

    useEffect(() => {
        if (passwordValue) {
            trigger("confirmPassword");
        }
    }, [passwordValue, trigger]);

    useEffect(() => {
        const checkToken = async () => {
            if (!token) {
                setIsValidating(false);
                setIsTokenValid(false);
                return;
            }

            try {
                await authService.validateResetToken(token);
                setIsTokenValid(true);
            } catch {
                setIsTokenValid(false);
            } finally {
                setIsValidating(false);
            }
        };

        checkToken();
    }, [token]);

    const onSubmit = async (data: PasswordResetValues) => {
        try {
            await authService.resetPassword(token!, data.newPassword)
            setIsSuccess(true);
        } catch (error) {
            setError("root", {
                type: "server",
                message: getAuthErrorMessage(error, "Token expired or invalid."),
            });
        }
    }

    if (isValidating) {
        return (
            <AuthCard title="Checking Link…">
                <div className="flex flex-col items-center justify-center py-8">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                    <p className="text-muted-foreground mt-4">Verifying your secure link…</p>
                </div>
            </AuthCard>
        );
    }

    if (!isTokenValid) {
        return (
            <AuthCard title="Invalid Link">
                <div className="py-6 space-y-4">
                    <Alert variant="destructive" className="flex text-left">
                        <AlertCircleIcon className="h-4 w-4" />
                        <AlertTitle>This password reset link is invalid or has expired.</AlertTitle>
                    </Alert>
                    <p className="text-muted-foreground text-sm">
                        For security reasons, links expire after 15 minutes or after they have been used.
                    </p>
                    <Button asChild className="primary-btn-text w-full mt-4">
                        <Link to={ROUTES.FORGOT_PASSWORD}>Request New Link</Link>
                    </Button>
                </div>
            </AuthCard>
        );
    }

    if (isSuccess) {
        return (
            <AuthCard title="New Password">
                <div className="py-6 space-y-4">
                    <CheckCircle2 className="w-16 h-16 text-green-500 mx-auto" />
                    <p className="text-muted-foreground">Password changed successfully.</p>
                    <Button asChild className="primary-btn-text w-full">
                        <Link to={ROUTES.LOGIN}>Sign In</Link>
                    </Button>
                </div>
            </AuthCard>
        );
    }

    return (<AuthCard
        title="New Password"
    >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 text-left">
            {errors.root && (<Alert variant="destructive">
                <AlertCircleIcon/>
                <AlertTitle>
                    {errors.root.message}
                </AlertTitle>
            </Alert>)}
            <FieldSet>
                <FieldGroup>
                    <InputField label="New Password" id="password" type="password" autoComplete="new-password" maxLength={72} placeholder="••••••••"
                                registration={register("newPassword")}
                                error={errors.newPassword} disabled={isSubmitting}/>
                    <InputField label="Confirm Password" id="confirm" type="password" autoComplete="new-password" maxLength={72} placeholder="••••••••"
                                registration={register("confirmPassword")}
                                error={errors.confirmPassword} disabled={isSubmitting}/>
                    <Button type="submit" className="primary-btn-text w-full cursor-pointer"
                            disabled={isSubmitting}>Update
                        Password</Button>
                </FieldGroup>
            </FieldSet>
        </form>
    </AuthCard>);
}

export default ResetPasswordPage;