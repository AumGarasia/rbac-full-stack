import { Injectable } from "@angular/core";
import { HttpClient } from "@angular/common/http";
import { environment } from "../../environments/environment";

export type UserRole = 'Viewer' | 'Admin' | 'Owner';

export interface CreateUserPayload {
    email: string;
    name?: string;
    password: string;
    role: UserRole;
}

export interface CreatedUserDto { 
    id: string;
    email: string;
    name?: string | null;
    role: UserRole;
    createdAt: string;
}

@Injectable({ providedIn: 'root' })
export class UsersService{
    private base = `${environment.apiBase}/users`;

    constructor(private http: HttpClient) {}

    create(body: CreateUserPayload) {
        return this.http.post<CreatedUserDto>(this.base, body);
    }
}