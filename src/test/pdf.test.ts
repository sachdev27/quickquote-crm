import { describe, expect, it } from "vitest";
import { pageSlices, waChatUrl } from "@/lib/pdf";
import { printDesc } from "@/lib/quote-doc";

describe("PDF pages", () => {
  it("keeps one page when the sheet fits", () => {
    expect(pageSlices(280, 287, 277, [100, 200])).toEqual([[0, 280]]);
  });
  it("cuts at the last row that fits, never through it", () => {
    expect(pageSlices(500, 287, 277, [100, 250, 300, 480])).toEqual([
      [0, 250],
      [250, 500],
    ]);
  });
  it("cuts at the page edge when one block is taller than a page", () => {
    expect(pageSlices(600, 287, 277, [])).toEqual([
      [0, 287],
      [287, 564],
      [564, 600],
    ]);
  });
  it("builds an Indian WhatsApp chat link", () => {
    expect(waChatUrl("99300 21309", "Hi")).toBe("https://wa.me/919930021309?text=Hi");
  });
});

describe("printed line", () => {
  it("leaves our Non-ISI tag off the sheet but keeps the rest", () => {
    expect(printDesc("HDPE Pipe 25 mm PN 6 · 1 roll × 500 m · Non-ISI")).toBe(
      "HDPE Pipe 25 mm PN 6 · 1 roll × 500 m",
    );
    expect(printDesc("HDPE Pipe 25 mm")).toBe("HDPE Pipe 25 mm");
  });
});
