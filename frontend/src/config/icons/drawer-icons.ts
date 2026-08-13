// Material Design

import type {AppIconType} from "@/types";

export const DRAWER_ICONS = {
    OVERVIEW: {
        type: "iconify",
        icon: "mdi:view-grid-outline",
    },
    SHOPPING: {
        type: "iconify",
        icon: "mdi:cart",
    },
    FOOD: {
        type: "iconify",
        icon: "mdi:silverware",
    },
    TASKS: {
        type: "iconify",
        icon: "mdi:check-circle-outline",
    },
    RECIPES: {
        type: "iconify",
        icon: "mdi:book-open-variant-outline",
    },
} satisfies Record<string, AppIconType>