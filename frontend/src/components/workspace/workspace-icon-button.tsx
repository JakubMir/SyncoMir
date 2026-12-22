import {type ComponentProps} from "react";
import {useTranslation} from "react-i18next";
import {cn} from "@/lib/utils.ts";
import {AppIcon} from "@/components/app-icon.tsx";
import type {AppIconType} from "@/types";

type WorkspaceIconButtonProps = ComponentProps<"button"> & {
    icon: AppIconType; selected?: boolean;
};

function WorkspaceIconButton({icon, selected, className, ...props}: WorkspaceIconButtonProps) {
    const {t} = useTranslation();
    const iconName = typeof icon.icon === "string" ? icon.icon : "workspace";
    return (
        <button
            type="button"
            aria-label={props["aria-label"] ?? t("workspace.selectIconAria", {icon: iconName})}
            aria-pressed={selected}
            className={cn(
                "flex items-center justify-center rounded-xl p-2 bg-transparent border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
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