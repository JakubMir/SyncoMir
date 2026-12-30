import {Button} from "@/components/ui/button.tsx";
import {FieldGroup, FieldSet} from "@/components/ui/field.tsx";
import {Link, useNavigate, useSearchParams} from "react-router-dom";
import {useForm} from "react-hook-form";
import {zodResolver} from "@hookform/resolvers/zod";
import {authService} from "@/services/authService.ts";
import {getAuthErrorMessage} from "@/lib/auth-errors.ts";
import {registerSchema, type RegisterValues} from "@/lib/validations/auth/register-schema.ts";
import {ROUTES} from "@/config/routes.ts";
import {Alert, AlertTitle} from "@/components/ui/alert";
import {AlertCircleIcon} from "lucide-react";
import {useEffect, useState} from "react";
import {GoogleAuthButton} from "@/components/auth/google-auth-button.tsx";
import AuthCard from "@/components/auth/auth-card.tsx";
import InputField from "@/components/auth/input-field";
import type {RegisterRequest} from "@/types/api/auth/RegisterRequest.ts";
import {useTranslation} from "react-i18next";

function RegisterPage() {
    const {t} = useTranslation();
    const [searchParams] = useSearchParams();
    const inviteToken = searchParams.get("token");
    const navigate = useNavigate();

    const [isVerifying, setIsVerifying] = useState(!!inviteToken);
    const [inviteInvalid, setInviteInvalid] = useState(false);
    const [workspaceName, setWorkspaceName] = useState<string | null>(null);
    const [isGoogleLoading, setIsGoogleLoading] = useState(false);

    const {
        register, handleSubmit, setError, watch, trigger, setValue, formState: {errors, isSubmitting, dirtyFields}
    } = useForm<RegisterValues>({
        resolver: zodResolver(registerSchema),
        defaultValues: {email: "", name: "", password: "", confirmPassword: ""},
        mode: "onChange"
    });

    const isBusy = isSubmitting || isGoogleLoading;

    useEffect(() => {
        let cancelled = false;
        const validateToken = async () => {
            if (!inviteToken) {
                setIsVerifying(false);
                setInviteInvalid(false);
                setWorkspaceName(null);
                return;
            }

            setIsVerifying(true);
            setInviteInvalid(false);
            setWorkspaceName(null);

            try {
                const data = await authService.verifyInvite(inviteToken);
                if (cancelled) return;
                setWorkspaceName(data.workspaceName);

                setValue("email", data.email, { shouldValidate: true });
            } catch {
                if (cancelled) return;
                setInviteInvalid(true);
            } finally {
                if (!cancelled) {
                    setIsVerifying(false);
                }
            }
        };

        void validateToken();
        return () => {
            cancelled = true;
        };
    }, [inviteToken, setValue]);

    const passwordValue = watch("password");

    useEffect(() => {
        if (passwordValue && dirtyFields.confirmPassword) {
            void trigger("confirmPassword");
        }
    }, [passwordValue, dirtyFields.confirmPassword, trigger]);

    const onSubmit = async (data: RegisterValues) => {
        if (isGoogleLoading) return;
        try {
            const payload: RegisterRequest = {
                ...data,
                token: inviteToken
            }
            await authService.register(payload);
            navigate(ROUTES.DASHBOARD, {replace: true});
        } catch (error) {
            setError("root", {
                type: "server",
                message: getAuthErrorMessage(error, t("errors.genericRetry"), {
                    409: t("auth.emailAlreadyRegistered"),
                }),
            });
        }
    };

    function handleInvalidInvitation(){
        setInviteInvalid(false);
        setIsVerifying(false);
        navigate(ROUTES.REGISTER, { replace: true });
    }

    if (isVerifying) {
        return (
            <AuthCard title={t("auth.verifyingInvitation")}>
                <div className="flex justify-center p-4">
                    <span className="text-muted-foreground">{t("common.pleaseWait")}</span>
                </div>
            </AuthCard>
        );
    }

    if (inviteInvalid) {
        return (
            <AuthCard title={t("auth.invalidInvitationTitle")}>
                <Alert variant="destructive">
                    <AlertCircleIcon/>
                    <AlertTitle>{t("auth.invalidInvitationMessage")}</AlertTitle>
                </Alert>
                <div className="mt-4 text-center">
                    <Button onClick={handleInvalidInvitation} variant="outline">
                        {t("auth.continueRegularRegistration")}
                    </Button>
                </div>
            </AuthCard>
        );
    }

    return (<AuthCard title={t("auth.createAccountTitle")} description={inviteToken ? t("auth.acceptingInvite", {workspaceName}) : null}
                      footer={<p>{t("auth.haveAccountPrompt")}{" "}<Link to={ROUTES.LOGIN} className="text-foreground underline font-semibold">{t("auth.signInLink")}</Link></p>}
    >
        <form onSubmit={handleSubmit(onSubmit)} noValidate>
            {errors.root && (<Alert variant="destructive">
                <AlertCircleIcon/>
                <AlertTitle>
                    {errors.root.message}
                </AlertTitle>
            </Alert>)}
            <FieldSet>
                <FieldGroup>
                    <InputField label={t("auth.fullNameLabel")} id="name" type="text" autoComplete="name" placeholder={t("auth.fullNamePlaceholder")}
                                registration={register("name")} error={errors.name} disabled={isBusy}/>
                    <InputField label={t("auth.emailLabel")} id="email" type="email" autoComplete="email" spellCheck={false} placeholder={t("auth.emailPlaceholder")}
                                registration={register("email")} error={errors.email} disabled={isBusy || !!inviteToken}/>
                    <InputField label={t("auth.passwordLabel")} id="password" type="password" autoComplete="new-password" placeholder="••••••••"
                                registration={register("password")} error={errors.password} disabled={isBusy} maxLength={72}/>
                    <InputField label={t("auth.confirmPasswordLabel")} id="confirmPassword" type="password" autoComplete="new-password" placeholder="••••••••"
                                registration={register("confirmPassword")} error={errors.confirmPassword} disabled={isBusy} maxLength={72}/>
                    <Button type="submit" disabled={isBusy} className="primary-btn-text w-full mt-2 cursor-pointer">
                        {isSubmitting ? t("auth.creatingAccount") : t("auth.signUpButton")}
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
                                {t("auth.orContinueWith")}
                            </span>
                </div>
            </div>

            <GoogleAuthButton
                inviteToken={inviteToken}
                disabled={isSubmitting}
                onLoadingChange={setIsGoogleLoading}
                onError={(msg) => setError("root", {type: "server", message: msg})}
            />
        </div>
    </AuthCard>);
}

export default RegisterPage;