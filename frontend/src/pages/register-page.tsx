import {Button} from "@/components/ui/button.tsx";
import {FieldGroup, FieldSet} from "@/components/ui/field.tsx";
import {Link, useNavigate} from "react-router-dom";
import {useForm} from "react-hook-form";
import {zodResolver} from "@hookform/resolvers/zod";
import {authService} from "@/services/authService.ts";
import axios from "axios";
import {registerSchema, type RegisterValues} from "@/lib/validations/auth/register-schema.ts";
import {ROUTES} from "@/config/routes.ts";
import {Alert, AlertTitle} from "@/components/ui/alert";
import {AlertCircleIcon} from "lucide-react";
import {useEffect} from "react";
import {GoogleAuthButton} from "@/components/auth/google-auth-button.tsx";
import AuthCard from "@/components/auth/auth-card.tsx";
import InputField from "@/components/auth/input-field";

function RegisterPage() {
    const navigate = useNavigate();
    const {
        register, handleSubmit, setError, watch, trigger, formState: {errors, isSubmitting}
    } = useForm<RegisterValues>({
        resolver: zodResolver(registerSchema),
        defaultValues: {email: "", name: "", password: "", confirmPassword: ""},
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
            await authService.register(data).then(r => console.log(`Registered: `, JSON.stringify(r)));
            navigate(ROUTES.HOME);
        } catch (error) {
            if (axios.isAxiosError(error) && error.response?.status === 409) {
                setError("root", {type: "server", message: "This email is already registered."});
            } else {
                setError("root", {type: "server", message: "Something went wrong. Try again."});
            }
        }
    };

    return (<AuthCard title="Create Account"
                      footer={<p>Already have an account? <Link to={ROUTES.LOGIN}
                                                                className="text-foreground underline font-semibold">Sign
                          in</Link></p>}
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
                    <InputField label="Full Name" id="name" type="text" placeholder="John Doe"
                                registration={register("name")} error={errors.name} disabled={isSubmitting}/>
                    <InputField label="Email" id="email" type="email" placeholder="m@example.com"
                                registration={register("email")} error={errors.email} disabled={isSubmitting}/>
                    <InputField label="Password" id="password" type="password" placeholder="••••••••"
                                registration={register("password")} error={errors.password} disabled={isSubmitting} maxLength={20}/>
                    <InputField label="Confirm Password" id="confirmPassword" type="password" placeholder="••••••••"
                                registration={register("confirmPassword")} error={errors.confirmPassword} disabled={isSubmitting} maxLength={20}/>
                    <Button type="submit" disabled={isSubmitting} className="primary-btn-text w-full mt-2 cursor-pointer">
                        {isSubmitting ? "Creating account..." : "Sign Up"}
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
                onError={(msg) => setError("root", {type: "server", message: msg})}
            />
        </div>
    </AuthCard>);
}

export default RegisterPage;