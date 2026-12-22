import React from "react";
import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import i18n from "@/i18n";

interface ErrorBoundaryState {
    hasError: boolean;
}

class ErrorBoundary extends React.Component<{ children: React.ReactNode }, ErrorBoundaryState> {
    state: ErrorBoundaryState = { hasError: false };

    static getDerivedStateFromError(): ErrorBoundaryState {
        return { hasError: true };
    }

    componentDidCatch(error: Error, info: React.ErrorInfo) {
        console.error("Uncaught UI error:", error, info.componentStack);
    }

    handleReset = () => {
        this.setState({ hasError: false });
        window.location.assign("/");
    };

    render() {
        if (this.state.hasError) {
            return (
                <div className="flex flex-col items-center justify-center min-h-screen px-4 text-center bg-background text-foreground">
                    <div className="w-12 h-12 rounded-full bg-destructive/10 text-destructive flex items-center justify-center mb-4">
                        <AlertCircle className="w-6 h-6" aria-hidden="true" />
                    </div>
                    <h1 className="text-xl font-bold tracking-tight">{i18n.t("errors.somethingWrongTitle")}</h1>
                    <p className="text-sm text-muted-foreground mt-1 max-w-sm">
                        {i18n.t("errors.somethingWrongDesc")}
                    </p>
                    <Button onClick={this.handleReset} className="mt-6 primary-btn-text cursor-pointer">
                        {i18n.t("errors.reloadApp")}
                    </Button>
                </div>
            );
        }

        return this.props.children;
    }
}

export default ErrorBoundary;
