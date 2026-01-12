"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { Card } from "@/components/card";
import { QuestionRunner } from "@/components/question-runner";
import {
  MULTIPLIERS,
  RANDOM_MASTERY_REQUIRED,
  RANDOM_REVIEW_QUESTION_COUNT,
} from "@/lib/constants";
import { getProgress, updateProgress } from "@/lib/db";
import * as progress from "@/lib/progress";
import { formatTableLabel } from "@/lib/table-labels";
import type { AnswerRecord, ProgressData } from "@/lib/types";

type TableRandomPracticeProps = {
  table: number;
  title: string;
};

function createSessionId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }
  const tagName = target.tagName;
  if (tagName === "INPUT" || tagName === "TEXTAREA" || tagName === "SELECT") {
    return true;
  }
  return target.isContentEditable;
}

export function TableRandomPractice({ table, title }: TableRandomPracticeProps) {
  const randomOrderRef = useRef<number[]>([]);
  const randomProgressTotal = MULTIPLIERS.length * RANDOM_MASTERY_REQUIRED;
  const [randomBaseCounts, setRandomBaseCounts] = useState<number[] | null>(null);
  const [randomDebugCounts, setRandomDebugCounts] = useState<number[] | null>(
    null,
  );
  const [showDebug, setShowDebug] = useState(false);
  const [randomIsMastered, setRandomIsMastered] = useState(false);
  const progressQueue = useRef<Promise<ProgressData> | null>(null);

  const queueProgressUpdate = useCallback(
    (updater: Parameters<typeof updateProgress>[0]) => {
      const next = (progressQueue.current ?? Promise.resolve(null)).then(() =>
        updateProgress(updater),
      );
      progressQueue.current = next;
      return next;
    },
    [],
  );

  const syncDebugCounts = useCallback(
    (data: ProgressData) => {
      const stats = progress.normalizeTableStats(data.tableStats?.[table], table);
      setRandomDebugCounts(stats.randomCorrectByMultiplier);
    },
    [table],
  );

  useEffect(() => {
    let isActive = true;
    getProgress().then((data) => {
      const stats = progress.normalizeTableStats(data.tableStats?.[table], table);
      if (isActive) {
        setRandomBaseCounts(stats.randomCorrectByMultiplier);
        setRandomDebugCounts(stats.randomCorrectByMultiplier);
        setRandomIsMastered(stats.mastered);
      }
    });

    return () => {
      isActive = false;
    };
  }, [table]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.metaKey || event.altKey || !event.ctrlKey) {
        return;
      }
      if (isEditableTarget(event.target)) {
        return;
      }
      if (event.key.toLowerCase() !== "d") {
        return;
      }
      event.preventDefault();
      setShowDebug((current) => !current);
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const getRandomProgress = useCallback(
    (answers: AnswerRecord[]) => {
      const baseCounts =
        randomBaseCounts && randomBaseCounts.length === MULTIPLIERS.length
          ? randomBaseCounts
          : Array.from({ length: MULTIPLIERS.length }, () => 0);
      const counts = baseCounts.map((count) =>
        Math.min(count, RANDOM_MASTERY_REQUIRED),
      );

      answers.forEach((answer) => {
        if (!answer.correct) {
          return;
        }
        const multiplier = answer.question.right;
        if (
          !Number.isInteger(multiplier) ||
          multiplier < 0 ||
          multiplier >= counts.length
        ) {
          return;
        }
        if (counts[multiplier] < RANDOM_MASTERY_REQUIRED) {
          counts[multiplier] += 1;
        }
      });

      const current = Math.min(
        counts.reduce((sum, count) => sum + count, 0),
        randomProgressTotal,
      );

      return {
        current,
        total: randomProgressTotal,
      };
    },
    [randomBaseCounts, randomProgressTotal],
  );

  const isRandomComplete = useCallback(
    (answers: AnswerRecord[]) => {
      const progressInfo = getRandomProgress(answers);
      return progressInfo.current >= progressInfo.total;
    },
    [getRandomProgress],
  );

  const randomQuestionLabel = useCallback(
    (currentIndex: number) => `Question ${currentIndex + 1}`,
    [],
  );

  const buildQuestion = useCallback(
    (index: number) => {
      if (
        randomOrderRef.current.length !== MULTIPLIERS.length ||
        (randomIsMastered ? index % MULTIPLIERS.length === 0 : index === 0)
      ) {
        const shuffled = [...MULTIPLIERS];
        for (let i = shuffled.length - 1; i > 0; i -= 1) {
          const swapIndex = Math.floor(Math.random() * (i + 1));
          [shuffled[i], shuffled[swapIndex]] = [
            shuffled[swapIndex],
            shuffled[i],
          ];
        }
        randomOrderRef.current = shuffled;
      }

      const multiplier =
        randomOrderRef.current[index % MULTIPLIERS.length] ?? MULTIPLIERS[0];

      return {
        left: table,
        right: multiplier,
        answer: table * multiplier,
        table,
      };
    },
    [randomIsMastered, table],
  );

  const handleAnswer = useCallback(
    (record: AnswerRecord) => {
      const finishedAt = Date.now();
      void queueProgressUpdate((current) => {
        const nextStats = { ...current.tableStats };
        const tableId = record.question.table;
        const existing = nextStats[tableId] ?? progress.createEmptyStats(tableId);
        nextStats[tableId] = progress.updateTableStats(existing, record, {
          mode: "random",
          playedAt: finishedAt,
        });

        return {
          ...current,
          tableStats: nextStats,
        };
      }).then((next) => {
        syncDebugCounts(next);
      });
    },
    [queueProgressUpdate, syncDebugCounts],
  );

  const handleComplete = useCallback(
    async (
      summary: {
        correctCount: number;
        questionCount: number;
        durationMs: number;
      },
    ) => {
      const finishedAt = Date.now();
      const nextData = await queueProgressUpdate((current) => {
        const session = {
          id: createSessionId(),
          mode: "tables" as const,
          tables: [table],
          questionCount: summary.questionCount,
          correctCount: summary.correctCount,
          durationMs: summary.durationMs,
          finishedAt,
        };

        return {
          ...current,
          sessions: progress.recordSession(current.sessions, session),
        };
      });

      const stats = progress.normalizeTableStats(
        nextData.tableStats?.[table],
        table,
      );
      setRandomBaseCounts(stats.randomCorrectByMultiplier);
      setRandomDebugCounts(stats.randomCorrectByMultiplier);
      setRandomIsMastered(stats.mastered);
    },
    [queueProgressUpdate, table],
  );

  const useMasteryProgress = !randomIsMastered;
  const questionCount = randomIsMastered
    ? RANDOM_REVIEW_QUESTION_COUNT
    : MULTIPLIERS.length;

  const debugCounts =
    randomDebugCounts && randomDebugCounts.length === MULTIPLIERS.length
      ? randomDebugCounts
      : randomBaseCounts && randomBaseCounts.length === MULTIPLIERS.length
        ? randomBaseCounts
        : Array.from({ length: MULTIPLIERS.length }, () => 0);

  return (
    <div className="space-y-6">
      <QuestionRunner
        title={title}
        titleClassName="text-center"
        questionCount={questionCount}
        buildQuestion={buildQuestion}
        onComplete={handleComplete}
        onAnswer={handleAnswer}
        getProgress={useMasteryProgress ? getRandomProgress : undefined}
        isComplete={useMasteryProgress ? isRandomComplete : undefined}
        questionCountLabel={useMasteryProgress ? randomQuestionLabel : undefined}
        completionHref={`/tables/${table}`}
        completionLabel={`Return to ${formatTableLabel(table)}`}
        restartLabel="Practice again"
      />

      {showDebug ? (
        <Card className="space-y-4 border border-dashed border-slate-200 bg-white/70">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
              Debug
            </p>
            <p className="text-sm text-slate-600">
              Correct tallies by question (mastery counts cap at{" "}
              {RANDOM_MASTERY_REQUIRED}).
            </p>
          </div>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {MULTIPLIERS.map((multiplier) => {
              const count = debugCounts[multiplier] ?? 0;
              const masteryCount = Math.min(count, RANDOM_MASTERY_REQUIRED);
              return (
                <div
                  key={multiplier}
                  className="flex items-center justify-between rounded-2xl bg-slate-50 px-3 py-2 text-xs text-slate-600"
                >
                  <span className="font-semibold text-slate-700">
                    {table} x {multiplier} = {table * multiplier}
                  </span>
                  <span className="tabular-nums text-slate-500">
                    {masteryCount}/{RANDOM_MASTERY_REQUIRED}
                    {count > RANDOM_MASTERY_REQUIRED
                      ? ` (${count} total)`
                      : ""}
                  </span>
                </div>
              );
            })}
          </div>
        </Card>
      ) : null}
    </div>
  );
}
