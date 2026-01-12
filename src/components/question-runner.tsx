"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";

import { Card } from "@/components/card";
import { Keypad } from "@/components/keypad";
import { cn } from "@/lib/utils";
import type { AnswerRecord, Question } from "@/lib/types";

type SessionSummary = {
  correctCount: number;
  questionCount: number;
  durationMs: number;
};

type ProgressInfo = {
  current: number;
  total: number;
  label?: string;
};

type QuestionRunnerProps = {
  title: string;
  titleClassName?: string;
  subtitle?: string;
  questionCount: number;
  buildQuestion: (index: number) => Question;
  onComplete?: (summary: SessionSummary, answers: AnswerRecord[]) => void;
  onAnswer?: (record: AnswerRecord, answers: AnswerRecord[]) => void;
  restartLabel?: string;
  completionHref?: string;
  completionLabel?: string;
  getProgress?: (answers: AnswerRecord[]) => ProgressInfo;
  isComplete?: (answers: AnswerRecord[]) => boolean;
  questionCountLabel?: (currentIndex: number, questionCount: number) => string;
};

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

export function QuestionRunner({
  title,
  titleClassName,
  subtitle,
  questionCount,
  buildQuestion,
  onComplete,
  onAnswer,
  restartLabel = "Play again",
  completionHref,
  completionLabel,
  getProgress,
  isComplete,
  questionCountLabel,
}: QuestionRunnerProps) {
  const maxDigits = 4;
  const [currentIndex, setCurrentIndex] = useState(0);
  const [question, setQuestion] = useState(() => buildQuestion(0));
  const [answer, setAnswer] = useState("");
  const [answers, setAnswers] = useState<AnswerRecord[]>([]);
  const [isFinished, setIsFinished] = useState(false);
  const [isChecking, setIsChecking] = useState(false);
  const [finishedDurationMs, setFinishedDurationMs] = useState<number | null>(null);
  const startTime = useRef(0);
  const questionStart = useRef(0);
  const progress = useMemo(
    () => (getProgress ? getProgress(answers) : null),
    [answers, getProgress],
  );
  const questionLabel = questionCountLabel
    ? questionCountLabel(currentIndex, questionCount)
    : `Question ${currentIndex + 1} of ${questionCount}`;

  const correctCount = useMemo(
    () => answers.filter((item) => item.correct).length,
    [answers],
  );

  const primaryButton =
    "rounded-full bg-slate-900 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400";

  useEffect(() => {
    const now = Date.now();
    startTime.current = now;
    questionStart.current = now;
  }, []);

  function resetSession() {
    setCurrentIndex(0);
    setQuestion(buildQuestion(0));
    setAnswer("");
    setAnswers([]);
    setIsFinished(false);
    setIsChecking(false);
    setFinishedDurationMs(null);
    startTime.current = Date.now();
    questionStart.current = Date.now();
  }

  const handleDigit = useCallback(
    (digit: string) => {
      if (isChecking || isFinished) {
        return;
      }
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
    setAnswer("");
  }, [isChecking, isFinished]);

  const submitAnswer = useCallback(() => {
    if (isFinished || isChecking) {
      return;
    }

    if (answer.trim() === "") {
      return;
    }

    const numeric = Number(answer);
    if (Number.isNaN(numeric)) {
      return;
    }

    setIsChecking(true);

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

    onAnswer?.(record, nextAnswers);
    setAnswers(nextAnswers);

    const delayMs = wasCorrect ? 500 : 900;

    window.setTimeout(() => {
      const isDone = isComplete
        ? isComplete(nextAnswers)
        : nextIndex >= questionCount;
      if (isDone) {
        setIsFinished(true);
        setIsChecking(false);
        const durationMs = Date.now() - startTime.current;
        setFinishedDurationMs(durationMs);
        const totalAsked = nextAnswers.length;
        onComplete?.(
          {
            correctCount: nextAnswers.filter((item) => item.correct).length,
            questionCount: totalAsked,
            durationMs,
          },
          nextAnswers,
        );
        return;
      }

      setCurrentIndex(nextIndex);
      setQuestion(buildQuestion(nextIndex));
      setAnswer("");
      setIsChecking(false);
      questionStart.current = Date.now();
    }, delayMs);
  }, [
    answer,
    answers,
    buildQuestion,
    currentIndex,
    isComplete,
    isChecking,
    isFinished,
    onAnswer,
    onComplete,
    question,
    questionCount,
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

  if (isFinished) {
    const totalAsked = answers.length;
    const accuracy =
      totalAsked > 0
        ? Math.round((correctCount / totalAsked) * 100)
        : 0;
    const durationMs = finishedDurationMs ?? 0;

    return (
      <Card className="flex flex-col gap-6 animate-rise-in">
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-500">
            Nice work
          </p>
          <h1 className="font-display text-3xl text-slate-900">
            You finished the round.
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
              {correctCount}/{totalAsked}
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
          {completionHref ? (
            <Link href={completionHref} className={primaryButton}>
              {completionLabel ?? "Return"}
            </Link>
          ) : (
            <button
              type="button"
              onClick={resetSession}
              className={primaryButton}
            >
              {restartLabel}
            </button>
          )}
        </div>
      </Card>
    );
  }

  return (
    <Card className="flex flex-col gap-6 animate-rise-in">
      <div className="space-y-2">
        {!progress ? (
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">
            {questionLabel}
          </p>
        ) : null}
        <h1
          className={cn("font-display text-3xl text-slate-900", titleClassName)}
        >
          {title}
        </h1>
        {subtitle ? (
          <p className="text-base text-slate-600">{subtitle}</p>
        ) : null}
      </div>

      <div className="rounded-3xl bg-slate-50 px-6 py-8 text-center">
        <p className="font-display text-4xl text-slate-900 sm:text-5xl">
          {question.left} x {question.right} ={" "}
          <span
            className={cn(
              "inline-flex min-w-[3ch] justify-center rounded-2xl border border-dashed border-slate-300 px-3 py-1",
              answer ? "text-slate-900" : "text-slate-400",
            )}
            aria-live="polite"
            aria-label="Your answer"
          >
            {answer || "__"}
          </span>
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex justify-center">
          <Keypad
            onDigit={handleDigit}
            onClear={handleClear}
            disabled={isChecking}
          />
        </div>


      </form>

      <div className="flex flex-col gap-3 rounded-2xl bg-white px-4 py-3 text-sm text-slate-600 shadow-sm ring-1 ring-slate-100 sm:flex-row sm:items-center sm:justify-between">
        {progress ? (
          <div className="w-full space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
              <span>{progress.label ?? "Mastery progress"}</span>
              <span className="text-slate-600">
                {progress.current}/{progress.total}
              </span>
            </div>
            <div
              className="grid w-full gap-1"
              style={{
                gridTemplateColumns: `repeat(${progress.total}, minmax(0, 1fr))`,
              }}
              role="img"
              aria-label={`${progress.current} of ${progress.total} mastery slots filled`}
            >
              {Array.from({ length: progress.total }).map((_, index) => (
                <span
                  key={index}
                  className={cn(
                    "h-2 rounded-full",
                    index < progress.current ? "bg-emerald-400" : "bg-slate-200",
                  )}
                />
              ))}
            </div>
          </div>
        ) : (
          <span>
            Correct so far:{" "}
            <strong className="text-slate-900">{correctCount}</strong>
          </span>
        )}
      </div>
    </Card>
  );
}
