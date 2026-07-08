import {type ComponentProps} from "react";
import {Button} from "@/components/ui/button.tsx";
import {cn} from "@/lib/utils.ts";

type WorkspaceColorButtonProps = ComponentProps<typeof Button> & {
    color: string; selected?: boolean;
};

function WorkspaceColorButton({color, selected, className, ...props}: WorkspaceColorButtonProps) {
    return (
        <button
            type="button"
            size="icon"
            className={cn(
                "h-8 w-8 rounded-full transition",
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