import { useAuthStore } from "@/store/authStore"
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {Loader2} from "lucide-react"
import {useWorkspaces} from "@/hooks/use-workspaces.ts";

function OverviewPage() {
    const { user } = useAuthStore()

    const { data: workspaces = [], isLoading } = useWorkspaces();

    if (isLoading) {
        return (
            <div className="flex justify-center items-center min-h-full">
                <Loader2 className="w-10 h-10 animate-spin text-primary" />
            </div>
        );
    }

    const hasWorkspaces = workspaces.length > 0;

    if (!hasWorkspaces) {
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

    return (
        <div className="space-y-6">
            <h2 className="text-2xl font-bold tracking-tight">Welcome back, {user?.name}</h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {workspaces.map(ws => (
                    <Card key={ws.id}>
                        <CardHeader>
                            <CardTitle>{ws.name}</CardTitle>
                        </CardHeader>
                    </Card>
                ))}
            </div>

            <p className="text-muted-foreground">You will see your overview here soon.</p>
            {/* TODO show data from workspace like shopping, meals etc */}
        </div>
    );
}

export default OverviewPage