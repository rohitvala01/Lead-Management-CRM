"use client";

import { createContext, useContext, useEffect, useState, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";

const CrmContext = createContext(null);

export function CrmProvider({ children }) {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [settings, setSettings] = useState(null);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const loggingOutRef = useRef(false);

  const forceDeactivatedLogout = useCallback(async (withBanner = true) => {
    if (loggingOutRef.current) return;
    loggingOutRef.current = true;
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // Ignore network errors during forced logout
    }
    setUser(null);
    const target = withBanner ? "/login?deactivated=1" : "/login";
    if (typeof window !== "undefined") {
      window.location.replace(target);
    } else {
      router.replace(target);
    }
  }, [router]);

  const refreshAll = useCallback(async () => {
    try {
      const [meRes, settingsRes, usersRes] = await Promise.all([
        fetch("/api/auth/me", { cache: "no-store" }),
        fetch("/api/settings"),
        fetch("/api/users?activeOnly=true"),
      ]);

      if (meRes.status === 401) {
        await forceDeactivatedLogout(false);
        return;
      }

      if (meRes.ok) {
        const meData = await meRes.json();
        if (!meData?.user) {
          await forceDeactivatedLogout(true);
          return;
        }
        setUser(meData.user);
      }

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
  }, [forceDeactivatedLogout]);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  // Auto-logout if Super Admin or Admin deactivates or deletes this account
  useEffect(() => {
    if (!user) return;
    let cancelled = false;

    const checkSession = async () => {
      if (cancelled || loggingOutRef.current) return;
      try {
        const res = await fetch("/api/auth/me", { cache: "no-store" });
        if (res.status === 401) {
          if (!cancelled) await forceDeactivatedLogout(true);
          return;
        }
        if (!res.ok) return; // Ignore transient 5xx errors
        const data = await res.json();
        if (!cancelled && !data?.user) {
          await forceDeactivatedLogout(true);
        }
      } catch {
        // Ignore transient network errors
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        checkSession();
      }
    };

    const interval = setInterval(checkSession, 5000);
    window.addEventListener("focus", checkSession);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      cancelled = true;
      clearInterval(interval);
      window.removeEventListener("focus", checkSession);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [user, forceDeactivatedLogout]);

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
