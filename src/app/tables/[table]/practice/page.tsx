import { notFound } from "next/navigation";

import { AppShell } from "@/components/app-shell";
import { TablePracticeGate } from "@/components/table-practice-gate";
import { TABLES } from "@/lib/constants";
import type { PracticeMode } from "@/lib/types";

type PageProps = {
  params: Promise<{
    table: string;
  }>;
  searchParams?: Promise<{
    mode?: string;
  }>;
};

export default async function TablePracticePage({
  params,
  searchParams,
}: PageProps) {
  const { table: tableParam } = await params;
  const table = Number(tableParam);
  if (!Number.isInteger(table) || !TABLES.includes(table)) {
    notFound();
  }

  const resolvedSearchParams = await searchParams;
  const modeParam = resolvedSearchParams?.mode;
  const mode: PracticeMode =
    modeParam === "random"
      ? "random"
      : modeParam === "skip"
        ? "skip"
        : "order";
  const modeLabel =
    mode === "random"
      ? "Random questions"
      : mode === "skip"
        ? "Skip counting"
        : "In order";

  return (
    <AppShell
      breadcrumbs={[
        { label: "Home", href: "/" },
        { label: "Tables", href: "/tables" },
        { label: `${table}s table`, href: `/tables/${table}` },
        { label: modeLabel },
      ]}
    >
      <TablePracticeGate table={table} mode={mode} />
    </AppShell>
  );
}
