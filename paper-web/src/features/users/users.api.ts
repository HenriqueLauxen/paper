import { apiRequest } from "@/lib/api/client";

export type UserRole = "collaborator" | "contributor" | "developer";
export type ScreenPermission = "apis" | "integrations" | "sectors" | "systems";

export type PlatformUser = {
  id: string;
  mustChangePassword: boolean;
  name: string;
  permissions: ScreenPermission[];
  role: UserRole;
  status: string;
  username: string;
};

export function listUsers() {
  return apiRequest<{ users: PlatformUser[] }>("/users");
}

export function createUser(payload: {
  name: string;
  permissions: ScreenPermission[];
  role: UserRole;
  username: string;
}) {
  return apiRequest<{ user: PlatformUser }>("/users", {
    body: JSON.stringify(payload),
    method: "POST",
  });
}

export function updateUserRole(id: string, role: UserRole) {
  return apiRequest<{ user: PlatformUser }>(`/users/${id}/role`, {
    body: JSON.stringify({ role }),
    method: "PATCH",
  });
}

export function updateUserScreens(id: string, permissions: ScreenPermission[]) {
  return apiRequest<void>(`/users/${id}/screens`, {
    body: JSON.stringify({ permissions }),
    method: "PUT",
  });
}

export function updateUserPassword(id: string, password?: string) {
  return apiRequest<void>(`/users/${id}/password`, {
    body: JSON.stringify({ password }),
    method: "POST",
  });
}

export function deleteUser(id: string) {
  return apiRequest<void>(`/users/${id}`, { method: "DELETE" });
}
