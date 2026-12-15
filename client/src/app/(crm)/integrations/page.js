"use client";

import dynamic from "next/dynamic";
import { ShieldAlert } from "lucide-react";
import { useCrm } from "@/context/CrmContext";
import { IntegrationsSkeleton } from "@/components/Skeleton";

const IntegrationsManager = dynamic(
  () => import("@/components/IntegrationsManager"),
  {
    ssr: false,
    loading: () => <IntegrationsSkeleton count={5} />,
  }
);

export default function IntegrationsPage() {
  const { user } = useCrm();

  if (user && user.role !== "admin") {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
          <ShieldAlert className="h-6 w-6" />
        </div>
        <h2 className="text-lg font-bold text-slate-900">Admin Access Required</h2>
        <p className="mt-1 text-sm text-slate-500">
          Only workspace administrators can configure lead capture integrations and webhook credentials.
        </p>
      </div>
    );
  }

  return <IntegrationsManager />;
}
