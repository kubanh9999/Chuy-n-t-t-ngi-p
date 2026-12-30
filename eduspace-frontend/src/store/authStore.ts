import { create } from "zustand";

export type RoleName = "TRAINING" | "ADMISSIONS" | "ADMIN" | "TEACHER" | "STUDENT" | "PARENT";
export interface User {
  id: string;
  full_name: string;
  email: string;
  role: RoleName;
}
export const useAuthStore = create<{ user: User | null; ready: boolean }>(
  () => ({ user: null, ready: false }),
);
let csrf = "";
export async function api(path: string, body?: unknown) {
  const upload = body instanceof FormData;
  const res = await fetch("/api/" + path + "/", {
    method: body ? "POST" : "GET",
    headers: {
      "X-CSRFToken": csrf,
      ...(!upload && body ? { "Content-Type": "application/json" } : {}),
    },
    body: upload ? body : JSON.stringify(body),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) {
    if (res.status === 403 && useAuthStore.getState().user) void restore();
    throw new Error(
      data?.detail ||
        data?.[0] ||
        "Không thể kết nối máy chủ. Vui lòng thử lại.",
    );
  }
  if (data.csrf) {
    csrf = data.csrf;
    useAuthStore.setState({ user: data.user, ready: true });
  }
  return data;
}
export async function restore() {
  await api("me");
}
export async function authenticate(
  email: string,
  password: string,
  remember: boolean,
) {
  await restore();
  await api("login", { email, password, remember });
}
