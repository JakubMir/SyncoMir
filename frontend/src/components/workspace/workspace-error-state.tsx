import {AlertCircle, ArrowLeft} from "lucide-react";
import {Button} from "@/components/ui/button";
import {Link} from "react-router-dom";
import {ROUTES} from "@/config/routes";

interface WorkspaceErrorStateProps {
    title?: string;
    description?: string;
}

function WorkspaceErrorState({
                                 title = "Workspace not found",
                                 description = "You don't have access to this workspace or it doesn't exist.",
                             }: WorkspaceErrorStateProps) {
    return (<div className="flex flex-col items-center justify-center min-h-[50vh] text-center px-4">
            <div
                className="w-12 h-12 rounded-full bg-destructive/10 text-destructive flex items-center justify-center mb-4">
                <AlertCircle className="w-6 h-6" aria-hidden="true"/>
            </div>
            <h2 className="text-xl font-bold tracking-tight text-foreground">{title}</h2>
            <p className="text-sm text-muted-foreground mt-1 max-w-sm">{description}</p>
            <Button
                variant="outline"
                asChild
                className="mt-6 gap-2 cursor-pointer"
            >
                <Link to={ROUTES.DASHBOARD} replace>
                    <ArrowLeft className="w-4 h-4" aria-hidden="true"/> Back to Dashboard
                </Link>
            </Button>
        </div>);
}

export default WorkspaceErrorState;