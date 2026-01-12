"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Lock } from "lucide-react";

import { Card } from "@/components/card";
import { TABLE_ORDER } from "@/lib/constants";
import { getProgress } from "@/lib/db";
import { getNextTable, getUnlockedTablesForGames } from "@/lib/progress";
import { GamePlay } from "@/components/game-play";

type GamePlayGateProps = {
  tables: number[];
};

export function GamePlayGate({ tables }: GamePlayGateProps) {
  const [unlocked, setUnlocked] = useState<number[]>([]);
  const [nextTable, setNextTable] = useState<number | null>(null);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    getProgress().then((data) => {
      setUnlocked(getUnlockedTablesForGames(data));
      setNextTable(getNextTable(data));
      setIsReady(true);
    });
  }, []);

  const selectedTables = useMemo(() => {
    if (unlocked.length === 0) {
      return [];
    }
    const filtered = tables.filter((table) => unlocked.includes(table));
    return filtered.length > 0 ? filtered : unlocked;
  }, [tables, unlocked]);

  if (!isReady) {
    return (
      <Card className="space-y-3 animate-rise-in">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">
          Loading
        </p>
        <h1 className="font-display text-3xl text-slate-900">
          Getting your game ready...
        </h1>
      </Card>
    );
  }

  if (unlocked.length === 0) {
    const targetTable = nextTable ?? TABLE_ORDER[0];
    return (
      <Card className="relative space-y-4 animate-rise-in">
        <span
          className="absolute right-4 top-4 inline-flex items-center rounded-full bg-slate-100 px-2 py-2 text-slate-500"
          aria-label="Locked"
        >
          <Lock className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
        <h1 className="font-display text-3xl text-slate-900">
          Games unlock after mastery.
        </h1>
        <p className="text-base text-slate-600">
          Master a table in Tables mode to unlock games.
        </p>
        <Link
          href={`/tables/${targetTable}`}
          className="inline-flex rounded-full bg-slate-900 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-slate-800"
        >
          Practice table {targetTable}
        </Link>
      </Card>
    );
  }

  return <GamePlay tables={selectedTables} />;
}
