const configuredApiBase = import.meta.env.VITE_API_BASE_URL?.replace(/\/+$/, "");
const API_BASE = configuredApiBase
  ? /\/api$/i.test(configuredApiBase)
    ? configuredApiBase
    : `${configuredApiBase}/api`
  : "/api";

async function request(path, options = {}) {
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      ...options,
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        ...options.headers,
      },
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || "Request failed");
    return data;
  } catch (err) {
    if (err instanceof TypeError) {
      throw new Error("Unable to connect to the server. Please try again.", {
        cause: err,
      });
    }
    throw err;
  }
}

export const loginUser = (email, password) =>
  request("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });

export const logoutUser = () => request("/auth/logout", { method: "POST" });

export const fetchCurrentUser = () => request("/auth/me");

export const fetchStudentExams = () => request("/student/exams");

export const fetchAdminDashboard = () => request("/admin/dashboard");
