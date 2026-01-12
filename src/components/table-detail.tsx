"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

import { Card } from "@/components/card";
import { RANDOM_MASTERY_REQUIRED, TABLE_ORDER } from "@/lib/constants";
import { getProgress } from "@/lib/db";
import { getNextTable, isTableAvailable } from "@/lib/progress";
import { getTableTip } from "@/lib/table-tips";
import type { TableStats } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Check, Lock, Star } from "lucide-react";

type TableDetailProps = {
  table: number;
};

export function TableDetail({ table }: TableDetailProps) {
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

  const randomCompleted = useMemo(() => {
    if (!stats?.randomCorrectByMultiplier?.length) {
      return false;
    }
    return stats.randomCorrectByMultiplier.every(
      (count) => count >= RANDOM_MASTERY_REQUIRED,
    );
  }, [stats]);

  const skipAvailable = table > 1;
  const skipCompleted = skipAvailable ? Boolean(stats?.skipCompleted) : true;
  const orderCompleted = Boolean(stats?.orderPerfect);
  const orderLocked = skipAvailable && !skipCompleted;
  const randomLocked = orderLocked || !orderCompleted;
  const randomLockReason = orderLocked
    ? "Finish skip counting first."
    : "Finish In order to unlock this.";

  const skipStatus = skipCompleted ? "complete" : "available";
  const orderStatus = orderLocked
    ? "locked"
    : orderCompleted
      ? "complete"
      : "available";
  const randomStatus = randomLocked
    ? "locked"
    : randomCompleted
      ? "complete"
      : "available";

  if (!isReady) {
    return (
      <Card className="space-y-3 animate-rise-in">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">
          Loading
        </p>
        <h1 className="font-display text-3xl text-slate-900">
          Getting your table ready...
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
          This table is locked.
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

  return (
    <div className="space-y-6">
      <Card className="space-y-3 animate-rise-in">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">
          Table {table}
        </p>
        <h1 className="font-display text-3xl text-slate-900">
          Practice the {table} table
        </h1>
        <p className="text-base text-slate-600">{getTableTip(table)}</p>
      </Card>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 animate-rise-in anim-delay-1">
        {skipAvailable ? (
          <ModeCard
            href={`/tables/${table}/practice?mode=skip`}
            label="Skip counting"
            labelClass="text-amber-500"
            title="Fill the skips"
            description="Find the missing multiples in the grid."
            status={skipStatus}
          />
        ) : null}

        <ModeCard
          href={`/tables/${table}/practice?mode=order`}
          label="In order"
          labelClass="text-emerald-500"
          title="Go from 0 to 12"
          description={
            orderLocked
              ? "Finish skip counting to unlock this."
              : "Work through every fact in order."
          }
          status={orderStatus}
        />

        <ModeCard
          href={`/tables/${table}/practice?mode=random`}
          label="Random"
          labelClass="text-sky-500"
          title="Shuffle the facts"
          description={
            randomLocked
              ? randomLockReason
              : "Answer each fact correctly twice."
          }
          status={randomStatus}
        />
      </div>
    </div>
  );
}

type ModeCardProps = {
  href: string;
  label: string;
  labelClass: string;
  title: string;
  description: string;
  status: "complete" | "locked" | "available";
};

function ModeCard({
  href,
  label,
  labelClass,
  title,
  description,
  status,
}: ModeCardProps) {
  const isLocked = status === "locked";
  const badge =
    status === "complete"
      ? {
          label: "Mastered",
          className: "bg-emerald-100 text-emerald-700",
          Icon: Check,
        }
      : status === "locked"
        ? {
            label: "Locked",
            className: "bg-slate-100 text-slate-500",
            Icon: Lock,
          }
        : {
            label: "Ready",
            className: "bg-amber-100 text-amber-700",
            Icon: Star,
          };

  const cardClass = cn(
    "relative flex flex-col gap-3 rounded-3xl border border-white/70 bg-white/80 p-6 shadow-sm transition",
    isLocked
      ? "cursor-not-allowed opacity-60"
      : "hover:-translate-y-0.5 hover:border-white/90 hover:shadow-lg",
  );

  const content = (
    <>
      <span
        className={cn(
          "absolute right-4 top-4 inline-flex items-center rounded-full px-2 py-2 text-xs font-semibold uppercase tracking-[0.2em]",
          badge.className,
        )}
        aria-label={badge.label}
      >
        <badge.Icon className="h-3.5 w-3.5" aria-hidden="true" />
      </span>
      <p className={cn("text-xs font-semibold uppercase tracking-[0.2em]", labelClass)}>
        {label}
      </p>
      <h2 className="font-display text-2xl text-slate-900">{title}</h2>
      <p className="text-base text-slate-600">{description}</p>
    </>
  );

  if (isLocked) {
    return (
      <div className={cardClass} aria-disabled="true">
        {content}
      </div>
    );
  }

  return (
    <Link href={href} className={cardClass}>
      {content}
    </Link>
  );
}
