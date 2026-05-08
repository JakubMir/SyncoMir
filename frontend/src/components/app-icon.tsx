import { Icon as IconifyIcon } from "@iconify/react";
import type {AppIconType} from "@/types";
import {cn} from "@/lib/utils.ts";


type Props = {
    icon: AppIconType;
    className?: string;
    ariaHidden?: boolean;
};

export function AppIcon({ icon, className, ariaHidden = true }: Props) {
    const shared = cn("shrink-0", className);

    if (icon.type === "iconify") {
        return (
            <IconifyIcon
                icon={icon.icon}
                className={shared}
                aria-hidden={ariaHidden}
            />
        );
    }

    const Lucide = icon.icon;
    return (
        <Lucide
            className={shared}
            aria-hidden={ariaHidden}
        />
    );
}