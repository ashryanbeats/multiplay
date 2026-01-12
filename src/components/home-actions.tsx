"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Lock } from "lucide-react";

import { getProgress } from "@/lib/db";
import { getUnlockedTablesForGames } from "@/lib/progress";
import { cn } from "@/lib/utils";

const actionCardBase =
  "group relative flex flex-col justify-between rounded-3xl border border-white/70 bg-white/80 p-6 shadow-sm transition animate-rise-in";

export function HomeActions() {
  const [gamesLocked, setGamesLocked] = useState(true);

  useEffect(() => {
    getProgress().then((data) => {
      const unlocked = getUnlockedTablesForGames(data);
      setGamesLocked(unlocked.length === 0);
    });
  }, []);

  const gamesCardClass = cn(
    actionCardBase,
    "anim-delay-2",
    gamesLocked
      ? "cursor-not-allowed opacity-60"
      : "hover:-translate-y-1 hover:shadow-lg",
  );

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <Link
        href="/tables"
        className={cn(
          actionCardBase,
          "anim-delay-1 hover:-translate-y-1 hover:shadow-lg",
        )}
      >
        <div className="space-y-3">
          <h2 className="font-display text-2xl text-amber-500">
            Tables mode
          </h2>
          <p className="text-base text-slate-600">
            Go in order, try random facts, and collect tips.
          </p>
        </div>
        <span className="mt-6 inline-flex w-fit self-center items-center rounded-full bg-amber-100 px-4 py-2 text-sm font-semibold text-amber-700">
          Start practicing
        </span>
      </Link>

      {gamesLocked ? (
        <div className={gamesCardClass} aria-disabled="true">
          <span
            className="absolute right-4 top-4 inline-flex items-center rounded-full bg-slate-100 px-2 py-2 text-slate-500"
            aria-label="Locked"
          >
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
          <div className="space-y-3">
            <h2 className="font-display text-2xl text-sky-500">
              Games mode
            </h2>
            <p className="text-base text-slate-600">
              Pick tables you have unlocked and answer 10 random questions.
            </p>
          </div>
          <span className="mt-6 inline-flex w-fit self-center items-center gap-2 text-sm font-semibold text-slate-400">
            Locked
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-500">
              <Lock className="h-4 w-4" aria-hidden="true" />
            </span>
          </span>
        </div>
      ) : (
        <Link href="/games" className={gamesCardClass}>
          <div className="space-y-3">
            <h2 className="font-display text-2xl text-sky-500">
              Games mode
            </h2>
            <p className="text-base text-slate-600">
              Pick tables you have unlocked and answer 10 random questions.
            </p>
          </div>
          <span className="mt-6 inline-flex w-fit self-center items-center rounded-full bg-sky-100 px-4 py-2 text-sm font-semibold text-sky-700">
            Start a game
          </span>
        </Link>
      )}
    </div>
  );
}
