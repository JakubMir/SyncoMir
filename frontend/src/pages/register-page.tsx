import {Button} from "@/components/ui/button.tsx";
import {FieldGroup, FieldSet} from "@/components/ui/field.tsx";
import {Link, useNavigate, useSearchParams} from "react-router-dom";
import {useForm} from "react-hook-form";
import {zodResolver} from "@hookform/resolvers/zod";
import {authService} from "@/services/authService.ts";
import api from "axios";
import {registerSchema, type RegisterValues} from "@/lib/validations/auth/register-schema.ts";
import {ROUTES} from "@/config/routes.ts";
import {Alert, AlertTitle} from "@/components/ui/alert";
import {AlertCircleIcon} from "lucide-react";
import {useEffect, useState} from "react";
import {GoogleAuthButton} from "@/components/auth/google-auth-button.tsx";
import AuthCard from "@/components/auth/auth-card.tsx";
import InputField from "@/components/auth/input-field";
import type {RegisterRequest} from "@/types/api/auth/RegisterRequest.ts";

function RegisterPage() {
    const [searchParams] = useSearchParams();
    const inviteToken = searchParams.get("token");
    const navigate = useNavigate();

    const [isVerifying, setIsVerifying] = useState(!!inviteToken);
    const [inviteError, setInviteError] = useState<string | null>(null);
    const [workspaceName, setWorkspaceName] = useState<string | null>(null);

    const {
        register, handleSubmit, setError, watch, trigger, setValue, formState: {errors, isSubmitting}
    } = useForm<RegisterValues>({
        resolver: zodResolver(registerSchema),
        defaultValues: {email: "", name: "", password: "", confirmPassword: ""},
        mode: "onChange"
    });

    useEffect(() => {
        const validateToken = async () => {
            if (!inviteToken) return;

            try {
                const data = await authService.verifyInvite(inviteToken);
                setWorkspaceName(data.workspaceName);

                setValue("email", data.email, { shouldValidate: true });
            } catch {
                setInviteError("This invitation link is invalid or has expired.");
            } finally {
                setIsVerifying(false);
            }
        };

        validateToken();
    }, [inviteToken, setValue]);

    const passwordValue = watch("password");

    useEffect(() => {
        if (passwordValue) {
            trigger("confirmPassword");
        }
    }, [passwordValue, trigger]);

    const onSubmit = async (data: RegisterValues) => {
        try {
            const payload: RegisterRequest = {
                ...data,
                token: inviteToken
            }
            await authService.register(payload);
            navigate(ROUTES.DASHBOARD, {replace: true});
        } catch (error) {
            if (api.isAxiosError(error) && error.response?.status === 409) {
                setError("root", {type: "server", message: "This email is already registered."});
            } else {
                setError("root", {type: "server", message: "Something went wrong. Try again."});
            }
        }
    };

    function handleInvalidInvitation(){
        setInviteError(null);
        setIsVerifying(false);
        navigate(ROUTES.REGISTER, { replace: true });
    }

    if (isVerifying) {
        return (
            <AuthCard title="Verifying Invitation…">
                <div className="flex justify-center p-4">
                    <span className="text-muted-foreground">Please wait…</span>
                </div>
            </AuthCard>
        );
    }

    if (inviteError) {
        return (
            <AuthCard title="Invalid Invitation">
                <Alert variant="destructive">
                    <AlertCircleIcon/>
                    <AlertTitle>{inviteError}</AlertTitle>
                </Alert>
                <div className="mt-4 text-center">
                    <Button onClick={handleInvalidInvitation} variant="outline">
                        Continue with regular registration
                    </Button>
                </div>
            </AuthCard>
        );
    }

    return (<AuthCard title="Create Account" description={inviteToken ? `You are accepting an invitation to join ${workspaceName}.` : null}
                      footer={<p>Already have an account ? <Link to={ROUTES.LOGIN} className="text-foreground underline font-semibold">Sign in</Link></p>}
    >
        <form onSubmit={handleSubmit(onSubmit)}>
            {errors.root && (<Alert variant="destructive">
                <AlertCircleIcon/>
                <AlertTitle>
                    {errors.root.message}
                </AlertTitle>
            </Alert>)}
            <FieldSet>
                <FieldGroup>
                    <InputField label="Full Name" id="name" type="text" autoComplete="name" placeholder="John Doe"
                                registration={register("name")} error={errors.name} disabled={isSubmitting}/>
                    <InputField label="Email" id="email" type="email" autoComplete="email" spellCheck={false} placeholder="m@example.com"
                                registration={register("email")} error={errors.email} disabled={isSubmitting || !!inviteToken}/>
                    <InputField label="Password" id="password" type="password" autoComplete="new-password" placeholder="••••••••"
                                registration={register("password")} error={errors.password} disabled={isSubmitting} maxLength={72}/>
                    <InputField label="Confirm Password" id="confirmPassword" type="password" autoComplete="new-password" placeholder="••••••••"
                                registration={register("confirmPassword")} error={errors.confirmPassword} disabled={isSubmitting} maxLength={72}/>
                    <Button type="submit" disabled={isSubmitting} className="primary-btn-text w-full mt-2 cursor-pointer">
                        {isSubmitting ? "Creating account…" : "Sign Up"}
                    </Button>
                </FieldGroup>
            </FieldSet>
        </form>
        <div className="mt-6 flex flex-col gap-4">
            <div className="relative">
                <div className="absolute inset-0 flex items-center">
                    <span className="w-full border-t"/>
                </div>
                <div className="relative flex justify-center text-xs font-medium">
                            <span className="bg-card px-2 text-muted-foreground">
                                Or continue with
                            </span>
                </div>
            </div>

            <GoogleAuthButton
                inviteToken={inviteToken}
                onError={(msg) => setError("root", {type: "server", message: msg})}
            />
        </div>
    </AuthCard>);
}

export default RegisterPage;