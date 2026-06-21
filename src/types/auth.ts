export interface LoginData {
    number: string;
    password: string;
}

export interface LoginResponse {
    message: string;
    token: string;
}

export interface RegisterData {
    firstname: string;
    lastname: string;
    patronymic?: string;
    number: string;
    email?: string;
    password: string;
    card?: string;
    address?: string;
}

export interface UserToken {
    id: number;
    role: number;
    exp: number;
    iat: number;
}

export interface ValidationErrors {
    message: string;
    errors: {
        firstname?: string;
        lastname?: string;
        patronymic?: string;
        number?: string;
        email?: string;
        password?: string;
        card?: string;
        address?: string;
    };
}
