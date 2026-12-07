import { CrmProvider } from "@/context/CrmContext";
import { ConfirmProvider } from "@/context/ConfirmContext";
import AppShell from "@/components/AppShell";

export default function CrmLayout({ children }) {
  return (
    <ConfirmProvider>
      <CrmProvider>
        <AppShell>{children}</AppShell>
      </CrmProvider>
    </ConfirmProvider>
  );
}
