
import {User} from "@/app/types/user"

export interface LoginPayload{
    email: string;
    password: string;
}

export interface RegisterPayload{
    name: string;
    email: string;
    password: string;
    phone?: string;
}

export interface AuthResponse{
    token: string;
    user: User;
}