"use client";

import { TableOrderPractice } from "@/components/table-order-practice";
import { TableRandomPractice } from "@/components/table-random-practice";
import { TableSkipPractice } from "@/components/table-skip-practice";
import type { PracticeMode } from "@/lib/types";

type TablePracticeProps = {
  table: number;
  mode: PracticeMode;
};

function formatTableTitle(table: number, mode: PracticeMode): string {
  const modeLabel = mode === "random" ? "Random questions" : "In order";
  return `${table}s table: ${modeLabel}`;
}

export function TablePractice({ table, mode }: TablePracticeProps) {
  if (mode === "skip") {
    return <TableSkipPractice table={table} />;
  }

  const title = formatTableTitle(table, mode);

  if (mode === "random") {
    return <TableRandomPractice table={table} title={title} />;
  }

  return <TableOrderPractice table={table} title={title} />;
}
