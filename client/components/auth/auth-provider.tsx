"use client";

import { createContext, use, useEffect, useMemo, useState } from "react";
import { authApi, type User } from "@/lib/auth-api";

type Auth = {
  user: User | null | undefined;
  setUser: (user: User | null) => void;
};

const AuthContext = createContext<Auth | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>();

  useEffect(() => {
    const settle = (found: User | null) =>
      setUser((current) => (current === undefined ? found : current));
    authApi.me().then(
      ({ user }) => settle(user),
      () => settle(null),
    );
  }, []);

  return (
    <AuthContext value={useMemo(() => ({ user, setUser }), [user])}>
      {children}
    </AuthContext>
  );
}

export function useAuth() {
  const auth = use(AuthContext);
  if (!auth) throw new Error("useAuth needs AuthProvider above it");
  return auth;
}
