import Link from "next/link";
import { Panel } from "@/components/ui/Panel";
import type { ReactNode } from "react";

type AuthShellProps = {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
};

export function AuthShell({ title, subtitle, children, footer }: AuthShellProps) {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-14">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_70%_50%_at_50%_0%,rgba(120,76,36,0.18),transparent_70%),radial-gradient(circle_at_20%_20%,rgba(106,168,216,0.05),transparent_28rem),radial-gradient(circle_at_80%_30%,rgba(143,107,181,0.06),transparent_28rem)]"
      />
      <div className="relative w-full max-w-md">
        <Link
          href="/"
          className="mb-8 block text-center font-[family-name:var(--font-display)] text-[11px] uppercase tracking-[0.35em] text-[#c59a5a] transition-colors hover:text-[#e0bf84]"
        >
          Othmar
          <span className="mt-2 block text-[9px] tracking-[0.28em] text-[#8d7f6a]">
            The Unremembered Kingdom
          </span>
        </Link>

        <Panel className="p-7 sm:p-8">
          <p className="font-[family-name:var(--font-display)] text-[10px] uppercase tracking-[0.28em] text-[#a8895a]">
            The Gate
          </p>
          <h1 className="mt-3 font-[family-name:var(--font-display)] text-3xl font-semibold tracking-wide text-[#f3e9d5]">
            {title}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#b8ab96]">{subtitle}</p>
          <div className="my-6 h-px bg-gradient-to-r from-transparent via-[#8a6a3f]/60 to-transparent" />
          <div>{children}</div>
        </Panel>

        <p className="mt-6 text-center text-sm text-[#a89b88]">{footer}</p>
      </div>
    </main>
  );
}