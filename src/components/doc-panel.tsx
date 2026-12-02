import { Download, MessageCircle, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { fmtMoney } from "@/lib/quote";
import type { usePdf } from "@/hooks/use-quote-pdf";

// Left panel of a quotation or tax invoice page: who and how much, send / download / print, then page extras.
export const toolCls = "h-11 flex-col gap-1 rounded-xl text-xs font-medium lg:h-14";

export function DocPanel({
  customer,
  badge,
  total,
  pdf,
  onSend,
  third,
  children,
}: {
  customer: string;
  badge: React.ReactNode;
  total: number;
  pdf: ReturnType<typeof usePdf>;
  onSend: () => void;
  third: React.ReactNode; // third button next to Download and Print
  children: React.ReactNode;
}) {
  return (
    <section className="no-print space-y-5 rounded-2xl border border-border bg-card p-5 lg:col-start-1 lg:row-start-1">
      <div>
        <div className="flex items-center justify-between gap-3">
          <p className="truncate text-sm text-muted-foreground">{customer}</p>
          {badge}
        </div>
        <p className="mt-1 font-display text-3xl font-semibold tracking-tight tabular-nums">
          {fmtMoney(total)}
        </p>
      </div>
      <div className="space-y-2">
        <Button
          className="h-12 w-full rounded-xl text-sm font-semibold"
          onClick={onSend}
          disabled={pdf.busy}
        >
          <MessageCircle className="mr-2 h-4 w-4" />
          {pdf.busy ? "Preparing PDF…" : "Send PDF on WhatsApp"}
        </Button>
        <div className="grid grid-cols-3 gap-2">
          <Button variant="outline" className={toolCls} onClick={() => void pdf.download()}>
            <Download className="h-4 w-4" /> Download
          </Button>
          <Button variant="outline" className={toolCls} onClick={() => pdf.print()}>
            <Printer className="h-4 w-4" /> Print
          </Button>
          {third}
        </div>
      </div>
      {children}
    </section>
  );
}
