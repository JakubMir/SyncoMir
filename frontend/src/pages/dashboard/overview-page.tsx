import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {Loader2} from "lucide-react"
import {useWorkspaces} from "@/hooks/use-workspaces.ts";
import {Navigate} from "react-router-dom";
import {buildRoute} from "@/config/routes.ts";

function OverviewPage() {
    const { data: workspaces = [], isLoading } = useWorkspaces();

    if (isLoading) {
        return (
            <div className="flex justify-center items-center min-h-full">
                <Loader2 className="w-10 h-10 animate-spin text-primary" />
            </div>
        );
    }

    if (workspaces.length === 0) {
        return (<>
                <div
                    className="flex flex-col items-center justify-center min-h-full space-y-6 text-center">
                    <Card className="w-full max-w-md border-dashed border-2 shadow-none bg-transparent">
                        <CardHeader>
                            <CardTitle className="text-2xl font-bold tracking-tight">Welcome to SyncoMir!</CardTitle>
                            <CardDescription className="text-base">
                                You have no workspaces to show. Start with creating one.
                            </CardDescription>
                        </CardHeader>
                    </Card>
                </div>
            </>
        )
    }

    return <Navigate to={buildRoute.workspaceOverview(workspaces[0].id)} replace />;
}

export default OverviewPage