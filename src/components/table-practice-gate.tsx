"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { Card } from "@/components/card";
import { TABLE_ORDER } from "@/lib/constants";
import { getProgress } from "@/lib/db";
import { getNextTable, isTableAvailable } from "@/lib/progress";
import type { PracticeMode, TableStats } from "@/lib/types";
import { TablePractice } from "@/components/table-practice";

type TablePracticeGateProps = {
  table: number;
  mode: PracticeMode;
};

export function TablePracticeGate({ table, mode }: TablePracticeGateProps) {
  const [nextTable, setNextTable] = useState<number | null>(null);
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [stats, setStats] = useState<TableStats | null>(null);

  useEffect(() => {
    getProgress().then((data) => {
      setNextTable(getNextTable(data));
      setIsUnlocked(isTableAvailable(data, table));
      setStats(data.tableStats?.[table] ?? null);
      setIsReady(true);
    });
  }, [table]);

  if (!isReady) {
    return (
      <Card className="space-y-3 animate-rise-in">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">
          Loading
        </p>
        <h1 className="font-display text-3xl text-slate-900">
          Getting your practice ready...
        </h1>
      </Card>
    );
  }

  if (!isUnlocked) {
    const targetTable = nextTable ?? TABLE_ORDER[0];
    return (
      <Card className="space-y-4 animate-rise-in">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-rose-400">
          Locked
        </p>
        <h1 className="font-display text-3xl text-slate-900">
          This table unlocks next.
        </h1>
        <p className="text-base text-slate-600">
          Keep practicing in order. Your next table is {targetTable}.
        </p>
        <Link
          href={`/tables/${targetTable}`}
          className="inline-flex rounded-full bg-slate-900 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-slate-800"
        >
          Go to table {targetTable}
        </Link>
      </Card>
    );
  }

  const skipAvailable = table > 1;
  const skipCompleted = skipAvailable ? Boolean(stats?.skipCompleted) : true;
  const orderCompleted = Boolean(stats?.orderPerfect);
  const orderLocked = skipAvailable && !skipCompleted;
  const randomLocked = orderLocked || !orderCompleted;

  if (mode === "order" && orderLocked) {
    return (
      <Card className="space-y-4 animate-rise-in">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-rose-400">
          Locked
        </p>
        <h1 className="font-display text-3xl text-slate-900">
          Finish skip counting first.
        </h1>
        <p className="text-base text-slate-600">
          Complete the skip-counting grid to unlock In order.
        </p>
        <Link
          href={`/tables/${table}/practice?mode=skip`}
          className="inline-flex rounded-full bg-slate-900 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-slate-800"
        >
          Go to skip counting
        </Link>
      </Card>
    );
  }

  if (mode === "random" && randomLocked) {
    const targetMode = orderLocked ? "skip" : "order";
    const targetLabel = orderLocked ? "skip counting" : "In order";
    const message = orderLocked
      ? "Finish skip counting first."
      : "Finish In order first.";
    const detail = orderLocked
      ? "Complete the skip-counting grid to unlock Random."
      : "Complete the In order round to unlock Random.";

    return (
      <Card className="space-y-4 animate-rise-in">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-rose-400">
          Locked
        </p>
        <h1 className="font-display text-3xl text-slate-900">{message}</h1>
        <p className="text-base text-slate-600">{detail}</p>
        <Link
          href={`/tables/${table}/practice?mode=${targetMode}`}
          className="inline-flex rounded-full bg-slate-900 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-slate-800"
        >
          Go to {targetLabel}
        </Link>
      </Card>
    );
  }

  return <TablePractice table={table} mode={mode} />;
}
