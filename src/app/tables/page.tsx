import { AppShell } from "@/components/app-shell";
import { TableOverview } from "@/components/table-overview";

export default function TablesPage() {
  return (
    <AppShell
      breadcrumbs={[
        { label: "Tables" },
      ]}
    >
      <TableOverview />
    </AppShell>
  );
}
