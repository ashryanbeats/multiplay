export type Mode = "games" | "tables";

export type PracticeMode = "order" | "random" | "skip";

export type TablePracticeMode = Exclude<PracticeMode, "skip">;

export type Question = {
  left: number;
  right: number;
  answer: number;
  table: number;
};

export type AnswerRecord = {
  question: Question;
  userAnswer: number | null;
  correct: boolean;
  timeMs: number;
};

export type SessionRecord = {
  id: string;
  mode: Mode;
  tables: number[];
  questionCount: number;
  correctCount: number;
  durationMs: number;
  finishedAt: number;
};

export type TableStats = {
  table: number;
  attempts: number;
  correct: number;
  currentStreak: number;
  bestStreak: number;
  recentResults: boolean[];
  mastered: boolean;
  orderPerfect: boolean;
  skipCompleted: boolean;
  randomCorrectByMultiplier: number[];
  lastPlayedAt?: number;
};

export type Settings = {
  questionsPerGame: number;
};

export type ProgressData = {
  settings: Settings;
  tableStats: Record<number, TableStats>;
  sessions: SessionRecord[];
};
