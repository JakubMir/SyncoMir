// Workspace Emoji (Twemoji)
import type {AppIconType} from "@/types";

export const WORKSPACE_COLORS = {
    BLUE: "#3b82f6",
    GREEN: "#22c55e",
    ORANGE: "#f97316",
    RED: "#ef4444",
    PURPLE: "#a855f7",
    CYAN: "#06b6d4",
    PINK: "#ec4899",
    TEAL: "#14b8a6",
} as const;

export const WORKSPACE_ICONS = {
    HOUSE: {
        type: "iconify",
        icon: "twemoji:house",
    },

    OFFICE: {
        type: "iconify",
        icon: "twemoji:office-building",
    },

    PARTY: {
        type: "iconify",
        icon: "twemoji:party-popper",
    },

    TREE: {
        type: "iconify",
        icon: "twemoji:evergreen-tree",
    },

    HAMMER: {
        type: "iconify",
        icon: "twemoji:hammer",
    },

    SEEDLING: {
        type: "iconify",
        icon: "twemoji:seedling",
    },

    BOLT: {
        type: "iconify",
        icon: "twemoji:high-voltage",
    },

    TARGET: {
        type: "iconify",
        icon: "twemoji:direct-hit",
    },

    BOX: {
        type: "iconify",
        icon: "twemoji:package",
    },

    CART: {
        type: "iconify",
        icon: "twemoji:shopping-cart",
    },

    GLOBE: {
        type: "iconify",
        icon: "twemoji:globe-showing-europe-africa",
    },

    CAKE: {
        type: "iconify",
        icon: "twemoji:birthday-cake",
    },
} satisfies Record<string, AppIconType>;

export type WorkspaceIconKey = keyof typeof WORKSPACE_ICONS;

export type WorkspaceColorKey = keyof typeof WORKSPACE_COLORS;