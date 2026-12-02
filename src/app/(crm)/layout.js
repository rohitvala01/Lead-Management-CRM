import { CrmProvider } from "@/context/CrmContext";
import AppShell from "@/components/AppShell";

export default function CrmLayout({ children }) {
  return (
    <CrmProvider>
      <AppShell>{children}</AppShell>
    </CrmProvider>
  );
}
