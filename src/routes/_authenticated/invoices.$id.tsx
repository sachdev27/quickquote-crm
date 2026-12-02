import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef } from "react";
import { FileText, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PageShell } from "@/components/bottom-nav";
import { Card } from "@/components/qq";
import { DocPanel, toolCls } from "@/components/doc-panel";
import { usePdf } from "@/hooks/use-quote-pdf";
import { Button } from "@/components/ui/button";
import { QuoteDocument } from "@/components/quote-document";
import { deleteInvoice, getInvoice } from "@/data/api";
import { fmtDate } from "@/lib/quote-doc";
import { computeTotals, fmtMoney } from "@/lib/quote";

export const Route = createFileRoute("/_authenticated/invoices/$id")({
  head: () => ({ meta: [{ title: "Tax invoice — Tarko CRM" }] }),
  component: InvoicePage,
});

function InvoicePage() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { data, error } = useQuery({
    queryKey: ["invoice", id],
    queryFn: () => getInvoice({ data: { id } }),
  });
  const sheet = useRef<HTMLDivElement>(null);
  const pdf = usePdf(sheet, data?.invoice.invoice_no ?? "invoice", data);

  if (error)
    return (
      <PageShell title="Tax invoice" back="/invoices">
        <p className="text-destructive">{(error as Error).message}</p>
      </PageShell>
    );
  if (!data)
    return (
      <PageShell title="Tax invoice" back="/invoices">
        <div className="h-96 animate-pulse rounded-2xl bg-secondary" />
      </PageShell>
    );

  const { invoice: inv, brand, lines, quoteNo } = data;
  const total = computeTotals(lines, inv.extra_charges, {
    inclusive: false,
    igst: !!inv.igst,
  }).total;
  const doc = {
    quote: {
      quote_no: inv.invoice_no,
      quote_date: inv.invoice_date,
      igst: inv.igst,
      extra_charges: inv.extra_charges,
      terms: inv.terms,
      notes: inv.notes,
    },
    brand,
    customer: inv.buyer_name
      ? {
          name: inv.buyer_name,
          address: inv.buyer_address,
          phone: inv.buyer_phone,
          gstin: inv.buyer_gstin,
          // the rest of the buyer block, so the invoice prints the same particulars as the quotation
          ...(JSON.parse(inv.buyer_more ?? "{}") as Record<string, string | null>),
        }
      : null,
    lines,
  };

  const send = () =>
    void pdf.whatsapp(
      inv.buyer_phone,
      `Tax invoice ${inv.invoice_no} dated ${fmtDate(inv.invoice_date)}, total ${fmtMoney(total)} incl. GST.${brand ? ` ${brand.name}` : ""}`,
    );
  async function remove() {
    if (!confirm(`Delete tax invoice ${inv.invoice_no}? This is recorded in the deletion log.`))
      return;
    try {
      await deleteInvoice({ data: { id } });
      for (const k of [["invoices"], ["quote", inv.quote_id], ["audit", inv.quote_id]])
        void qc.invalidateQueries({ queryKey: k });
      navigate({ to: "/invoices" });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not delete");
    }
  }

  return (
    <PageShell title={inv.invoice_no} wide back="/invoices">
      {/* Same layout as the quotation page: actions on the left, the same sheet on the right. */}
      <div className="mx-auto grid max-w-md gap-4 md:max-w-5xl lg:max-w-none lg:grid-cols-[22rem_minmax(0,1fr)] lg:grid-rows-[auto_1fr] lg:items-start lg:gap-x-6">
        <DocPanel
          customer={inv.buyer_name ?? "Walk-in customer"}
          badge={
            <span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-semibold">
              Tax invoice
            </span>
          }
          total={total}
          pdf={pdf}
          onSend={send}
          third={
            <Button asChild variant="outline" className={toolCls}>
              <Link to="/quotes/$id" params={{ id: inv.quote_id }}>
                <FileText className="h-4 w-4" /> Quotation
              </Link>
            </Button>
          }
        >
          <div className="flex items-center justify-between border-t border-border pt-4 text-sm font-medium">
            <span className="text-muted-foreground">{fmtDate(inv.invoice_date)}</span>
            <button
              type="button"
              onClick={() => void remove()}
              className="inline-flex items-center gap-1.5 text-muted-foreground hover:text-destructive"
            >
              <Trash2 className="h-4 w-4" /> Delete
            </button>
          </div>
        </DocPanel>
        <div ref={sheet} className="min-w-0 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <QuoteDocument data={doc} invoice={{ quoteNo }} />
        </div>
        <div className="no-print lg:col-start-1 lg:row-start-2">
          <Card title="Invoice">
            <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
              {quoteNo && (
                <>
                  <dt className="text-muted-foreground">Quotation</dt>
                  <dd>{quoteNo}</dd>
                </>
              )}
              {inv.created_by && (
                <>
                  <dt className="text-muted-foreground">Issued by</dt>
                  <dd className="truncate">{inv.created_by}</dd>
                </>
              )}
            </dl>
            <p className="text-xs text-muted-foreground">
              A snapshot taken when issued. Changing the quotation later does not change it.
            </p>
          </Card>
        </div>
      </div>
    </PageShell>
  );
}
