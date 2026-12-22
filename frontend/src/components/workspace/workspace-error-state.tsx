import {AlertCircle, ArrowLeft} from "lucide-react";
import {Button} from "@/components/ui/button";
import {Link} from "react-router-dom";
import {ROUTES} from "@/config/routes";
import {useTranslation} from "react-i18next";

interface WorkspaceErrorStateProps {
    title?: string;
    description?: string;
}

function WorkspaceErrorState({
                                 title,
                                 description,
                             }: WorkspaceErrorStateProps) {
    const {t} = useTranslation();
    const resolvedTitle = title ?? t("errors.workspaceNotFound");
    const resolvedDescription = description ?? t("errors.workspaceNoAccess");
    return (<div className="flex flex-col items-center justify-center min-h-[50vh] text-center px-4">
            <div
                className="w-12 h-12 rounded-full bg-destructive/10 text-destructive flex items-center justify-center mb-4">
                <AlertCircle className="w-6 h-6" aria-hidden="true"/>
            </div>
            <h2 className="text-xl font-bold tracking-tight text-foreground">{resolvedTitle}</h2>
            <p className="text-sm text-muted-foreground mt-1 max-w-sm">{resolvedDescription}</p>
            <Button
                variant="outline"
                asChild
                className="mt-6 gap-2 cursor-pointer"
            >
                <Link to={ROUTES.DASHBOARD} replace>
                    <ArrowLeft className="w-4 h-4" aria-hidden="true"/> {t("errors.backToDashboard")}
                </Link>
            </Button>
        </div>);
}

export default WorkspaceErrorState;