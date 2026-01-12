import { cn } from "@/lib/utils";

type KeypadProps = {
  onDigit: (digit: string) => void;
  onClear: () => void;
  disabled?: boolean;
  size?: "default" | "compact";
  className?: string;
  clearLabel?: string;
  submitLabel?: string;
};

const DIGIT_ROWS = [
  ["1", "2", "3"],
  ["4", "5", "6"],
  ["7", "8", "9"],
  ["0", "Clear", "Check"],
];

export function Keypad({
  onDigit,
  onClear,
  disabled = false,
  size = "default",
  className,
  clearLabel = "Clear",
  submitLabel = "Check",
}: KeypadProps) {
  const buttonSize =
    size === "compact" ? "h-12 text-base sm:h-14" : "h-14 text-lg";
  const buttonBase =
    "rounded-2xl border border-slate-200 bg-white font-semibold text-slate-900 shadow-sm transition hover:-translate-y-0.5 hover:border-slate-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-200 disabled:cursor-not-allowed disabled:opacity-60";
  const keypadButton = cn(buttonBase, buttonSize);

  const submitSize = size === "compact" ? "h-12 text-base sm:h-14" : "h-14 text-base";
  const submitButton = cn(
    "w-full rounded-full bg-slate-900 px-0 py-0 font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 disabled:cursor-not-allowed disabled:opacity-60",
    submitSize,
  );

  return (
    <div className={cn("grid w-full max-w-xs grid-cols-3 gap-3", className)}>
      {DIGIT_ROWS.map((row) =>
        row.map((key) => {
          if (key === "Clear") {
            return (
              <button
                key={key}
                type="button"
                onClick={onClear}
                className={keypadButton}
                disabled={disabled}
              >
                {clearLabel}
              </button>
            );
          }

          if (key === "Check") {
            return (
              <button
                key={key}
                type="submit"
                className={submitButton}
                disabled={disabled}
              >
                {submitLabel}
              </button>
            );
          }

          return (
            <button
              key={key}
              type="button"
              onClick={() => onDigit(key)}
              className={keypadButton}
              disabled={disabled}
            >
              {key}
            </button>
          );
        }),
      )}
    </div>
  );
}
