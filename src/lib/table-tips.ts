export function getTableTip(table: number): string {
  switch (table) {
    case 0:
      return "Any number times 0 is 0.";
    case 1:
      return "Any number times 1 stays the same.";
    case 2:
      return "Doubling helps.";
    case 5:
      return "Answers end in 0 or 5.";
    case 9:
      return "Digits add to 9 (up to 9 x 10).";
    case 10:
      return "Add a zero at the end.";
    case 11:
      return "11 x 1-9 repeats the digit.";
    case 12:
      return "Think 10 plus 2 more groups.";
    default:
      return `Count by ${table}s to spot the pattern.`;
  }
}
