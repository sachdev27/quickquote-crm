import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { toast } from "sonner";
import { canShareFile, downloadFile, sheetToPdf, waChatUrl } from "@/lib/pdf";

type Entry = { version: unknown; file?: File; job: Promise<File> };

// PDF of the sheet inside `host`, built ahead of the click: phones only allow sharing straight from a tap.
export function usePdf(host: RefObject<HTMLElement | null>, name: string, version: unknown) {
  const cache = useRef<Entry | null>(null);
  const [busy, setBusy] = useState(false);

  const build = useCallback(() => {
    const hit = cache.current;
    if (hit && hit.version === version) return hit.job;
    const sheet = host.current?.querySelector<HTMLElement>(".quote-doc");
    if (!sheet) return Promise.reject(new Error("The quotation is still loading"));
    const entry: Entry = { version, job: sheetToPdf(sheet, name) };
    cache.current = entry;
    entry.job.then(
      (f) => (entry.file = f),
      () => (cache.current = null),
    );
    return entry.job;
  }, [host, name, version]);

  useEffect(() => {
    if (!version) return;
    const t = setTimeout(() => void build().catch(() => {}), 700);
    return () => clearTimeout(t);
  }, [version, build]);

  const run = async (fn: (f: File) => unknown) => {
    const hit = cache.current;
    const ready = hit && hit.version === version ? hit.file : undefined;
    try {
      if (ready) return void (await fn(ready));
      setBusy(true);
      await fn(await build());
    } catch (e) {
      const kind = (e as Error).name;
      if (kind === "NotAllowedError") toast.message("PDF is ready. Tap the button once more.");
      else if (kind !== "AbortError") toast.error((e as Error).message || "Could not make the PDF");
    } finally {
      setBusy(false);
    }
  };

  return {
    busy,
    download: () => run(downloadFile),
    // Phones attach the PDF through the share sheet. Computers can't attach to a chat from a web page,
    // so the PDF downloads and the customer's chat opens, ready for the file to be dropped in.
    whatsapp: (phone: string | null | undefined, message: string) => {
      const touch = matchMedia("(pointer: coarse)").matches;
      const tab = touch ? null : window.open("", "_blank"); // inside the click, or it is blocked
      return run(async (file) => {
        if (canShareFile(file)) return navigator.share({ files: [file], text: message });
        downloadFile(file);
        const url = waChatUrl(phone, message);
        if (tab) tab.location.href = url;
        else window.location.href = url;
        toast.success(`${file.name} downloaded. Attach it in the WhatsApp chat.`);
      }).catch(() => tab?.close());
    },
    print: () => {
      if (!matchMedia("(pointer: coarse)").matches) return window.print();
      return void run((file) =>
        canShareFile(file) ? navigator.share({ files: [file] }) : downloadFile(file),
      );
    },
  };
}
