"use client";

import { useCallback } from "react";

import { QuestionRunner } from "@/components/question-runner";
import { MULTIPLIERS } from "@/lib/constants";
import { updateProgress } from "@/lib/db";
import { buildTableQuestion } from "@/lib/questions";
import * as progress from "@/lib/progress";
import { formatTableLabel } from "@/lib/table-labels";
import type { AnswerRecord } from "@/lib/types";

type TableOrderPracticeProps = {
  table: number;
  title: string;
};

function createSessionId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function TableOrderPractice({ table, title }: TableOrderPracticeProps) {
  const questionCount = MULTIPLIERS.length;

  const buildQuestion = useCallback(
    (index: number) => buildTableQuestion(table, index, "order"),
    [table],
  );

  const handleComplete = useCallback(
    async (
      summary: {
        correctCount: number;
        questionCount: number;
        durationMs: number;
      },
      answers: AnswerRecord[],
    ) => {
      const finishedAt = Date.now();
      await updateProgress((current) => {
        const nextStats = { ...current.tableStats };

        answers.forEach((answer) => {
          const tableId = answer.question.table;
          const existing = nextStats[tableId] ?? progress.createEmptyStats(tableId);
          nextStats[tableId] = progress.updateTableStats(existing, answer, {
            mode: "order",
            playedAt: finishedAt,
          });
        });

        const existing = nextStats[table] ?? progress.createEmptyStats(table);
        if (typeof progress.applyOrderPerfect === "function") {
          nextStats[table] = progress.applyOrderPerfect(
            existing,
            summary.questionCount,
            summary.correctCount,
          );
        } else if (
          summary.questionCount === MULTIPLIERS.length &&
          summary.correctCount === summary.questionCount
        ) {
          nextStats[table] = {
            ...existing,
            orderPerfect: true,
          };
        }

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
          tableStats: nextStats,
          sessions: progress.recordSession(current.sessions, session),
        };
      });
    },
    [table],
  );

  return (
    <QuestionRunner
      title={title}
      titleClassName="text-center"
      subtitle="Go in order from 0 to 12."
      questionCount={questionCount}
      buildQuestion={buildQuestion}
      onComplete={handleComplete}
      completionHref={`/tables/${table}`}
      completionLabel={`Return to ${formatTableLabel(table)}`}
      restartLabel="Practice again"
    />
  );
}
