import { cn } from "@/lib/utils";

// One labelled value on a quote line: tiny label above, the unit inside the box. Every field on a line looks
// like this, so the eye reads a row of equal boxes instead of loose inputs and floating units.
export const lineInput =
  "w-full min-w-0 bg-transparent text-right text-base font-medium tabular-nums outline-none lg:text-sm";

export function LineField({
  label,
  unit,
  className,
  children,
}: {
  label: React.ReactNode;
  unit?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <label className={cn("block min-w-0", className)}>
      <span className="mb-1 block truncate text-[11px] font-medium text-muted-foreground">
        {label}
      </span>
      <span className="flex h-11 items-center gap-1.5 rounded-lg border border-input bg-background px-2.5 transition focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 lg:h-9">
        {children}
        {unit && <span className="shrink-0 text-xs text-muted-foreground">{unit}</span>}
      </span>
    </label>
  );
}
