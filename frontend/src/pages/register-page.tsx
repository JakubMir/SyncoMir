import { Button } from "@/components/ui/button.tsx";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Field, FieldDescription, FieldGroup, FieldLabel, FieldSet } from "@/components/ui/field.tsx";
import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { authService } from "@/services/authService.ts";
import axios from "axios";
import { registerSchema, type RegisterValues } from "@/lib/validations/auth/register-schema.ts";
import { ROUTES } from "@/config/routes.ts";
import { Alert, AlertTitle } from "@/components/ui/alert";
import {AlertCircleIcon} from "lucide-react";
import { useEffect } from "react";
import {GoogleAuthButton} from "@/components/auth/google-auth-button.tsx";

function RegisterPage() {
    const navigate = useNavigate();
    const {
        register,
        handleSubmit,
        setError,
        watch,
        trigger,
        formState: { errors, isSubmitting }
    } = useForm<RegisterValues>({
        resolver: zodResolver(registerSchema),
        defaultValues: { email: "", name: "", password: "", confirmPassword: "" },
        mode: "onChange"
    });

    const passwordValue = watch("password");

    useEffect(() => {
        if (passwordValue) {
            trigger("confirmPassword");
        }
    }, [passwordValue, trigger]);

    const onSubmit = async (data: RegisterValues) => {
        try {
            await authService.register(data).then(r=>console.log(`Registered: `, JSON.stringify(r)));
            navigate(ROUTES.HOME);
        } catch (error) {
            if (axios.isAxiosError(error) && error.response?.status === 409) {
                setError("root", { type: "server", message: "This email is already registered." });
            } else {
                setError("root", { type: "server", message: "Something went wrong. Try again." });
            }
        }
    };

    return (
        <section className="flex flex-col flex-1 items-center justify-center px-4 text-center">
            <Card className="w-full max-w-md">
                <CardHeader>
                    <CardTitle className="font-semibold text-4xl tracking-tight">Create Account</CardTitle>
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
                                    <FieldLabel htmlFor="name">Full Name</FieldLabel>
                                    <Input
                                        {...register("name")}
                                        id="name"
                                        type="text"
                                        placeholder="John Doe"
                                        aria-invalid={!!errors.name}
                                        disabled={isSubmitting}
                                    />
                                    {errors.name && <FieldDescription className="text-destructive" aria-invalid={true}>{errors.name.message}</FieldDescription>}
                                </Field>

                                <Field>
                                    <FieldLabel htmlFor="email">Email</FieldLabel>
                                    <Input
                                        {...register("email")}
                                        id="email"
                                        type="email"
                                        placeholder="m@example.com"
                                        aria-invalid={!!errors.email}
                                        disabled={isSubmitting}
                                    />
                                    {errors.email && <FieldDescription className="text-destructive" aria-invalid={true}>{errors.email.message}</FieldDescription>}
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
                                        disabled={isSubmitting}
                                    />
                                    {errors.password && <FieldDescription className="text-destructive">{errors.password.message}</FieldDescription>}
                                </Field>

                                <Field>
                                    <FieldLabel htmlFor="confirmPassword">Confirm Password</FieldLabel>
                                    <Input
                                        {...register("confirmPassword")}
                                        id="confirmPassword"
                                        type="password"
                                        maxLength={20}
                                        placeholder="••••••••"
                                        aria-invalid={!!errors.confirmPassword}
                                        disabled={isSubmitting}
                                    />
                                    {errors.confirmPassword && (
                                        <FieldDescription className="text-destructive text-left mt-1">
                                            {errors.confirmPassword.message}
                                        </FieldDescription>
                                    )}
                                </Field>

                                <Field>
                                    <Button type="submit" disabled={isSubmitting} className="primary-btn-text w-full mt-2">
                                        {isSubmitting ? "Creating account..." : "Sign Up"}
                                    </Button>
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
                    <p>Already have an account? <Link to={ROUTES.LOGIN} className="text-foreground underline font-semibold">Sign in</Link></p>
                </CardFooter>
            </Card>
        </section>
    );
}

export default RegisterPage;