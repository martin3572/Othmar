import { Panel } from "@/components/ui/Panel";

export function PlaceholderPanel({ title }: { title: string }) {
  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-[0.22em] text-bronze">Game module</p>
        <h1 className="mt-1 text-3xl font-semibold text-slate-100">{title}</h1>
      </div>
      <Panel className="p-8">
        <p className="text-lg font-medium text-slate-200">Coming soon</p>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-400">
          This section is a placeholder in the current skeleton. Game mechanics will be added here later.
        </p>
      </Panel>
    </div>
  );
}
