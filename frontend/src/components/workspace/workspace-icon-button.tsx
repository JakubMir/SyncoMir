import {type ComponentProps} from "react";
import {cn} from "@/lib/utils.ts";
import {AppIcon} from "@/components/app-icon.tsx";
import type {AppIconType} from "@/types";

type WorkspaceIconButtonProps = ComponentProps<"button"> & {
    icon: AppIconType; selected?: boolean;
};

function WorkspaceIconButton({icon, selected, className, ...props}: WorkspaceIconButtonProps) {
    return (
        <button
            type="button"
            className={cn(
                "flex items-center justify-center rounded-xl p-2 bg-transparent border",
                selected ? "border-foreground bg-foreground/10 ring-1 ring-foreground" : "hover:bg-accent cursor-pointer",
                props.disabled ? "opacity-50" : "",
                className
            )}
            {...props}
        >
            <AppIcon icon={icon} className="text-2xl" />
        </button>
    );
}

export default WorkspaceIconButton;