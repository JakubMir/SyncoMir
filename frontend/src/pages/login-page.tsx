import {useState} from "react";
import {Button} from "@/components/ui/button.tsx";
import {Field, FieldGroup, FieldLabel, FieldSet} from "@/components/ui/field.tsx";
import {Checkbox} from "@/components/ui/checkbox.tsx";
import {Link, useLocation, useNavigate} from "react-router-dom";
import {useForm, useWatch} from "react-hook-form";
import {loginSchema, type LoginValues} from "@/lib/validations/auth/login-schema.ts";
import {zodResolver} from "@hookform/resolvers/zod";
import {authService} from "@/services/authService.ts";
import {getAuthErrorMessage} from "@/lib/auth-errors.ts";
import {getSafeRedirectPath} from "@/lib/utils.ts";
import {Alert, AlertTitle} from "@/components/ui/alert.tsx";
import {AlertCircleIcon} from "lucide-react";
import {ROUTES} from "@/config/routes.ts";
import {GoogleAuthButton} from "@/components/auth/google-auth-button.tsx";
import AuthCard from "@/components/auth/auth-card.tsx";
import InputField from "@/components/auth/input-field.tsx";
import {useTranslation} from "react-i18next";

function LoginPage() {
    const {t} = useTranslation();
    const navigate = useNavigate();
    const location = useLocation();
    const redirectTo = getSafeRedirectPath(
        (location.state as { from?: { pathname?: string } } | null)?.from?.pathname,
        ROUTES.DASHBOARD
    );

    const [isGoogleLoading, setIsGoogleLoading] = useState(false);

    const {
        register, control, handleSubmit, setValue, setError, formState: {errors, isSubmitting}
    } = useForm<LoginValues>({
        resolver: zodResolver(loginSchema), defaultValues: {
            email: "", password: "", remember: false
        }, mode: "onChange"
    });

    const isBusy = isSubmitting || isGoogleLoading;
    const rememberValue = useWatch({control, name: "remember"});

    const onSubmit = async (data: LoginValues) => {
        if (isGoogleLoading) return;
        try {
            await authService.login(data);
            navigate(redirectTo, {replace: true});
        } catch (error) {
            console.error(error);
            setError("root", {
                type: "server",
                message: getAuthErrorMessage(error, t("errors.genericRetry"), {
                    401: t("auth.invalidCredentials"),
                }),
            });
        }
    };

    return (<AuthCard
        title={t("auth.signInTitle")}
        footer={<p>{t("auth.noAccountPrompt")}{" "}<Link to={ROUTES.REGISTER}
                                                 className="text-foreground underline font-semibold">{t("auth.signUpLink")}</Link></p>}
    >
        <form onSubmit={handleSubmit(onSubmit)} noValidate>
            {errors.root && (
                <Alert variant="destructive"><AlertCircleIcon/><AlertTitle>{errors.root.message}</AlertTitle></Alert>)}
            <FieldSet>
                <FieldGroup>
                    <InputField label={t("auth.emailLabel")} id="email" type="email" autoComplete="email" spellCheck={false} placeholder={t("auth.emailPlaceholder")}
                                registration={register("email")} error={errors.email} disabled={isBusy}/>
                    <InputField
                        label={t("auth.passwordLabel")}
                        labelAction={
                            <Link
                                to={ROUTES.FORGOT_PASSWORD}
                                tabIndex={isBusy ? -1 : undefined}
                                className={
                                    isBusy
                                        ? "pointer-events-none opacity-50 text-xs sm:text-sm text-muted-foreground"
                                        : "text-xs sm:text-sm text-muted-foreground hover:text-foreground hover:underline underline-offset-4 transition-colors"
                                }
                            >
                                {t("auth.forgotPasswordLink")}
                            </Link>
                        }
                        id="password"
                        type="password"
                        autoComplete="current-password"
                        placeholder="••••••••"
                        registration={register("password")}
                        error={errors.password}
                        disabled={isBusy}
                        maxLength={72}
                    />
                    <Field orientation="horizontal">
                        <Checkbox
                            id="remember"
                            checked={rememberValue}
                            disabled={isBusy}
                            onCheckedChange={(checked) => setValue("remember", checked === true)}
                        />
                        <FieldLabel htmlFor="remember" className="cursor-pointer select-none">
                            {t("auth.rememberMe")}
                        </FieldLabel>
                    </Field>
                    <Button type="submit" disabled={isBusy}
                            className="primary-btn-text cursor-pointer">{isSubmitting ? t("auth.signingIn") : t("auth.signInTitle")}</Button>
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
                disabled={isSubmitting}
                onLoadingChange={setIsGoogleLoading}
                onError={(msg) => setError("root", {type: "server", message: msg})}
            />
        </div>
    </AuthCard>);
}

export default LoginPage