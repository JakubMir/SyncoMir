import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useGoogleLogin } from "@react-oauth/google";
import { authService } from "@/services/authService";
import { getAuthErrorMessage } from "@/lib/auth-errors";
import { getSafeRedirectPath } from "@/lib/utils";
import { useLocation, useNavigate } from "react-router-dom";
import { ROUTES } from "@/config/routes";
import { useTranslation } from "react-i18next";

interface GoogleAuthButtonProps {
    onError: (message: string) => void;
    inviteToken?: string | null;
}

export function GoogleAuthButton({ onError, inviteToken }: GoogleAuthButtonProps) {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const location = useLocation();
    const redirectTo = getSafeRedirectPath(
        (location.state as { from?: { pathname?: string } } | null)?.from?.pathname,
        ROUTES.DASHBOARD
    );
    const [isLoading, setIsLoading] = useState(false);

    const googleLogin = useGoogleLogin({
        onSuccess: async (tokenResponse) => {
            try {
                setIsLoading(true);
                await authService.loginWithGoogle(tokenResponse.access_token, inviteToken ?? undefined);
                navigate(redirectTo, { replace: true });
            } catch (error) {
                console.error("Google login failed on backend", error);
                onError(
                    getAuthErrorMessage(error, t("auth.googleAuthFailed"), {
                        403: t("auth.googleInviteEmailMismatch"),
                    })
                );
                setIsLoading(false);
            }
        },
        onError: () => {
            console.error("Google login popup failed/closed");
            onError(t("auth.googleAuthInterrupted"));
            setIsLoading(false);
        }
    });

    return (
        <Button
            variant="outline"
            type="button"
            onClick={() => googleLogin()}
            disabled={isLoading}
            className="w-full flex items-center justify-center gap-1 cursor-pointer"
        >
            <img src="/google.svg" alt="Google" width={20} height={20} className="h-5 w-5" />
            {isLoading ? t("auth.signingIn") : "Google"}
        </Button>
    );
}