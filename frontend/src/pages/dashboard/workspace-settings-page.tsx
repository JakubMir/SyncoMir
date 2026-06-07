import { useParams, useNavigate } from "react-router-dom";
import {useWorkspace, useDeleteWorkspace, useWorkspaceMembers, useUpdateWorkspace} from "@/hooks/use-workspaces";
import { useAuthStore } from "@/store/authStore";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {Loader2, LogOut, Trash2} from "lucide-react";
import { ROUTES } from "@/config/routes";
import {useForm} from "react-hook-form";
import {workspaceSchema, type WorkspaceValues} from "@/lib/validations/workspace-schema.ts";
import {zodResolver} from "@hookform/resolvers/zod";
import {
    WORKSPACE_COLORS,
    WORKSPACE_ICONS,
    type WorkspaceColorKey,
    type WorkspaceIconKey
} from "@/config/icons/workspace-icons.ts";
import {Label} from "@/components/ui/label.tsx";
import {Input} from "@/components/ui/input.tsx";
import {cn} from "@/lib/utils.ts";
import {AppIcon} from "@/components/app-icon.tsx";
import {
    AlertDialog, AlertDialogAction, AlertDialogCancel,
    AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger
} from "@/components/ui/alert-dialog.tsx";

function WorkspaceSettingsPage() {
    const { workspaceId } = useParams<{ workspaceId: string }>();
    const navigate = useNavigate();
    const currentUser = useAuthStore((state) => state.user);

    const { data: workspace, isLoading } = useWorkspace(workspaceId);
    const { data: members = [], isLoading: isLoadingMembers } = useWorkspaceMembers(workspaceId);

    // Add owner to top
    members.sort((a, b) =>{
        if (a.id === currentUser?.id) return -1;
        if (b.id === currentUser?.id) return 1;
        return 0;
    }
    )

    const deleteMutation = useDeleteWorkspace();
    const updateMutation = useUpdateWorkspace(workspaceId!);

    const form = useForm<WorkspaceValues>({
        resolver: zodResolver(workspaceSchema),
        values: workspace ? {
            name: workspace.name,
            icon: (workspace.icon as WorkspaceIconKey) || "HOUSE",
            color: (workspace.color as WorkspaceColorKey) || "BLUE",
        } : undefined,
    });

    const selectedIcon = form.watch("icon");
    const selectedColor = form.watch("color");

    if (isLoading) {
        return (
            <div className="flex justify-center items-center min-h-[60vh]">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
        );
    }

    if (!workspace) {
        return <div>Workspace not found.</div>;
    }

    const isOwner = workspace.ownerId === currentUser?.id;

    const handleDelete = async () => {
        await deleteMutation.mutateAsync(workspaceId!);
        navigate(ROUTES.DASHBOARD);
    };

    const handleUpdate = async (values: WorkspaceValues) => {
        await updateMutation.mutateAsync(values);
    };

    return (
        <div className="max-w-3xl mx-auto space-y-6 w-full">
            <div>
                <h2 className="text-3xl font-bold tracking-tight">{workspace.name}</h2>
                <p className="text-muted-foreground">Manage your workspace settings and team members.</p>
            </div>

            <Tabs defaultValue="general" className="w-full">
                <TabsList variant='line' className="grid w-full grid-cols-2 max-w-100">
                    <TabsTrigger value="general">General</TabsTrigger>
                    <TabsTrigger value="members">Members</TabsTrigger>
                </TabsList>

                <TabsContent value="general" className="space-y-6 mt-6">
                    <Card>
                        <CardHeader>
                            <CardTitle>Workspace Preferences</CardTitle>
                            <CardDescription>Update your workspace name, icon, and color here.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <form onSubmit={form.handleSubmit(handleUpdate)} className="space-y-6">
                                <div className="space-y-2">
                                    <Label htmlFor="name">Name</Label>
                                    <Input id="name" disabled={!isOwner || updateMutation.isPending} {...form.register("name")} />
                                    {form.formState.errors.name && <p className="text-sm text-destructive">{form.formState.errors.name.message}</p>}
                                </div>

                                <div className="space-y-2">
                                    <Label>Icon</Label>
                                    <div className="grid grid-cols-6 sm:grid-cols-8 gap-2">
                                        {(Object.entries(WORKSPACE_ICONS) as [WorkspaceIconKey, any][]).map(([key, icon]) => (
                                            <button
                                                key={key} type="button" disabled={!isOwner}
                                                onClick={() => form.setValue("icon", key)}
                                                className={cn("flex items-center justify-center rounded-xl border p-2 transition",
                                                    "hover:bg-accent",
                                                    selectedIcon === key ? "border-primary bg-primary/10 ring-2 ring-primary" : "cursor-pointer")}
                                            >
                                                <AppIcon icon={icon} className="text-2xl" />
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <Label>Color</Label>
                                    <div className="flex flex-wrap gap-3">
                                        {(Object.entries(WORKSPACE_COLORS) as [WorkspaceColorKey, string][]).map(([key, color]) => (
                                            <button
                                                key={key} type="button" disabled={!isOwner}
                                                onClick={() => form.setValue("color", key)}
                                                className={cn("h-8 w-8 rounded-full border-2 transition",
                                                    selectedColor === key ? "ring-2 ring-offset-2 ring-primary" : "border-transparent cursor-pointer")}
                                                style={{ backgroundColor: color }}
                                            />
                                        ))}
                                    </div>
                                </div>

                                <Button type="submit" disabled={!isOwner || updateMutation.isPending} className="primary-btn-text">
                                    {updateMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                                    Save changes
                                </Button>
                            </form>
                        </CardContent>
                    </Card>

                    <Card className="border-destructive/50">
                        <CardHeader>
                            <CardTitle className="text-destructive">Danger Zone</CardTitle>
                            <CardDescription>Irreversible and destructive actions.</CardDescription>
                        </CardHeader>
                        <CardContent className="flex justify-between items-center">
                            <div>
                                <h4 className="font-medium text-sm">
                                    {isOwner ? "Delete Workspace" : "Leave Workspace"}
                                </h4>
                                <p className="text-sm text-muted-foreground">
                                    {isOwner
                                        ? "Permanently delete this workspace and all its data."
                                        : "Leave this workspace. You will lose access to all its data."}
                                </p>
                            </div>

                            {isOwner ? (
                                <AlertDialog>
                                    <AlertDialogTrigger asChild>
                                        <Button variant="destructive" disabled={deleteMutation.isPending}>
                                            {deleteMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Trash2 className="w-4 h-4 mr-2" />}
                                            Delete Workspace
                                        </Button>
                                    </AlertDialogTrigger>
                                    <AlertDialogContent>
                                        <AlertDialogHeader>
                                            <AlertDialogTitle>Delete <strong>{workspace.name}</strong> ?</AlertDialogTitle>
                                            <AlertDialogDescription>
                                                This action cannot be undone. This will permanently delete the workspace and remove all its data.
                                            </AlertDialogDescription>
                                        </AlertDialogHeader>
                                        <AlertDialogFooter>
                                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                                            <AlertDialogAction
                                                onClick={handleDelete}
                                                variant='destructive'
                                            >
                                                Delete
                                            </AlertDialogAction>
                                        </AlertDialogFooter>
                                    </AlertDialogContent>
                                </AlertDialog>
                            ) : (
                                <Button variant="destructive" onClick={() => {/* TODO: handleLeave() */}}>
                                    <LogOut className="w-4 h-4 mr-2" />
                                    Leave Workspace
                                </Button>
                            )}
                        </CardContent>
                    </Card>
                </TabsContent>

                {/* TODO add member search input */}
                <TabsContent value="members" className="mt-6">
                    <Card>
                        <CardHeader>
                            <CardTitle>Workspace Members</CardTitle>
                            <CardDescription>Invite new members and manage their roles.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            {isLoadingMembers ? (
                                <Loader2 className="w-10 h-10 animate-spin text-muted-foreground" />
                            ) : (
                                <div className="space-y-4">
                                    {members.map((member: any) => (
                                        <div key={member.id} className="flex items-center justify-between p-3 border rounded-md">
                                            <div>
                                                <p className="font-medium text-sm">{member.name}</p>
                                                <p className="text-xs text-muted-foreground">{member.email}</p>
                                            </div>
                                            <span className={cn("text-xs px-2 py-1 rounded-md font-medium uppercase tracking-wider", workspace.ownerId === member.id ? "primary-btn-text bg-primary": "bg-muted")}>
                                                {workspace.ownerId === member.id ? "Owner" : "Member"}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </TabsContent>
            </Tabs>
        </div>
    );
}

export default WorkspaceSettingsPage;