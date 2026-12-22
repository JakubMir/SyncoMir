import axios from "axios";
import i18n from "@/i18n";

/**
 * Formats auth API errors consistently, with dedicated handling for 429 rate-limit responses.
 */
export function getAuthErrorMessage(
    error: unknown,
    fallback: string,
    statusOverrides?: Partial<Record<number, string>>
): string {
    if (axios.isAxiosError(error)) {
        const status = error.response?.status;
        if (status === 429) {
            const retryAfter = error.response?.headers?.["retry-after"];
            const seconds = retryAfter ? Number.parseInt(String(retryAfter), 10) : Number.NaN;
            if (Number.isFinite(seconds) && seconds > 0) {
                return i18n.t("errors.tooManyAttemptsWithSeconds", { seconds });
            }
            return i18n.t("errors.tooManyAttempts");
        }
        if (status && statusOverrides?.[status]) {
            return statusOverrides[status]!;
        }
    }
    return fallback;
}
