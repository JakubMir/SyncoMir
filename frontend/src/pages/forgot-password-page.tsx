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
import {useTranslation} from "react-i18next";

function ForgotPasswordPage() {
    const {t} = useTranslation();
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
                message: getAuthErrorMessage(error, t("auth.failedToSendEmail")),
            });
        }
    };


    return (
      <AuthCard
          title={t("auth.resetPasswordTitle")}
            footer={<Link to={ROUTES.LOGIN} className="underline">{t("auth.backToLogin")}</Link>}
      >
          {isSuccess ? (
              <div className="py-8 space-y-4">
                  <CheckCircle2 className="w-16 h-16 text-green-500 mx-auto" />
                  <p className="text-muted-foreground">{t("auth.resetInstructionsSent")}</p>
              </div>
          ) : (
              <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
                  {errors.root && (
                      <Alert variant="destructive">
                          <AlertCircleIcon aria-hidden="true" />
                          <AlertTitle>{errors.root.message}</AlertTitle>
                      </Alert>
                  )}
                  <InputField label={t("auth.emailLabel")} id="email" type="email" autoComplete="email" spellCheck={false} registration={register("email")} error={errors.email} placeholder={t("auth.enterEmailPlaceholder")} disabled={isSubmitting} />
                  <Button type="submit" className="primary-btn-text w-full mt-6 cursor-pointer" disabled={isSubmitting}>
                      {isSubmitting ? t("auth.sending") : t("auth.sendResetLink")}
                  </Button>
              </form>
          )}
      </AuthCard>
    );

}

export default ForgotPasswordPage;