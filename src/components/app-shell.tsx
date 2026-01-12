import Link from "next/link";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

type BreadcrumbItem = {
  label: string;
  href?: string;
};

type AppShellProps = {
  children: ReactNode;
  title?: string;
  breadcrumbs?: BreadcrumbItem[];
};

export function AppShell({
  children,
  title = "Multiplay",
  breadcrumbs = [],
}: AppShellProps) {
  return (
    <div className="relative min-h-screen min-h-[100dvh] overflow-hidden bg-gradient-to-br from-amber-50 via-sky-50 to-rose-50 text-slate-900">
      <div className="pointer-events-none absolute -top-32 right-[-10%] h-[22rem] w-[22rem] rounded-full bg-[radial-gradient(circle,rgba(250,204,21,0.35),rgba(250,204,21,0))]" />
      <div className="pointer-events-none absolute -bottom-40 left-[-10%] h-[28rem] w-[28rem] rounded-full bg-[radial-gradient(circle,rgba(34,211,238,0.28),rgba(34,211,238,0))]" />
      <div className="relative mx-auto flex min-h-screen min-h-[100dvh] w-full max-w-5xl flex-col px-6 py-8 md:px-10">
        <header className="flex flex-col gap-2">
          <Link
            href="/"
            className="mx-auto rounded-full bg-white/80 px-8 py-4 text-sm font-semibold text-slate-700 shadow-sm ring-1 ring-white/70 backdrop-blur"
          >
            <h1 className="font-display text-3xl font-semibold text-transparent sm:text-4xl md:text-5xl bg-gradient-to-r from-amber-500 via-sky-500 to-rose-500 bg-clip-text">
              {title}
            </h1>
          </Link>
          {breadcrumbs.length ? (
            <nav aria-label="Breadcrumb" className="w-full pl-1">
              <ol className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
                {breadcrumbs.map((item, index) => {
                  const isLast = index === breadcrumbs.length - 1;
                  const content = item.href && !isLast ? (
                    <Link
                      href={item.href}
                      className="transition hover:text-slate-600"
                    >
                      {item.label}
                    </Link>
                  ) : (
                    <span className={cn(isLast ? "text-slate-600" : null)}>
                      {item.label}
                    </span>
                  );

                  return (
                    <li key={`${item.label}-${index}`} className="flex items-center gap-2">
                      {content}
                      {!isLast ? (
                        <span className="text-slate-300">/</span>
                      ) : null}
                    </li>
                  );
                })}
              </ol>
            </nav>
          ) : null}
        </header>
        <main className="flex flex-1 flex-col py-10">{children}</main>
      </div>
    </div>
  );
}
