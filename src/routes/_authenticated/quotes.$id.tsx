import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Download, FileText, MessageCircle, Pencil, Printer, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PageShell } from "@/components/bottom-nav";
import { Card, StatusPill, inputCls } from "@/components/qq";
import { Button } from "@/components/ui/button";
import { QuoteDocument } from "@/components/quote-document";
import { ActivityPanel } from "@/components/activity-panel";
import { QuoteHistory } from "@/components/quote-history";
import {
  createInvoiceFromQuote,
  deleteQuote,
  getQuote,
  listCustomers,
  setQuoteCustomer,
  setQuoteStatus,
} from "@/data/api";
import { CustomerDialog } from "@/components/customer-dialog";
import { usePdf } from "@/hooks/use-quote-pdf";
import { fmtDate, fullAddress } from "@/lib/quote-doc";
import { STATUS_LABELS, computeTotals, fmtMoney } from "@/lib/quote";

export const Route = createFileRoute("/_authenticated/quotes/$id")({
  validateSearch: (s: Record<string, unknown>): { print?: string; share?: string } => ({
    ...(s["print"] != null ? { print: String(s["print"]) } : {}),
    ...(s["share"] != null ? { share: String(s["share"]) } : {}),
  }),
  head: () => ({ meta: [{ title: "Quote — Tarko CRM" }] }),
  component: QuoteView,
});

function QuoteView() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { data, error } = useQuery({
    queryKey: ["quote", id],
    queryFn: () => getQuote({ data: { id } }),
  });
  const sheet = useRef<HTMLDivElement>(null);
  const pdf = usePdf(sheet, data?.quote.quote_no ?? "quote", data);
  // ?print=1 (AI Quote > Create quote + PDF) downloads the PDF; ?share=1 (Save & WhatsApp) offers it.
  const { print: wantPdf, share: wantShare } = Route.useSearch();
  useEffect(() => {
    if (!data || (!wantPdf && !wantShare)) return;
    void navigate({ to: ".", search: {}, replace: true });
    if (wantPdf) setTimeout(() => void pdf.download(), 700);
    else
      toast.message("Quote saved", {
        duration: 15_000,
        action: { label: "Send PDF on WhatsApp", onClick: () => void send() },
      });
  }, [wantPdf, wantShare, !!data]); // eslint-disable-line react-hooks/exhaustive-deps

  if (error)
    return (
      <PageShell title="Quote" back="/dashboard">
        <p className="text-destructive">{(error as Error).message}</p>
      </PageShell>
    );
  if (!data)
    return (
      <PageShell title="Quote" back="/dashboard">
        <div className="h-96 animate-pulse rounded-2xl bg-secondary" />
      </PageShell>
    );

  const { quote: q, brand, customer, lines } = data;
  const igst = !!q.igst;
  const t = computeTotals(lines, q.extra_charges, { inclusive: false, igst });

  const setStatus = async (status: string) => {
    try {
      await setQuoteStatus({ data: { id, status: status as "draft" } });
      qc.invalidateQueries({ queryKey: ["quote", id] });
      qc.invalidateQueries({ queryKey: ["quotes"] });
      qc.invalidateQueries({ queryKey: ["activities", id] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed");
    }
  };
  const remove = async () => {
    if (!confirm(`Delete ${q.quote_no}?`)) return;
    try {
      await deleteQuote({ data: { id } });
      qc.invalidateQueries({ queryKey: ["quotes"] });
      navigate({ to: "/dashboard" });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not delete");
    }
  };
  const issueInvoice = async () => {
    if (!confirm(`Create a tax invoice from ${q.quote_no}? The quotation will move to Won.`))
      return;
    try {
      const r = await createInvoiceFromQuote({ data: { quoteId: id } });
      for (const k of [["quote", id], ["quotes"], ["audit", id], ["invoices"], ["activities", id]])
        qc.invalidateQueries({ queryKey: k });
      navigate({ to: "/invoices/$id", params: { id: r.id } });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not create the invoice");
    }
  };
  async function send() {
    const message = `Quotation ${q.quote_no} dated ${fmtDate(q.quote_date)}, total ${fmtMoney(t.total)} incl. GST.${brand ? ` ${brand.name}` : ""}`;
    if (q.stage === "draft") void setStatus("sent");
    await pdf.whatsapp(customer?.phone, message);
  }
  const tool = "h-11 flex-col gap-1 rounded-xl text-xs font-medium lg:h-14";

  return (
    <PageShell title={q.quote_no} wide back="/dashboard">
      {/* Desktop: actions, activity and history on the left, the document preview on the right. */}
      <div className="mx-auto grid max-w-md gap-4 md:max-w-5xl lg:max-w-none lg:grid-cols-[22rem_minmax(0,1fr)] lg:grid-rows-[auto_1fr] lg:items-start lg:gap-x-6">
        <section className="no-print space-y-5 rounded-2xl border border-border bg-card p-5 lg:col-start-1 lg:row-start-1">
          <div>
            <div className="flex items-center justify-between gap-3">
              <p className="truncate text-sm text-muted-foreground">
                {customer?.name ?? "Walk-in customer"}
              </p>
              <StatusPill status={q.stage} label={STATUS_LABELS[q.stage] ?? q.stage} />
            </div>
            <p className="mt-1 font-display text-3xl font-semibold tracking-tight tabular-nums">
              {fmtMoney(t.total)}
            </p>
          </div>
          <div className="space-y-2">
            <Button
              className="h-12 w-full rounded-xl text-sm font-semibold"
              onClick={() => void send()}
              disabled={pdf.busy}
            >
              <MessageCircle className="mr-2 h-4 w-4" />
              {pdf.busy ? "Preparing PDF…" : "Send PDF on WhatsApp"}
            </Button>
            <div className="grid grid-cols-3 gap-2">
              <Button variant="outline" className={tool} onClick={() => void pdf.download()}>
                <Download className="h-4 w-4" /> Download
              </Button>
              <Button variant="outline" className={tool} onClick={() => pdf.print()}>
                <Printer className="h-4 w-4" /> Print
              </Button>
              <Button asChild variant="outline" className={tool}>
                <Link
                  to="/new-quote"
                  search={{ edit: id }}
                  onClick={(e) => {
                    if (
                      data.invoice &&
                      !confirm(
                        `Tax invoice ${data.invoice.invoice_no} was already issued. Editing the quotation will not change it. Continue?`,
                      )
                    )
                      e.preventDefault();
                  }}
                >
                  <Pencil className="h-4 w-4" /> Edit
                </Link>
              </Button>
            </div>
          </div>
          <div
            role="radiogroup"
            aria-label="Stage"
            className="grid grid-cols-5 rounded-xl bg-secondary p-1"
          >
            {Object.entries(STATUS_LABELS).map(([value, label]) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={q.stage === value}
                onClick={() => void setStatus(value)}
                className={`truncate rounded-lg py-2 text-[11px] font-medium transition-colors ${
                  q.stage === value
                    ? "bg-card text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {value === "negotiation" ? "Talks" : label}
              </button>
            ))}
          </div>
          <div className="flex items-center justify-between border-t border-border pt-4 text-sm font-medium">
            {data.invoice ? (
              <Link
                to="/invoices/$id"
                params={{ id: data.invoice.id }}
                className="inline-flex items-center gap-2 text-primary"
              >
                <FileText className="h-4 w-4" /> Invoice {data.invoice.invoice_no}
              </Link>
            ) : (
              <button
                type="button"
                onClick={issueInvoice}
                className="inline-flex items-center gap-2 text-primary"
              >
                <FileText className="h-4 w-4" /> Create tax invoice
              </button>
            )}
            <button
              type="button"
              onClick={remove}
              className="inline-flex items-center gap-1.5 text-muted-foreground hover:text-destructive"
            >
              <Trash2 className="h-4 w-4" /> Delete
            </button>
          </div>
        </section>
        <div ref={sheet} className="min-w-0 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <QuoteDocument data={data} />
        </div>
        <div className="no-print space-y-4 lg:col-start-1 lg:row-start-2">
          <QuoteCustomer quoteId={id} customer={customer} />
          <ActivityPanel target={{ quoteId: id }} phone={customer?.phone ?? null} />
          <QuoteHistory quoteId={id} />
        </div>
      </div>
    </PageShell>
  );
}

type Cust = NonNullable<Awaited<ReturnType<typeof getQuote>>["customer"]>;

// The quotation's customer: see the full record, edit it, or switch to / create another customer.
function QuoteCustomer({ quoteId, customer }: { quoteId: string; customer: Cust | null }) {
  const qc = useQueryClient();
  const { data: all } = useQuery({
    queryKey: ["customers"],
    queryFn: () => listCustomers(),
    staleTime: 60_000,
  });
  const [dlg, setDlg] = useState<null | "edit" | "new">(null);
  const [switching, setSwitching] = useState(false);
  const full = customer as (Cust & Record<string, string | null>) | null;
  // fields still empty on this customer: a nudge to complete the record
  const missing = full
    ? (["phone", "gstin", "address", "email"] as const).filter((k) => !full[k])
    : [];

  async function pick(id: string) {
    try {
      await setQuoteCustomer({ data: { quoteId, customerId: id || null } });
      for (const k of [["quote", quoteId], ["quotes"], ["audit", quoteId]])
        qc.invalidateQueries({ queryKey: k });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not change customer");
    }
  }
  const line = (v?: string | null) => (v ? <p className="truncate text-sm">{v}</p> : null);

  return (
    <Card
      title="Customer"
      aside={
        <button
          type="button"
          className="text-xs font-semibold text-primary"
          onClick={() => setDlg(customer ? "edit" : "new")}
        >
          {customer ? "Edit details" : "+ Add customer"}
        </button>
      }
    >
      {customer ? (
        <div className="space-y-0.5">
          <p className="font-semibold">{customer.name}</p>
          {line(full?.["contact_person"] && `Attn: ${full["contact_person"]}`)}
          {line(customer.phone)}
          {line(full?.["email"])}
          {line(customer.gstin && `GSTIN ${customer.gstin}`)}
          {customer.address && (
            <p className="whitespace-pre-line text-sm text-muted-foreground">
              {fullAddress(full!)}
            </p>
          )}
          {missing.length > 0 && (
            <button
              type="button"
              className="mt-1 text-xs text-amber-700 hover:underline"
              onClick={() => setDlg("edit")}
            >
              Missing: {missing.join(", ")}. Complete the record →
            </button>
          )}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">
          No customer on this quotation (walk-in). Add one, or pick an existing one below.
        </p>
      )}
      {customer && !switching ? (
        <button
          type="button"
          className="text-xs font-medium text-muted-foreground hover:text-foreground"
          onClick={() => setSwitching(true)}
        >
          Change customer
        </button>
      ) : (
        <select
          aria-label="Change customer"
          value={customer?.id ?? ""}
          onChange={(e) => (e.target.value === "__new" ? setDlg("new") : pick(e.target.value))}
          className={`${inputCls} h-10 text-sm`}
        >
          <option value="">
            {customer ? "Remove customer (walk-in)" : "Pick an existing customer…"}
          </option>
          {all?.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
              {c.phone ? ` · ${c.phone}` : ""}
            </option>
          ))}
          <option value="__new">+ New customer…</option>
        </select>
      )}
      <CustomerDialog
        open={!!dlg}
        onOpenChange={(o) => !o && setDlg(null)}
        customer={
          dlg === "edit" ? (all?.find((c) => c.id === customer?.id) ?? (customer as never)) : null
        }
        quoteId={quoteId}
      />
    </Card>
  );
}
