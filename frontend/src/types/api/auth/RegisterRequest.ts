export interface RegisterRequest {
    name: string;
    email: string;
    password: string;
    token?: string | null;
}