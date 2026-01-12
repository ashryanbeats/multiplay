const TABLE_WORDS = [
  "zeros",
  "ones",
  "twos",
  "threes",
  "fours",
  "fives",
  "sixes",
  "sevens",
  "eights",
  "nines",
  "tens",
  "elevens",
  "twelves",
];

export function formatTableLabel(table: number): string {
  const word = TABLE_WORDS[table];
  if (word) {
    return `${word} table`;
  }
  return `${table}s table`;
}
