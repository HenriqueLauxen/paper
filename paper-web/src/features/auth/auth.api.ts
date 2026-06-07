import { apiRequest } from "@/lib/api/client";

export type AuthUser = {
  id: string;
  mustChangePassword: boolean;
  name: string;
  role: string | null;
  status: string;
  username: string;
};

export function login(username: string, password: string) {
  return apiRequest<{ user: AuthUser }>("/auth/login", {
    body: JSON.stringify({ password, username }),
    method: "POST",
  });
}

export function register(name: string, username: string, password: string) {
  return apiRequest<{ message: string }>("/auth/register", {
    body: JSON.stringify({ name, password, username }),
    method: "POST",
  });
}

export function forgotPassword(username: string) {
  return apiRequest<{ message: string }>("/auth/forgot-password", {
    body: JSON.stringify({ username }),
    method: "POST",
  });
}

export function getMe() {
  return apiRequest<{ user: AuthUser }>("/auth/me");
}

export function changePassword(currentPassword: string, newPassword: string) {
  return apiRequest<void>("/auth/change-password", {
    body: JSON.stringify({ currentPassword, newPassword }),
    method: "POST",
  });
}

export function logout() {
  return apiRequest<void>("/auth/logout", { method: "POST" });
}
