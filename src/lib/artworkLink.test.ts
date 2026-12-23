import { describe, expect, it } from "vitest";
import { fileProblem } from "./artworkLink";

const slot = { acceptedTypes: ["pdf", "png"], maxMb: 10 };

describe("fileProblem", () => {
  it("accepts an allowed type in any letter case, up to the limit", () => {
    expect(fileProblem({ name: "Logo final.PDF", size: 10 * 1024 * 1024 }, slot)).toBeNull();
  });
  it("explains a wrong type, a missing extension, an empty file and a file over the limit", () => {
    expect(fileProblem({ name: "logo.docx", size: 5 }, slot)).toContain("PDF, PNG");
    expect(fileProblem({ name: "pdf", size: 5 }, slot)).toContain("PDF, PNG");
    expect(fileProblem({ name: "logo.png", size: 0 }, slot)).toBe("This file is empty");
    expect(fileProblem({ name: "logo.png", size: 10 * 1024 * 1024 + 1 }, slot)).toBe("This file is larger than 10 MB");
  });
});
