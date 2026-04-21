import { useAuthStore } from "@/store/authStore"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { PlusCircle } from "lucide-react"

function OverviewPage() {
    const { user } = useAuthStore()

    const hasWorkspaces = user?.workspaceIds && user.workspaceIds.length > 0

    if (!hasWorkspaces) {
        return (
            <div className="flex flex-col items-center justify-center /*min-h-[60vh]*/ min-h-full space-y-6 text-center">
                <Card className="w-full max-w-md border-dashed border-2 shadow-none bg-transparent">
                    <CardHeader>
                        <CardTitle className="text-2xl font-bold tracking-tight">Welcome to SyncoMir!</CardTitle>
                        <CardDescription className="text-base">
                            You have no workspaces to show. Start with creating one.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="flex justify-center pb-0">
                        <Button size="lg" className="gap-2 primary-btn-text cursor-pointer">
                            {/* TODO create workspace page */}
                            <PlusCircle className="w-5 h-5" />
                            Create new workspace
                        </Button>
                    </CardContent>
                </Card>
            </div>
        )
    }

    return (
        <div className="space-y-6">
            <h2 className="text-2xl font-bold tracking-tight">Welcome back, {user?.name}</h2>
            <p className="text-muted-foreground">You will see your overview here soon.</p>
            {/* TODO show data from workspace like shopping, meals etc */}
        </div>
    )
}

export default OverviewPage