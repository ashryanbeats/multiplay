"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";

import { Card } from "@/components/card";
import { Keypad } from "@/components/keypad";
import { MULTIPLIERS } from "@/lib/constants";
import { updateProgress } from "@/lib/db";
import * as progress from "@/lib/progress";
import { formatTableLabel } from "@/lib/table-labels";
import type { AnswerRecord, Question } from "@/lib/types";
import { cn } from "@/lib/utils";

type TableSkipPracticeProps = {
  table: number;
};

type FeedbackState = "idle" | "correct" | "incorrect";

function formatDuration(durationMs: number): string {
  const totalSeconds = Math.max(1, Math.round(durationMs / 1000));
  if (totalSeconds < 60) {
    return `${totalSeconds}s`;
  }
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}m ${seconds}s`;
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

function createSessionId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function TableSkipPractice({ table }: TableSkipPracticeProps) {
  const multipliers = useMemo(() => MULTIPLIERS.slice(1), []);
  const maxValue = table * multipliers[multipliers.length - 1];
  const maxDigits = Math.max(1, String(maxValue).length);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [answer, setAnswer] = useState("");
  const [filledMultiples, setFilledMultiples] = useState<Set<number>>(
    () => new Set(),
  );
  const [feedback, setFeedback] = useState<FeedbackState>("idle");
  const [answers, setAnswers] = useState<AnswerRecord[]>([]);
  const [isFinished, setIsFinished] = useState(false);
  const [isChecking, setIsChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [finishedDurationMs, setFinishedDurationMs] = useState<number | null>(null);
  const startTime = useRef(0);
  const questionStart = useRef(0);

  const currentMultiplier = multipliers[currentIndex] ?? multipliers[0];
  const currentValue = table * currentMultiplier;
  const totalSteps = multipliers.length;

  const numbers = useMemo(() => {
    if (maxValue <= 0) {
      return [];
    }
    return Array.from({ length: maxValue }, (_, index) => index + 1);
  }, [maxValue]);

  const primaryButton =
    "rounded-full bg-slate-900 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400";

  useEffect(() => {
    const now = Date.now();
    startTime.current = now;
    questionStart.current = now;
  }, []);

  const handleDigit = useCallback(
    (digit: string) => {
      if (isChecking || isFinished) {
        return;
      }
      setError(null);
      setAnswer((current) => {
        if (current.length >= maxDigits) {
          return current;
        }
        return `${current}${digit}`;
      });
    },
    [isChecking, isFinished, maxDigits],
  );

  const handleClear = useCallback(() => {
    if (isChecking || isFinished) {
      return;
    }
    setError(null);
    setAnswer("");
  }, [isChecking, isFinished]);

  const submitAnswer = useCallback(() => {
    if (isFinished || isChecking) {
      return;
    }

    if (answer.trim() === "") {
      setError("Tap the keypad to answer.");
      return;
    }

    const numeric = Number(answer);
    if (Number.isNaN(numeric)) {
      setError("Tap the keypad to answer.");
      return;
    }

    setError(null);
    setIsChecking(true);

    const question: Question = {
      left: table,
      right: currentMultiplier,
      answer: currentValue,
      table,
    };
    const wasCorrect = numeric === question.answer;
    const timeMs = Date.now() - questionStart.current;
    const record: AnswerRecord = {
      question,
      userAnswer: numeric,
      correct: wasCorrect,
      timeMs,
    };

    const nextAnswers = [...answers, record];
    const nextIndex = currentIndex + 1;

    setAnswers(nextAnswers);
    setFeedback(wasCorrect ? "correct" : "incorrect");
    setFilledMultiples((current) => {
      const next = new Set(current);
      next.add(currentValue);
      return next;
    });

    const delayMs = wasCorrect ? 500 : 900;

    window.setTimeout(async () => {
      if (nextIndex >= multipliers.length) {
        setIsFinished(true);
        setIsChecking(false);
        const durationMs = Date.now() - startTime.current;
        const finishedAt = Date.now();
        setFinishedDurationMs(durationMs);

        await updateProgress((current) => {
          const nextStats = { ...current.tableStats };

          nextAnswers.forEach((answerRecord) => {
            const tableId = answerRecord.question.table;
            const existing =
              nextStats[tableId] ?? progress.createEmptyStats(tableId);
            nextStats[tableId] = progress.updateTableStats(existing, answerRecord, {
              mode: "skip",
              playedAt: finishedAt,
            });
          });

          const updated = nextStats[table] ?? progress.createEmptyStats(table);
          if (typeof progress.applySkipCompleted === "function") {
            nextStats[table] = progress.applySkipCompleted(updated);
          } else if (table > 1) {
            nextStats[table] = {
              ...updated,
              skipCompleted: true,
            };
          }

          const session = {
            id: createSessionId(),
            mode: "tables" as const,
            tables: [table],
            questionCount: nextAnswers.length,
            correctCount: nextAnswers.filter((item) => item.correct).length,
            durationMs,
            finishedAt,
          };

          return {
            ...current,
            tableStats: nextStats,
            sessions: progress.recordSession(current.sessions, session),
          };
        });
        return;
      }

      setCurrentIndex(nextIndex);
      setAnswer("");
      setFeedback("idle");
      setIsChecking(false);
      questionStart.current = Date.now();
    }, delayMs);
  }, [
    answer,
    answers,
    currentIndex,
    currentMultiplier,
    currentValue,
    isChecking,
    isFinished,
    multipliers,
    table,
  ]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    submitAnswer();
  }

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey) {
        return;
      }
      if (isEditableTarget(event.target)) {
        return;
      }
      const { key } = event;
      if (key === "Enter") {
        event.preventDefault();
        submitAnswer();
        return;
      }
      if (key === "Backspace" || key === "Delete") {
        event.preventDefault();
        handleClear();
        return;
      }
      if (key >= "0" && key <= "9") {
        event.preventDefault();
        handleDigit(key);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleClear, handleDigit, submitAnswer]);

  if (table <= 1) {
    return (
      <Card className="space-y-4 animate-rise-in">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-rose-400">
          Not available
        </p>
        <h1 className="font-display text-3xl text-slate-900">
          Skip counting starts at 2.
        </h1>
        <p className="text-base text-slate-600">
          Try In order or Random for this table.
        </p>
      </Card>
    );
  }

  if (isFinished) {
    const correctCount = answers.filter((item) => item.correct).length;
    const questionCount = answers.length;
    const accuracy =
      questionCount > 0 ? Math.round((correctCount / questionCount) * 100) : 0;
    const durationMs = finishedDurationMs ?? 0;

    return (
      <Card className="flex flex-col gap-6 animate-rise-in">
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-500">
            Nice work
          </p>
          <h1 className="font-display text-3xl text-slate-900">
            You finished skip counting.
          </h1>
          <p className="text-base text-slate-600">
            Keep going to unlock more tables.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl bg-amber-50 px-4 py-3">
            <p className="text-xs font-semibold uppercase text-amber-600">
              Score
            </p>
            <p className="font-display text-2xl text-slate-900">
              {correctCount}/{questionCount}
            </p>
          </div>
          <div className="rounded-2xl bg-sky-50 px-4 py-3">
            <p className="text-xs font-semibold uppercase text-sky-600">
              Accuracy
            </p>
            <p className="font-display text-2xl text-slate-900">{accuracy}%</p>
          </div>
          <div className="rounded-2xl bg-emerald-50 px-4 py-3">
            <p className="text-xs font-semibold uppercase text-emerald-600">
              Time
            </p>
            <p className="font-display text-2xl text-slate-900">
              {formatDuration(durationMs)}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href={`/tables/${table}`} className={primaryButton}>
            Return to {formatTableLabel(table)}
          </Link>
        </div>
      </Card>
    );
  }

  return (
    <Card className="flex flex-col gap-6 animate-rise-in">
      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">
          Step {currentIndex + 1} of {totalSteps}
        </p>
        <h1 className="font-display text-3xl text-slate-900">
          Skip count by {table}s
        </h1>
        <p className="text-base text-slate-600">
          Fill in the multiples from {table} to {table * 12}.
        </p>
      </div>

      <div className="rounded-3xl bg-slate-50 px-6 py-6">
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-slate-500">
          <span>Fill the highlighted square.</span>
          <span>
            {table} x {currentMultiplier} ={" "}
            <span
              className={cn(
                "inline-flex min-w-[3ch] justify-center rounded-xl border border-dashed border-slate-300 px-2 py-0.5",
                answer ? "text-slate-900" : "text-slate-400",
              )}
            >
              {answer || "__"}
            </span>
          </span>
        </div>

        <div className="mt-4 overflow-x-auto">
          <div className="grid min-w-[520px] grid-cols-10 gap-2">
            {numbers.map((value) => {
              const isMultiple = value % table === 0;
              const isFilled = filledMultiples.has(value);
              const isCurrent = value === currentValue && !isFinished;
              const showAnswer = isCurrent && answer && !isFilled;

              return (
                <div
                  key={value}
                  className={cn(
                    "flex h-10 items-center justify-center rounded-xl border text-xs font-semibold sm:h-11 sm:text-sm",
                    isMultiple
                      ? "border-amber-200 bg-amber-50 text-amber-700"
                      : "border-slate-200 bg-white text-slate-400",
                    isFilled ? "border-slate-200 bg-white text-slate-900" : null,
                    isCurrent && !isFilled
                      ? "ring-2 ring-amber-300"
                      : null,
                  )}
                >
                  {isMultiple
                    ? isFilled
                      ? value
                      : showAnswer
                        ? answer
                        : "__"
                    : value}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {error ? <p className="text-sm text-rose-500">{error}</p> : null}

        <div className="flex justify-center">
          <Keypad
            onDigit={handleDigit}
            onClear={handleClear}
            disabled={isChecking}
            size="compact"
          />
        </div>

        <p
          aria-live="polite"
          className={cn(
            "text-sm font-semibold",
            feedback === "idle" ? "text-slate-400" : null,
            feedback === "correct" ? "text-emerald-600" : null,
            feedback === "incorrect" ? "text-rose-500" : null,
          )}
        >
          {feedback === "correct" && "Correct! Nice job."}
          {feedback === "incorrect" && `Close. It is ${currentValue}.`}
        </p>
      </form>

      <div className="flex items-center justify-between rounded-2xl bg-white px-4 py-3 text-sm text-slate-600 shadow-sm ring-1 ring-slate-100">
        <span>
          Correct so far:{" "}
          <strong className="text-slate-900">
            {answers.filter((item) => item.correct).length}
          </strong>
        </span>
      </div>
    </Card>
  );
}
