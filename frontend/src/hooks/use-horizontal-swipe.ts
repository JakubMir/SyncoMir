import { useSwipeable, type SwipeEventData } from "react-swipeable";

const NO_SWIPE_SELECTOR =
    'input, textarea, select, [contenteditable="true"], [data-no-swipe], [role="dialog"], [role="menu"]';

export interface UseHorizontalSwipeOptions {
    onSwipeLeft?: () => void;
    onSwipeRight?: () => void;
    enabled?: boolean;
    /** Ignore touches starting within this many px of viewport left/right edges (protects OS Back gesture). */
    edgeThresholdPx?: number;
    /** Minimum horizontal travel in px before firing a swipe. */
    delta?: number;
}

/**
 * Reusable touch horizontal swipe hook for mobile PWA navigation (tabs, week switcher).
 * Protects against OS edge-back gestures, diagonal scrolling, drag handles, and form inputs.
 */
export function useHorizontalSwipe({
    onSwipeLeft,
    onSwipeRight,
    enabled = true,
    edgeThresholdPx = 24,
    delta = 56,
}: UseHorizontalSwipeOptions) {
    const shouldHandleSwipe = (eventData: SwipeEventData): boolean => {
        if (!enabled) return false;

        // Require clear horizontal dominance so diagonal vertical scroll never switches views
        if (eventData.absX < eventData.absY * 1.35) return false;

        // Ignore touches starting inside inputs, drag handles, or modal overlays
        const target = eventData.event.target;
        if (target instanceof Element && target.closest(NO_SWIPE_SELECTOR)) {
            return false;
        }

        // Ignore touches originating in OS edge-swipe back zones
        if (typeof window !== "undefined") {
            const [initialX] = eventData.initial;
            if (initialX < edgeThresholdPx || initialX > window.innerWidth - edgeThresholdPx) {
                return false;
            }
        }

        return true;
    };

    return useSwipeable({
        onSwipedLeft: (eventData) => {
            if (shouldHandleSwipe(eventData)) {
                onSwipeLeft?.();
            }
        },
        onSwipedRight: (eventData) => {
            if (shouldHandleSwipe(eventData)) {
                onSwipeRight?.();
            }
        },
        delta,
        trackTouch: true,
        trackMouse: false,
    });
}
