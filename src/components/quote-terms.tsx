import { useState } from "react";
import { X } from "lucide-react";
import { Card, inputCls } from "@/components/qq";

type Term = { id: string; text: string };

// Terms for one quotation: tick from the library, click the words to reword for this quote only, or add new ones.
export function QuoteTerms({
  library,
  selected,
  onSelected,
  edits,
  onEdits,
  extra,
  onExtra,
  children,
}: {
  library: Term[];
  selected: Set<string>;
  onSelected: (s: Set<string>) => void;
  edits: Record<string, string>;
  onEdits: (e: Record<string, string>) => void;
  extra: string[];
  onExtra: (t: string[]) => void;
  children?: React.ReactNode;
}) {
  const [editing, setEditing] = useState("");
  const [draft, setDraft] = useState("");
  const toggle = (id: string) => {
    const n = new Set(selected);
    if (!n.delete(id)) n.add(id);
    onSelected(n);
  };

  const row = (
    key: string,
    on: boolean,
    text: string,
    onTick: () => void,
    onText: (v: string) => void,
    note?: React.ReactNode,
  ) => (
    <li key={key} className="group flex items-start gap-3 py-2">
      <input
        type="checkbox"
        aria-label={text}
        className="mt-1 h-4 w-4 shrink-0 accent-[var(--primary)]"
        checked={on}
        onChange={onTick}
      />
      {editing === key ? (
        <textarea
          autoFocus
          rows={2}
          value={text}
          onChange={(e) => onText(e.target.value)}
          onBlur={() => setEditing("")}
          onKeyDown={(e) => {
            if (e.key === "Escape" || (e.key === "Enter" && !e.shiftKey)) {
              e.preventDefault();
              setEditing("");
            }
          }}
          className={`${inputCls} h-auto py-2 text-sm lg:h-auto`}
        />
      ) : (
        <span className="flex flex-1 flex-wrap items-baseline gap-x-2">
          <button
            type="button"
            title="Click to edit for this quote"
            onClick={() => {
              if (!on) onTick(); // editing a term means using it
              setEditing(key);
            }}
            className={`cursor-text rounded-md px-1.5 text-left text-sm leading-relaxed hover:bg-secondary ${on ? "" : "text-muted-foreground"}`}
          >
            {text}
          </button>
          {note}
        </span>
      )}
    </li>
  );

  return (
    <Card level="quiet" title="Terms & conditions">
      <ul className="divide-y divide-border/60">
        {library.map((t) =>
          row(
            t.id,
            selected.has(t.id),
            edits[t.id] ?? t.text,
            () => toggle(t.id),
            (v) => onEdits({ ...edits, [t.id]: v }),
            edits[t.id] != null && edits[t.id] !== t.text && (
              <button
                type="button"
                className="inline-flex items-center gap-0.5 text-xs text-primary"
                onClick={() => {
                  const { [t.id]: _, ...rest } = edits;
                  onEdits(rest);
                }}
              >
                <X className="h-3 w-3" /> undo edit
              </button>
            ),
          ),
        )}
        {extra.map((t, i) =>
          row(
            `extra-${i}`,
            true,
            t,
            () => onExtra(extra.filter((_, j) => j !== i)),
            (v) => onExtra(extra.map((x, j) => (j === i ? v : x))),
          ),
        )}
      </ul>
      <input
        placeholder="Add a term, press Enter"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && draft.trim()) {
            onExtra([...extra, draft.trim()]);
            setDraft("");
          }
        }}
        className={inputCls}
      />
      {children}
    </Card>
  );
}
