import {useState} from "react";
import {Link} from "react-router-dom";
import {ArrowRight, Plus} from "lucide-react";
import {toast} from "sonner";
import {Card, CardContent} from "@/components/ui/card";
import {Button} from "@/components/ui/button";
import {AppIcon} from "@/components/app-icon";
import {DRAWER_ICONS} from "@/config/icons/drawer-icons";
import {buildRoute} from "@/config/routes";
import OverviewTaskDialog from "./overview-task-dialog";
import {useCreateTask, useUpdateTask} from "@/hooks/use-tasks";
import type {TaskResponse} from "@/types";
import {CompactTaskItem} from "@/components/task/task-item.tsx";
import {useTranslation} from "react-i18next";

interface OverviewTasksCardProps {
    workspaceId: string;
    tasks: TaskResponse[];
}

function OverviewTasksCard({workspaceId, tasks}: OverviewTasksCardProps) {
    const {t} = useTranslation();
    const createMutation = useCreateTask(workspaceId);
    const updateMutation = useUpdateTask(workspaceId);

    const [dialogOpen, setDialogOpen] = useState(false);
    const [dialogMode, setDialogMode] = useState<"create" | "edit">("create");
    const [selectedTask, setSelectedTask] = useState<TaskResponse | null>(null);

    const openTasks = tasks.filter((t) => !t.completed);
    const topTasks = openTasks.slice(0, 4);

    const handleOpenCreate = () => {
        setDialogMode("create");
        setSelectedTask(null);
        setDialogOpen(true);
    };

    const handleOpenEdit = (task: TaskResponse) => {
        setDialogMode("edit");
        setSelectedTask(task);
        setDialogOpen(true);
    };

    const handleSubmit = async (payload: {
        title: string; description: string | null; dueDate: string | null; assigneeId: string | null;
    }) => {
        try {
            if (dialogMode === "create") {
                await createMutation.mutateAsync({...payload, completed: false});
            } else if (selectedTask) {
                await updateMutation.mutateAsync({
                    taskId: selectedTask.id, data: {...payload, completed: selectedTask.completed},
                });
            }
        } catch (error) {
            toast.error(dialogMode === "create" ? t("tasks.failedCreate") : t("tasks.failedUpdate"));
            throw error;
        }
    };

    return (<>
        <Card
            className="flex flex-col pt-0 gap-4 h-auto xl:h-[28rem] border-border/60 shadow-sm overflow-hidden transition-colors hover:border-primary/20">
            <Link
                to={buildRoute.workspaceTasks(workspaceId)}
                className="group flex flex-col p-4 border-b border-border/40 hover:bg-muted/30 transition-colors cursor-pointer"
            >
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 font-semibold">
                        <AppIcon icon={DRAWER_ICONS.TASKS} className="w-4 h-4 text-primary"/>
                        <span>{t("overview.tabTasks")}</span>
                    </div>
                    <ArrowRight
                        className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-transform group-hover:translate-x-1"/>
                </div>
                <p className="text-xs text-muted-foreground mt-1">{t("overview.openTasks", {count: openTasks.length})}</p>
            </Link>

            <CardContent className="flex-1 flex flex-col gap-3 min-h-0 p-4 py-0 overflow-hidden">
                <Button
                    variant="outline"
                    size="sm"
                    onClick={handleOpenCreate}
                    className="w-full h-8 text-xs border-dashed text-muted-foreground hover:text-foreground justify-start shrink-0 cursor-pointer"
                >
                    <Plus className="w-3.5 h-3.5 mr-1.5"/> {t("tasks.addTaskPrompt")}
                </Button>

                <div className="flex-1 overflow-y-auto overflow-x-hidden space-y-2">
                    {topTasks.length > 0 ? (<>
                        {topTasks.map((task) => (<CompactTaskItem
                            key={task.id}
                            task={task}
                            workspaceId={workspaceId}
                            onEdit={handleOpenEdit}
                        />))}
                        {openTasks.length > 4 && (<Link
                            to={buildRoute.workspaceTasks(workspaceId)}
                            className="block text-xs text-muted-foreground hover:text-primary hover:underline text-center pt-1"
                        >
                            {t("overview.moreTasks", {count: openTasks.length - 4})}
                        </Link>)}
                    </>) : (<div
                        className="h-full flex flex-col items-center justify-center text-center space-y-2 text-muted-foreground opacity-70 py-6">
                        <AppIcon icon={DRAWER_ICONS.TASKS} className="w-8 h-8 opacity-40"/>
                        <p className="text-xs">{t("overview.noPendingTasks")}</p>
                    </div>)}
                </div>
            </CardContent>
        </Card>

        <OverviewTaskDialog
            open={dialogOpen}
            onOpenChange={setDialogOpen}
            mode={dialogMode}
            workspaceId={workspaceId}
            initialTask={selectedTask}
            onSubmit={handleSubmit}
        />
    </>);
}

export default OverviewTasksCard;