"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import { Card } from "@/components/card";
import { TABLE_ORDER } from "@/lib/constants";
import { getProgress } from "@/lib/db";
import { getNextTable, getUnlockedTablesForGames } from "@/lib/progress";
import type { ProgressData } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Lock } from "lucide-react";

export function GameSetup() {
  const router = useRouter();
  const [progress, setProgress] = useState<ProgressData | null>(null);
  const [unlocked, setUnlocked] = useState<number[]>([]);
  const [selected, setSelected] = useState<number[]>([]);
  const [nextTable, setNextTable] = useState<number | null>(null);
  const [questionCount, setQuestionCount] = useState(10);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    getProgress().then((data) => {
      const unlockedTables = getUnlockedTablesForGames(data);
      const upcomingTable = getNextTable(data);
      setProgress(data);
      setUnlocked(unlockedTables);
      setSelected(unlockedTables);
      setNextTable(upcomingTable);
      if (data.settings.questionsPerGame) {
        setQuestionCount(data.settings.questionsPerGame);
      }
      setIsReady(true);
    });
  }, []);

  const masteryLabels = useMemo(() => {
    if (!progress) {
      return {};
    }
    return TABLE_ORDER.reduce<Record<number, string>>((acc, table) => {
      const stats = progress.tableStats[table];
      acc[table] = stats?.mastered ? "Mastered" : "Locked";
      return acc;
    }, {});
  }, [progress]);

  function toggleTable(table: number) {
    if (!unlocked.includes(table)) {
      return;
    }
    setSelected((current) =>
      current.includes(table)
        ? current.filter((item) => item !== table)
        : [...current, table],
    );
  }

  function handleStart() {
    if (selected.length === 0) {
      return;
    }
    const params = selected.join(",");
    router.push(`/games/play?tables=${params}`);
  }

  const isLocked = isReady && unlocked.length === 0;

  return (
    <div className="space-y-6">
      <Card className="space-y-3 animate-rise-in">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">
          Game mode
        </p>
        <h1 className="font-display text-3xl text-slate-900">
          Pick your tables
        </h1>
        <p className="text-base text-slate-600">
          Choose the tables you want for a {questionCount}-question game. New
          tables unlock
          when you master the one before it.
        </p>
      </Card>

      {!isReady ? (
        <Card className="space-y-3 animate-rise-in anim-delay-1">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">
            Loading
          </p>
          <h2 className="font-display text-2xl text-slate-900">
            Getting your game ready...
          </h2>
        </Card>
      ) : isLocked ? (
        <Card className="relative space-y-3 animate-rise-in anim-delay-1">
          <span
            className="absolute right-4 top-4 inline-flex items-center rounded-full bg-slate-100 px-2 py-2 text-slate-500"
            aria-label="Locked"
          >
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
          <h2 className="font-display text-2xl text-slate-900">
            Master a table to play.
          </h2>
          <p className="text-base text-slate-600">
            Start in Tables mode. Once you master your first table, games unlock
            automatically.
          </p>
          {typeof nextTable === "number" ? (
            <button
              type="button"
              onClick={() => router.push(`/tables/${nextTable}`)}
              className="rounded-full bg-slate-900 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-slate-800"
            >
              Practice table {nextTable}
            </button>
          ) : null}
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 animate-rise-in anim-delay-1">
            {TABLE_ORDER.map((table) => {
              const isUnlocked = unlocked.includes(table);
              const isSelected = selected.includes(table);
              return (
                <button
                  key={table}
                  type="button"
                  onClick={() => toggleTable(table)}
                  disabled={!isUnlocked}
                  aria-pressed={isSelected}
                  className={cn(
                    "group relative flex flex-col items-center gap-2 rounded-3xl border border-white/70 bg-white/70 px-4 py-5 text-left shadow-sm transition",
                    isUnlocked
                      ? "hover:-translate-y-0.5 hover:border-white/90"
                      : "cursor-not-allowed opacity-60",
                    isSelected ? "ring-2 ring-amber-300" : null,
                  )}
                >
                  <span className="text-xs font-semibold uppercase text-slate-400">
                    Table
                  </span>
                  <span className="font-display text-3xl text-slate-900">
                    {table}
                  </span>
                  <span
                    className={cn(
                      "text-xs font-semibold",
                      masteryLabels[table] === "Mastered"
                        ? "text-emerald-600"
                        : "text-slate-500",
                    )}
                  >
                    {masteryLabels[table] ?? "Loading"}
                  </span>
                  {!isUnlocked ? (
                    <span className="text-xs font-semibold uppercase text-slate-400">
                      Locked
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-3 animate-rise-in anim-delay-2">
            <button
              type="button"
              onClick={handleStart}
              disabled={selected.length === 0}
              className={cn(
                "rounded-full bg-slate-900 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-slate-800",
                selected.length === 0 ? "cursor-not-allowed opacity-60" : null,
              )}
            >
              Start game
            </button>
            <p className="text-sm text-slate-500">
              Selected tables: {selected.length || 0}
            </p>
          </div>
        </>
      )}
    </div>
  );
}
