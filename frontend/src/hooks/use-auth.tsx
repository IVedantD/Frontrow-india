import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import { apiRequest, clearStoredSession, getStoredToken, getStoredUserJson, setStoredSession } from "@/api/client";
import type { AuthResponse, AuthUser } from "@/api/types";

interface AuthContextValue {
  user: AuthUser | null;
  isAdmin: boolean;
  ready: boolean;
  login: (email: string, password: string) => Promise<AuthUser>;
  register: (name: string, email: string, password: string) => Promise<AuthUser>;
  updateProfile: (name: string, phone: string) => Promise<AuthUser>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function readInitialUser(): AuthUser | null {
  if (!getStoredToken()) return null;
  const raw = getStoredUserJson();
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AuthUser;
  } catch {
    clearStoredSession();
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(readInitialUser);

  async function login(email: string, password: string): Promise<AuthUser> {
    const res = await apiRequest<AuthResponse>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    setStoredSession(res.token, JSON.stringify(res.user));
    setUser(res.user);
    return res.user;
  }

  async function register(name: string, email: string, password: string): Promise<AuthUser> {
    const res = await apiRequest<AuthResponse>("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({ name, email, password }),
    });
    setStoredSession(res.token, JSON.stringify(res.user));
    setUser(res.user);
    return res.user;
  }

  async function updateProfile(name: string, phone: string): Promise<AuthUser> {
    const res = await apiRequest<AuthResponse>("/api/auth/profile", {
      method: "PUT",
      body: JSON.stringify({ name, phone }),
    });
    setStoredSession(res.token, JSON.stringify(res.user));
    setUser(res.user);
    return res.user;
  }

  async function changePassword(currentPassword: string, newPassword: string): Promise<void> {
    await apiRequest<{ ok: boolean }>("/api/auth/change-password", {
      method: "POST",
      body: JSON.stringify({ currentPassword, newPassword }),
    });
  }

  function logout() {
    clearStoredSession();
    setUser(null);
  }

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAdmin: user?.role === "admin",
      ready: true,
      login,
      register,
      updateProfile,
      changePassword,
      logout,
    }),
    [user],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

