import {useForm} from "react-hook-form";
import {zodResolver} from "@hookform/resolvers/zod";
import {requestResetSchema, type RequestResetValues} from "@/lib/validations/auth/request-reset-schema.ts";
import {useState} from "react";
import {authService} from "@/services/authService.ts";
import {getAuthErrorMessage} from "@/lib/auth-errors.ts";
import AuthCard from "@/components/auth/auth-card.tsx";
import {Link} from "react-router-dom";
import {ROUTES} from "@/config/routes.ts";
import {AlertCircleIcon, CheckCircle2} from "lucide-react";
import {Alert, AlertTitle} from "@/components/ui/alert.tsx";
import {Button} from "@/components/ui/button.tsx";
import InputField from "@/components/auth/input-field.tsx";

function ForgotPasswordPage() {
    const [isSuccess, setIsSuccess] = useState(false);

    const {
        register, handleSubmit, setError, formState: {errors, isSubmitting}
    } = useForm<RequestResetValues>({
        resolver: zodResolver(requestResetSchema), defaultValues: {
            email: ""
        }, mode: "onChange"
    });

    const onSubmit = async (data: RequestResetValues) => {
        try {
            await authService.forgotPassword(data.email);
            setIsSuccess(true);
        } catch (error) {
            setError("root", {
                type: "server",
                message: getAuthErrorMessage(error, "Failed to send email."),
            });
        }
    };


    return (
      <AuthCard
          title="Reset Password"
            footer={<Link to={ROUTES.LOGIN} className="underline">Back to Login</Link>}
      >
          {isSuccess ? (
              <div className="py-8 space-y-4">
                  <CheckCircle2 className="w-16 h-16 text-green-500 mx-auto" />
                  <p className="text-muted-foreground">If an account exists, we've sent reset instructions to your inbox.</p>
              </div>
          ) : (
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                  {errors.root && (
                      <Alert variant="destructive">
                          <AlertCircleIcon aria-hidden="true" />
                          <AlertTitle>{errors.root.message}</AlertTitle>
                      </Alert>
                  )}
                  <InputField label="Email" id="email" type="email" autoComplete="email" spellCheck={false} registration={register("email")} error={errors.email} placeholder="Enter your email" disabled={isSubmitting} />
                  <Button type="submit" className="primary-btn-text w-full mt-6 cursor-pointer" disabled={isSubmitting}>
                      {isSubmitting ? "Sending…" : "Send Reset Link"}
                  </Button>
              </form>
          )}
      </AuthCard>
    );

}

export default ForgotPasswordPage;