import { MULTIPLIERS } from "./constants";
import type { Question, TablePracticeMode } from "./types";

function randomItem<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

export function buildGameQuestion(tables: number[]): Question {
  const table = randomItem(tables);
  const right = randomItem(MULTIPLIERS);

  return {
    left: table,
    right,
    answer: table * right,
    table,
  };
}

export function buildTableQuestion(
  table: number,
  index: number,
  mode: TablePracticeMode,
): Question {
  const right =
    mode === "order"
      ? MULTIPLIERS[index % MULTIPLIERS.length]
      : randomItem(MULTIPLIERS);

  return {
    left: table,
    right,
    answer: table * right,
    table,
  };
}
