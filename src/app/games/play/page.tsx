import { AppShell } from "@/components/app-shell";
import { GamePlayGate } from "@/components/game-play-gate";
import { TABLES } from "@/lib/constants";

type PageProps = {
  searchParams?: Promise<{
    tables?: string;
  }>;
};

function parseTables(param?: string): number[] {
  if (!param) {
    return [];
  }
  const parsed = param
    .split(",")
    .map((value) => Number(value))
    .filter((value) => Number.isInteger(value) && TABLES.includes(value));

  return Array.from(new Set(parsed));
}

export default async function GamePlayPage({ searchParams }: PageProps) {
  const resolvedSearchParams = await searchParams;
  const tables = parseTables(resolvedSearchParams?.tables);

  return (
    <AppShell
      breadcrumbs={[
        { label: "Home", href: "/" },
        { label: "Games", href: "/games" },
        { label: "Play" },
      ]}
    >
      <GamePlayGate tables={tables} />
    </AppShell>
  );
}
