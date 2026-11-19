import type { ApiErrorResponse } from "../types/exercise";
import type { AuthResponse, AuthUser } from "../types/auth";
import { clearToken, setToken } from "./authToken";
import { authFetch } from "./authFetch";

async function parseResponse<T>(res: Response): Promise<T> {
  const data = (await res.json()) as T | ApiErrorResponse;

  if (res.ok) {
    return data as T;
  }

  throw new Error((data as ApiErrorResponse).message || "Request failed");
}

export async function register(
  email: string,
  password: string,
  firstName: string,
  lastName: string,
): Promise<AuthResponse> {
  const res = await fetch(`${import.meta.env.VITE_API_URL}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password, firstName, lastName }),
  });
  const data = await parseResponse<AuthResponse>(res);
  setToken(data.token);
  return data;
}

export async function login(
  email: string,
  password: string,
): Promise<AuthResponse> {
  const res = await fetch(`${import.meta.env.VITE_API_URL}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const data = await parseResponse<AuthResponse>(res);
  setToken(data.token);
  return data;
}

export async function getUser(): Promise<AuthUser> {
  const res = await authFetch(`${import.meta.env.VITE_API_URL}/api/auth/me`);
  const data = await parseResponse<{ user: AuthUser }>(res);
  return data.user;
}

export async function updateUser(
  firstName?: string,
  lastName?: string,
  oldPassword?: string,
  newPassword?: string,
): Promise<AuthUser> {
  const res = await authFetch(`${import.meta.env.VITE_API_URL}/api/auth/me`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ firstName, lastName, oldPassword, newPassword }),
  });

  const data = await parseResponse<{ user: AuthUser }>(res);
  return data.user;
}

export async function deleteUser(password: string): Promise<void> {
  const res = await authFetch(`${import.meta.env.VITE_API_URL}/api/auth/me`, {
    method: "DELETE",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ password }),
  });
  await parseResponse<{ message: string }>(res);
  clearToken();
}
