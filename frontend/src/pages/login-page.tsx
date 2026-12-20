import {Button} from "@/components/ui/button.tsx";
import {Field, FieldGroup, FieldLabel, FieldSet} from "@/components/ui/field.tsx";
import {Checkbox} from "@/components/ui/checkbox.tsx";
import {Link, useLocation, useNavigate} from "react-router-dom";
import {useForm} from "react-hook-form";
import {loginSchema, type LoginValues} from "@/lib/validations/auth/login-schema.ts";
import {zodResolver} from "@hookform/resolvers/zod";
import {authService} from "@/services/authService.ts";
import api from "axios";
import {Alert, AlertTitle} from "@/components/ui/alert.tsx";
import {AlertCircleIcon} from "lucide-react";
import {ROUTES} from "@/config/routes.ts";
import {GoogleAuthButton} from "@/components/auth/google-auth-button.tsx";
import AuthCard from "@/components/auth/auth-card.tsx";
import InputField from "@/components/auth/input-field.tsx";

function LoginPage() {
    const navigate = useNavigate();
    const location = useLocation();
    const redirectTo = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname || ROUTES.DASHBOARD;

    const {
        register, handleSubmit, setValue, watch, setError, formState: {errors, isSubmitting}
    } = useForm<LoginValues>({
        resolver: zodResolver(loginSchema), defaultValues: {
            email: "", password: "", remember: false
        }, mode: "onChange"
    });

    const rememberValue = watch("remember");

    const onSubmit = async (data: LoginValues) => {
        try {
            await authService.login(data);
            navigate(redirectTo, {replace: true});
        } catch (error) {
            console.error(error);
            if (api.isAxiosError(error) && error.response?.status === 401) {
                setError("root", {type: "server", message: "Invalid email or password."});
            } else {
                setError("root", {type: "server", message: "Something went wrong. Try again."});
            }
        }
    };

    return (<AuthCard
        title="Sign In"
        footer={<p>Don't have an account ? <Link to={ROUTES.REGISTER}
                                                 className="text-foreground underline font-semibold">Sign up</Link></p>}
    >
        <form onSubmit={handleSubmit(onSubmit)}>
            {errors.root && (
                <Alert variant="destructive"><AlertCircleIcon/><AlertTitle>{errors.root.message}</AlertTitle></Alert>)}
            <FieldSet>
                <FieldGroup>
                    <InputField label="Email" id="email" type="email" autoComplete="email" spellCheck={false} placeholder="m@example.com"
                                registration={register("email")} error={errors.email} disabled={isSubmitting}/>
                    <InputField label="Password" id="password" type="password" autoComplete="current-password" placeholder="••••••••"
                                registration={register("password")} error={errors.password} disabled={isSubmitting} maxLength={72}/>
                    <div className="flex items-center justify-between">
                        <Field orientation="horizontal">
                            <Checkbox
                                id="remember"
                                checked={rememberValue}
                                disabled={isSubmitting}
                                onCheckedChange={(checked) => setValue("remember", checked === true)}
                            />
                            <FieldLabel htmlFor="remember">Remember me</FieldLabel>
                        </Field>
                        <Button variant="link" asChild className="text-muted-foreground hover:text-foreground">
                            <Link to={ROUTES.FORGOT_PASSWORD}>Forgot password ?</Link>
                        </Button>
                    </div>
                    <Button type="submit" disabled={isSubmitting}
                            className="primary-btn-text cursor-pointer">{isSubmitting ? "Signing in…" : "Sign In"}</Button>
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
                onError={(msg) => setError("root", {type: "server", message: msg})}
            />
        </div>
    </AuthCard>);
}

export default LoginPage