import {Button} from "@/components/ui/button.tsx";
import {Card, CardContent, CardFooter, CardHeader, CardTitle} from "@/components/ui/card.tsx";
import {Input} from "@/components/ui/input.tsx";
import {Field, FieldDescription, FieldGroup, FieldLabel, FieldSet} from "@/components/ui/field.tsx";
import {Checkbox} from "@/components/ui/checkbox.tsx";
import {Link, useNavigate} from "react-router-dom";
import {useForm} from "react-hook-form";
import {loginSchema, type LoginValues} from "@/lib/validations/auth/login-schema.ts";
import {zodResolver} from "@hookform/resolvers/zod";
import {authService} from "@/services/authService.ts";
import axios from "axios";
import {Alert, AlertTitle} from "@/components/ui/alert.tsx";
import {AlertCircleIcon} from "lucide-react";
import {ROUTES} from "@/config/routes.ts";
import {GoogleAuthButton} from "@/components/auth/google-auth-button.tsx";

function LoginPage(){
    const navigate = useNavigate();

    const {
        register,
        handleSubmit,
        setValue,
        watch,
        setError,
        formState: { errors, isSubmitting }
    } = useForm<LoginValues>({
        resolver: zodResolver(loginSchema),
        defaultValues: {
            email: "",
            password: "",
            remember: false
        },
        mode: "onChange"
    });

    const rememberValue = watch("remember");

    const onSubmit = async (data: LoginValues) => {
        try {
            await authService.login(data);
            navigate(ROUTES.DASHBOARD);
        } catch (error) {
            console.error(error);
            if (axios.isAxiosError(error) && error.response?.status === 401) {
                setError("root", { type: "server", message: "Invalid email or password." });
            } else {
                setError("root", { type: "server", message: "Something went wrong. Try again." });
            }
        }
    };

    return <section className="flex flex-col flex-1 items-center justify-center px-4 text-center">
        <Card className="w-full max-w-md">
            <CardHeader>
                <CardTitle className="font-semibold text-4xl tracking-tight">
                    Sign in
                </CardTitle>
            </CardHeader>
            <CardContent>
                <form onSubmit={handleSubmit(onSubmit)}>
                    <FieldSet>
                        <FieldGroup>
                            {errors.root && (
                                <Alert variant="destructive" className="flex text-center">
                                    <AlertCircleIcon />
                                    <AlertTitle>
                                        {errors.root.message}
                                    </AlertTitle>
                                </Alert>
                            )}
                            <Field>
                                <FieldLabel htmlFor="email">Email</FieldLabel>
                                <Input
                                    {...register("email")}
                                    id="email"
                                    type="email"
                                    placeholder="m@example.com"
                                    aria-invalid={!!errors.email}
                                    aria-describedby={errors.email ? "email-error" : undefined}
                                    disabled={isSubmitting}
                                />
                                {errors.email && (
                                    <FieldDescription id="email-error" role="alert" className="text-destructive" aria-invalid={true}>
                                        {errors.email.message}
                                    </FieldDescription>
                                )}
                            </Field>
                            <Field>
                                <FieldLabel htmlFor="password">Password</FieldLabel>
                                <Input
                                    {...register("password")}
                                    id="password"
                                    type="password"
                                    maxLength={20}
                                    placeholder="••••••••"
                                    aria-invalid={!!errors.password}
                                    aria-describedby={errors.password ? "password-error" : undefined}
                                    disabled={isSubmitting}
                                />
                                {errors.password && (
                                    <FieldDescription id="password-error" role="alert" className="text-destructive" aria-invalid={true}>
                                        {errors.password.message}
                                    </FieldDescription>
                                )}
                            </Field>
                            <div className="flex items-center justify-between">
                                <Field orientation="horizontal" id="test">
                                    {/* TODO implement remember me feature */}
                                    <Checkbox
                                        id="remember"
                                        checked={rememberValue}
                                        disabled={isSubmitting}
                                        onCheckedChange={(checked) => setValue("remember", checked === true)}
                                    />
                                    <FieldLabel htmlFor="remember">Remember me</FieldLabel>
                                </Field>
                                {/* TODO recover password page */}
                                <Button variant="link" asChild className="text-muted-foreground hover:text-foreground">
                                    <Link to="#">Forgot password ?</Link>
                                </Button>
                            </div>
                            <Field>
                                <Button type="submit" disabled={isSubmitting} className="primary-btn-text cursor-pointer">{isSubmitting ? "Signing in..." : "Sign In"}</Button>
                            </Field>
                        </FieldGroup>
                    </FieldSet>
                </form>
                <div className="mt-6 flex flex-col gap-4">
                    <div className="relative">
                        <div className="absolute inset-0 flex items-center">
                            <span className="w-full border-t" />
                        </div>
                        <div className="relative flex justify-center text-xs font-medium">
                            <span className="bg-card px-2 text-muted-foreground">
                                Or continue with
                            </span>
                        </div>
                    </div>

                    <GoogleAuthButton
                        onError={(msg) => setError("root", { type: "server", message: msg })}
                    />
                </div>
            </CardContent>
            <CardFooter className="flex items-center justify-center">
                <p>Don't have an account ? <Link to={ROUTES.REGISTER} className="text-foreground underline font-semibold">Sign up</Link></p>
            </CardFooter>
        </Card>
    </section>
}

export default LoginPage