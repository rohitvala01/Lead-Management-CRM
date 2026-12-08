"use client";

import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";

const CrmContext = createContext(null);

export function CrmProvider({ children }) {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [settings, setSettings] = useState(null);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  const refreshAll = useCallback(async () => {
    try {
      const [meRes, settingsRes, usersRes] = await Promise.all([
        fetch("/api/auth/me"),
        fetch("/api/settings"),
        fetch("/api/users?activeOnly=true"),
      ]);

      if (meRes.status === 401) {
        await fetch("/api/auth/logout", { method: "POST" });
        setUser(null);
        router.replace("/login");
        return;
      }

      const meData = await meRes.json();
      if (!meData.user) {
        await fetch("/api/auth/logout", { method: "POST" });
        setUser(null);
        router.replace("/login?deactivated=1");
        return;
      }
      setUser(meData.user);

      if (settingsRes.ok) {
        const sData = await settingsRes.json();
        setSettings(sData.settings);
      }

      if (usersRes.ok) {
        const uData = await usersRes.json();
        setUsers(uData.users || []);
      }
    } catch (err) {
      console.error("Failed to initialize CRM context:", err);
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  // Auto-logout if Super Admin deactivates or deletes this account
  useEffect(() => {
    if (!user) return;
    let cancelled = false;

    const checkSession = async () => {
      try {
        const res = await fetch("/api/auth/me", { cache: "no-store" });
        const data = await res.json();
        if (!cancelled && (!res.ok || !data?.user)) {
          await fetch("/api/auth/logout", { method: "POST" });
          setUser(null);
          router.replace("/login?deactivated=1");
        }
      } catch {
        // Ignore transient network errors
      }
    };

    const interval = setInterval(checkSession, 5000);
    window.addEventListener("focus", checkSession);
    return () => {
      cancelled = true;
      clearInterval(interval);
      window.removeEventListener("focus", checkSession);
    };
  }, [user, router]);

  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    router.push("/");
    router.refresh();
  };

  return (
    <CrmContext.Provider
      value={{
        user,
        settings,
        users,
        loading,
        refreshAll,
        setSettings,
        logout,
      }}
    >
      {children}
    </CrmContext.Provider>
  );
}

export function useCrm() {
  const ctx = useContext(CrmContext);
  if (!ctx) {
    throw new Error("useCrm must be used within CrmProvider");
  }
  return ctx;
}
