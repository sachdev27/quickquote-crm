import { describe, expect, it } from "vitest";
import { pageSlices, waChatUrl } from "@/lib/pdf";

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
