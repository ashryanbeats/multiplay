import {
  MASTERY_WINDOW,
  MULTIPLIERS,
  QUESTIONS_PER_GAME,
  RANDOM_MASTERY_REQUIRED,
  TABLE_ORDER,
  TABLES,
} from "./constants";
import type { AnswerRecord, ProgressData, Settings, SessionRecord, TableStats } from "./types";

const DEFAULT_SETTINGS: Settings = {
  questionsPerGame: QUESTIONS_PER_GAME,
};

const DEFAULT_RANDOM_COUNTS = Array.from(
  { length: MULTIPLIERS.length },
  () => 0,
);

type UpdateContext = {
  mode: "order" | "random" | "skip" | "games";
  playedAt: number;
};

function normalizeNumber(value: unknown, fallback: number): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function normalizeBooleanArray(value: unknown): boolean[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.map((item) => Boolean(item));
}

function normalizeRandomCounts(value: unknown): number[] {
  if (!Array.isArray(value)) {
    return [...DEFAULT_RANDOM_COUNTS];
  }

  return Array.from({ length: DEFAULT_RANDOM_COUNTS.length }, (_, index) => {
    const parsed = Number(value[index]);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      return 0;
    }
    return Math.floor(parsed);
  });
}

export function createEmptyStats(table: number): TableStats {
  return {
    table,
    attempts: 0,
    correct: 0,
    currentStreak: 0,
    bestStreak: 0,
    recentResults: [],
    mastered: false,
    orderPerfect: false,
    skipCompleted: false,
    randomCorrectByMultiplier: [...DEFAULT_RANDOM_COUNTS],
  };
}

export function normalizeTableStats(
  stats: TableStats | undefined,
  table: number,
): TableStats {
  const base = createEmptyStats(table);
  const next: TableStats = {
    ...base,
    attempts: normalizeNumber(stats?.attempts, base.attempts),
    correct: normalizeNumber(stats?.correct, base.correct),
    currentStreak: normalizeNumber(stats?.currentStreak, base.currentStreak),
    bestStreak: normalizeNumber(stats?.bestStreak, base.bestStreak),
    recentResults: normalizeBooleanArray(stats?.recentResults),
    orderPerfect: Boolean(stats?.orderPerfect),
    skipCompleted: Boolean(stats?.skipCompleted),
    randomCorrectByMultiplier: normalizeRandomCounts(
      stats?.randomCorrectByMultiplier,
    ),
    lastPlayedAt:
      typeof stats?.lastPlayedAt === "number" ? stats.lastPlayedAt : undefined,
    mastered: false,
  };

  next.mastered = computeMastery(next);
  return next;
}

export function normalizeProgress(progress: ProgressData): ProgressData {
  const settings = {
    ...DEFAULT_SETTINGS,
    ...(progress?.settings ?? {}),
  };
  const tableStats = TABLES.reduce<Record<number, TableStats>>((acc, table) => {
    acc[table] = normalizeTableStats(progress?.tableStats?.[table], table);
    return acc;
  }, {});
  const sessions = Array.isArray(progress?.sessions) ? progress.sessions : [];

  return {
    settings,
    tableStats,
    sessions,
  };
}

export function createDefaultProgress(): ProgressData {
  const tableStats = TABLES.reduce<Record<number, TableStats>>((acc, table) => {
    acc[table] = createEmptyStats(table);
    return acc;
  }, {});

  return {
    settings: DEFAULT_SETTINGS,
    tableStats,
    sessions: [],
  };
}

function clampRecentResults(results: boolean[]): boolean[] {
  if (results.length <= MASTERY_WINDOW) {
    return results;
  }
  return results.slice(results.length - MASTERY_WINDOW);
}

function computeMastery(stats: TableStats): boolean {
  const skipRequirement = stats.table <= 1 ? true : stats.skipCompleted;
  const orderRequirement = stats.orderPerfect;
  const counts = Array.isArray(stats.randomCorrectByMultiplier)
    ? stats.randomCorrectByMultiplier
    : [];
  const randomRequirement =
    counts.length === MULTIPLIERS.length &&
    counts.every((count) => count >= RANDOM_MASTERY_REQUIRED);
  return skipRequirement && orderRequirement && randomRequirement;
}

function refreshMastery(stats: TableStats): TableStats {
  const mastered = computeMastery(stats);
  if (mastered === stats.mastered) {
    return stats;
  }
  return {
    ...stats,
    mastered,
  };
}

export function updateTableStats(
  stats: TableStats,
  answer: AnswerRecord,
  context: UpdateContext,
): TableStats {
  const wasCorrect = answer.correct;
  const recentResults = clampRecentResults([...stats.recentResults, wasCorrect]);
  const currentStreak = wasCorrect ? stats.currentStreak + 1 : 0;
  const bestStreak = Math.max(stats.bestStreak, currentStreak);

  let randomCorrectByMultiplier = stats.randomCorrectByMultiplier;
  if (context.mode === "random" && wasCorrect) {
    const multiplierIndex = answer.question.right;
    if (
      Number.isInteger(multiplierIndex) &&
      multiplierIndex >= 0 &&
      multiplierIndex < randomCorrectByMultiplier.length
    ) {
      randomCorrectByMultiplier = [...randomCorrectByMultiplier];
      randomCorrectByMultiplier[multiplierIndex] += 1;
    }
  }

  const updated = {
    ...stats,
    attempts: stats.attempts + 1,
    correct: stats.correct + (wasCorrect ? 1 : 0),
    currentStreak,
    bestStreak,
    recentResults,
    randomCorrectByMultiplier,
    lastPlayedAt: context.playedAt,
  };

  return refreshMastery(updated);
}

export function applyOrderPerfect(
  stats: TableStats,
  questionCount: number,
  correctCount: number,
): TableStats {
  if (questionCount === MULTIPLIERS.length && correctCount === questionCount) {
    return refreshMastery({
      ...stats,
      orderPerfect: true,
    });
  }
  return stats;
}

export function applySkipCompleted(stats: TableStats): TableStats {
  if (stats.table <= 1 || stats.skipCompleted) {
    return stats;
  }
  return refreshMastery({
    ...stats,
    skipCompleted: true,
  });
}

export function recordSession(
  sessions: SessionRecord[],
  session: SessionRecord,
  limit = 50,
): SessionRecord[] {
  const next = [session, ...sessions];
  return next.slice(0, limit);
}

export function getNextTable(progress: ProgressData): number | null {
  for (const table of TABLE_ORDER) {
    const stats = normalizeTableStats(progress.tableStats?.[table], table);
    if (!stats.mastered) {
      return table;
    }
  }
  return null;
}

export function isTableAvailable(
  progress: ProgressData,
  table: number,
): boolean {
  const nextTable = getNextTable(progress);
  if (nextTable === null) {
    return true;
  }
  const nextIndex = TABLE_ORDER.indexOf(nextTable);
  const tableIndex = TABLE_ORDER.indexOf(table);
  if (tableIndex === -1) {
    return false;
  }
  return tableIndex <= nextIndex;
}

export function getUnlockedTablesForGames(progress: ProgressData): number[] {
  const unlocked: number[] = [];
  for (const table of TABLE_ORDER) {
    const stats = normalizeTableStats(progress.tableStats?.[table], table);
    if (stats.mastered) {
      unlocked.push(table);
    } else {
      break;
    }
  }
  return unlocked;
}
