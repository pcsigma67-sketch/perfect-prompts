import { describe, expect, it } from "vitest";
import { hasCurrentConsent, TERMS_VERSION } from "@/lib/legal";

describe("Terms acceptance", () => {
  it("allows use only after accepting the current Terms", () => {
    expect(hasCurrentConsent(TERMS_VERSION)).toBe(true);
    expect(hasCurrentConsent(null)).toBe(false);
    expect(hasCurrentConsent("2025-01-01")).toBe(false);
  });
});
