import { QueryClient } from '@tanstack/react-query';
import axios from "axios";

// Init Query client with caching rules
export const queryClient = new QueryClient({
    defaultOptions: {
        queries: {
            refetchOnWindowFocus: false,
            staleTime: 1000 * 60,
            retry: (failureCount, error) => {
                // If server returned 4xx (400, 401, 403, 404), no request repeats
                if (axios.isAxiosError(error)) {
                    const status = error.response?.status;
                    if (status && status >= 400 && status < 500) {
                        return false;
                    }
                }
                return failureCount < 2;
            },
        },
    },
});