import { describe, expect, it } from "vitest";
import {
  applicantAgeLabel,
  buildPrintTitle,
  formatPossessiveName,
} from "./format";

describe("applicant personalization labels", () => {
  it("builds possessives and falls back when names are blank", () => {
    expect(formatPossessiveName("John")).toBe("John's");
    expect(formatPossessiveName("James")).toBe("James'");
    expect(formatPossessiveName("  ")).toBe("");
    expect(applicantAgeLabel("", 1)).toBe("Applicant 1 age");
    expect(applicantAgeLabel("Jane", 2)).toBe("Jane's age");
  });

  it("personalizes the print title when names are present", () => {
    expect(buildPrintTitle("", "")).toBe("BTO Financial Estimate");
    expect(buildPrintTitle("John", "")).toBe(
      "BTO Financial Estimate — John",
    );
    expect(buildPrintTitle("John", "Jane")).toBe(
      "BTO Financial Estimate — John & Jane",
    );
  });
});
