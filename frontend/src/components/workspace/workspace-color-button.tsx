import {type ComponentProps} from "react";
import {cn} from "@/lib/utils.ts";

type WorkspaceColorButtonProps = ComponentProps<"button"> & {
    color: string; selected?: boolean;
};

function WorkspaceColorButton({color, selected, className, ...props}: WorkspaceColorButtonProps) {
    return (
        <button
            type="button"
            aria-label={props["aria-label"] ?? `Select color ${color}`}
            aria-pressed={selected}
            className={cn(
                "h-8 w-8 rounded-full transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                selected ? "ring-2 ring-offset-0 scale-110" : "border-transparent cursor-pointer",
                props.disabled ? "opacity-50" : "",
                className
            )}
            style={{ backgroundColor: color }}
            {...props}
        />
    );
}

export default WorkspaceColorButton;