"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { TABLE_ORDER } from "@/lib/constants";
import { getProgress } from "@/lib/db";
import { isTableAvailable } from "@/lib/progress";
import { getTableTip } from "@/lib/table-tips";
import type { ProgressData } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Check, Lock, Star } from "lucide-react";

export function TableOverview() {
  const [progress, setProgress] = useState<ProgressData | null>(null);

  useEffect(() => {
    getProgress().then((data) => {
      setProgress(data);
    });
  }, []);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 animate-rise-in">
        {TABLE_ORDER.map((table) => {
          const unlocked = progress
            ? isTableAvailable(progress, table)
            : table === TABLE_ORDER[0];
          const mastered = Boolean(progress?.tableStats?.[table]?.mastered);
          const status = mastered ? "complete" : unlocked ? "ready" : "locked";
          const badge =
            status === "complete"
              ? {
                  label: "Mastered",
                  className: "bg-emerald-100 text-emerald-700",
                  Icon: Check,
                }
              : status === "ready"
                ? {
                    label: "Ready",
                    className: "bg-amber-100 text-amber-700",
                    Icon: Star,
                  }
                : {
                    label: "Locked",
                    className: "bg-slate-100 text-slate-500",
                    Icon: Lock,
                  };

          const cardClass = cn(
            "group relative rounded-3xl border border-white/70 bg-white/80 p-5 shadow-sm transition",
            unlocked
              ? "hover:-translate-y-0.5 hover:border-white/90 hover:shadow-lg"
              : "cursor-not-allowed opacity-60",
          );

          const content = (
            <>
              <span className="text-xs font-semibold uppercase text-slate-400">
                Table
              </span>
              <span
                className={cn(
                  "absolute right-4 top-4 inline-flex items-center rounded-full px-2 py-2",
                  badge.className,
                )}
                aria-label={badge.label}
              >
                <badge.Icon className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              <p className="mt-4 font-display text-3xl text-slate-900">
                {table}
              </p>
              <p className="mt-2 text-sm text-slate-600">
                {getTableTip(table)}
              </p>
            </>
          );

          return unlocked ? (
            <Link key={table} href={`/tables/${table}`} className={cardClass}>
              {content}
            </Link>
          ) : (
            <div key={table} className={cardClass} aria-disabled="true">
              {content}
            </div>
          );
        })}
      </div>
    </div>
  );
}
