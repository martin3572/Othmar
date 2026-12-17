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
    <main className="flex min-h-screen items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <Link href="/" className="mb-6 block text-center text-xs uppercase tracking-[0.28em] text-bronze">
          Othmar - The Unremembered Kingdom
        </Link>
        <Panel className="p-7">
          <h1 className="text-2xl font-semibold text-slate-100">{title}</h1>
          <p className="mt-2 text-sm text-slate-400">{subtitle}</p>
          <div className="mt-7">{children}</div>
        </Panel>
        <p className="mt-5 text-center text-sm text-slate-400">{footer}</p>
      </div>
    </main>
  );
}
