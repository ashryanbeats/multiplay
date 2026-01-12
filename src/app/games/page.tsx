import { AppShell } from "@/components/app-shell";
import { GameSetup } from "@/components/game-setup";

export default function GamesPage() {
  return (
    <AppShell
      breadcrumbs={[
        { label: "Games" },
      ]}
    >
      <GameSetup />
    </AppShell>
  );
}
