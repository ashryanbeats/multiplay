import { notFound } from "next/navigation";

import { AppShell } from "@/components/app-shell";
import { TableDetail } from "@/components/table-detail";
import { TABLES } from "@/lib/constants";

type PageProps = {
  params: Promise<{
    table: string;
  }>;
};

export default async function TablePage({ params }: PageProps) {
  const { table: tableParam } = await params;
  const table = Number(tableParam);
  if (!Number.isInteger(table) || !TABLES.includes(table)) {
    notFound();
  }

  return (
    <AppShell
      breadcrumbs={[
        { label: "Home", href: "/" },
        { label: "Tables", href: "/tables" },
        { label: `${table}s table` },
      ]}
    >
      <TableDetail table={table} />
    </AppShell>
  );
}
