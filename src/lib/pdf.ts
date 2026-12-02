// Turns the on-screen A4 sheet into a PDF file. The same bytes are downloaded, shared on WhatsApp and
// printed from phones, so every device gets the identical page (mobile browsers print CSS differently).

const A4 = { w: 210, h: 297, margin: 10 }; // mm

// Page slices [start, end] of a sheet `total` tall, cutting only at row/section bottoms (`safe`).
export function pageSlices(
  total: number,
  first: number,
  next: number,
  safe: number[],
): [number, number][] {
  const out: [number, number][] = [];
  let start = 0;
  while (total - start > (out.length ? next : first) + 1) {
    const limit = start + (out.length ? next : first);
    const cut = Math.max(0, ...safe.filter((y) => y > start && y <= limit));
    const end = cut || limit;
    out.push([start, end]);
    start = end;
  }
  out.push([start, total]);
  return out;
}

export async function sheetToPdf(sheet: HTMLElement, name: string): Promise<File> {
  const [{ toCanvas }, { jsPDF }] = await Promise.all([import("html-to-image"), import("jspdf")]);
  await document.fonts.ready;
  const box = sheet.getBoundingClientRect();
  const safe = [...sheet.querySelectorAll("tbody tr, section, footer, li")].map(
    (e) => e.getBoundingClientRect().bottom - box.top,
  );
  // explicit unzoomed size: the on-screen preview may be shrunk to fit, and is never touched
  const opts = {
    width: sheet.offsetWidth,
    height: sheet.offsetHeight,
    pixelRatio: 2.5,
    backgroundColor: "#fff",
    style: { boxShadow: "none", margin: "0" },
  };
  await toCanvas(sheet, opts); // Safari leaves images out of the first render
  const canvas = await toCanvas(sheet, opts);
  const px = box.width / A4.w; // css px per mm
  const pages = pageSlices(box.height, (A4.h - A4.margin) * px, (A4.h - 2 * A4.margin) * px, safe);
  // a sheet that fits one page keeps its own padding and needs no bottom margin
  const slices: [number, number][] = box.height <= A4.h * px + 1 ? [[0, box.height]] : pages;
  const pdf = new jsPDF({ unit: "mm", format: "a4", compress: true });
  const k = canvas.width / box.width;
  slices.forEach(([from, to], i) => {
    const part = document.createElement("canvas");
    part.width = canvas.width;
    part.height = Math.max(1, Math.round((to - from) * k));
    const ctx = part.getContext("2d")!;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, part.width, part.height);
    ctx.drawImage(canvas, 0, -Math.round(from * k));
    if (i) pdf.addPage();
    pdf.addImage(
      part.toDataURL("image/jpeg", 0.92),
      "JPEG",
      0,
      i ? A4.margin : 0,
      A4.w,
      (to - from) / px,
    );
  });
  return new File([pdf.output("blob")], `${name.replace(/[^\w.-]+/g, "-")}.pdf`, {
    type: "application/pdf",
  });
}

export function downloadFile(file: File) {
  const url = URL.createObjectURL(file);
  Object.assign(document.createElement("a"), { href: url, download: file.name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

// Phones and tablets: the system share sheet (WhatsApp, Print, Save to Files).
export const canShareFile = (file: File) =>
  matchMedia("(pointer: coarse)").matches && !!navigator.canShare?.({ files: [file] });

export const waChatUrl = (phone: string | null | undefined, text: string) => {
  const d = (phone ?? "").replace(/\D/g, "");
  return `https://wa.me/${d.length === 10 ? "91" + d : d}?text=${encodeURIComponent(text)}`;
};
