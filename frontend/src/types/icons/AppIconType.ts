import type {LucideIcon} from "lucide-react";

export type AppIconType =
    | {type: "iconify"; icon: string}
    | {type: "lucide"; icon: LucideIcon }