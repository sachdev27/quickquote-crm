import { useQuery } from "@tanstack/react-query";
import { History } from "lucide-react";
import { listAudit } from "@/data/api";

const when = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });

// Change history: what changed, when, and by whom. One line per save.
export function QuoteHistory({ quoteId }: { quoteId: string }) {
  const { data } = useQuery({
    queryKey: ["audit", quoteId],
    queryFn: () => listAudit({ data: { quoteId } }),
  });
  if (!data?.length) return null;
  return (
    <details className="group rounded-2xl border border-border bg-card p-4">
      <summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground">
        <History className="h-4 w-4" /> Change history
        <span className="ml-auto tabular-nums">{data.length}</span>
      </summary>
      <ul className="mt-3 max-h-72 space-y-3 overflow-y-auto pr-1">
        {data.map((a) => (
          <li key={a.id} className="border-l-2 border-primary/30 pl-3 text-sm">
            <p className="text-xs text-muted-foreground">
              {when(a.at)}
              {a.by ? ` · ${a.by}` : ""}
            </p>
            {a.what.split("; ").map((part) => (
              <p key={part} className="leading-snug">
                {part}
              </p>
            ))}
          </li>
        ))}
      </ul>
    </details>
  );
}
