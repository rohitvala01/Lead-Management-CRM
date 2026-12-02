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
        router.push("/login");
        return;
      }

      const meData = await meRes.json();
      if (!meData.user) {
        router.push("/login");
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

  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    router.push("/login");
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
