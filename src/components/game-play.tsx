"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import { QuestionRunner } from "@/components/question-runner";
import { QUESTIONS_PER_GAME, TABLE_ORDER } from "@/lib/constants";
import { getProgress, updateProgress } from "@/lib/db";
import { buildGameQuestion } from "@/lib/questions";
import { createEmptyStats, recordSession, updateTableStats } from "@/lib/progress";
import type { AnswerRecord } from "@/lib/types";

type GamePlayProps = {
  tables: number[];
};

function createSessionId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function GamePlay({ tables }: GamePlayProps) {
  const [questionCount, setQuestionCount] = useState(QUESTIONS_PER_GAME);
  const safeTables = useMemo(
    () => (tables.length > 0 ? tables : [TABLE_ORDER[0]]),
    [tables],
  );

  useEffect(() => {
    getProgress().then((progress) => {
      if (progress.settings.questionsPerGame) {
        setQuestionCount(progress.settings.questionsPerGame);
      }
    });
  }, []);

  const buildQuestion = useCallback(
    (index: number) => {
      void index;
      return buildGameQuestion(safeTables);
    },
    [safeTables],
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
          const table = answer.question.table;
          const existing = nextStats[table] ?? createEmptyStats(table);
          nextStats[table] = updateTableStats(
            existing,
            answer,
            {
              mode: "games",
              playedAt: finishedAt,
            },
          );
        });

        const session = {
          id: createSessionId(),
          mode: "games" as const,
          tables: safeTables,
          questionCount: summary.questionCount,
          correctCount: summary.correctCount,
          durationMs: summary.durationMs,
          finishedAt,
        };

        return {
          ...current,
          tableStats: nextStats,
          sessions: recordSession(current.sessions, session),
        };
      });
    },
    [safeTables],
  );

  return (
    <QuestionRunner
      title="Game time"
      subtitle={`Answer ${questionCount} random questions.`}
      questionCount={questionCount}
      buildQuestion={buildQuestion}
      onComplete={handleComplete}
    />
  );
}
