import { describe, it, expect } from "vitest";
import { createErrorMessagePrettifier } from "@pretty-ts-errors/formatter";
import { hoverCodeBlock } from "../src/components/hoverCodeBlock";
import { plainCodeBlock } from "../src/components/plainCodeBlock";
import { errorCodeExplanationLink } from "../src/components/actions";
import { prettifyDiagnosticForHover } from "../src/format/prettifyDiagnosticForHover";
import {
  errorWithSpecialCharsInObjectKeys,
  errorWithDashInObjectKeys,
} from "../../formatter/test/errorMessageMocks";

const prettifyErrorMessage = createErrorMessagePrettifier(hoverCodeBlock);

describe("hoverCodeBlock", () => {
  it("renders inline code with language", () => {
    const result = hoverCodeBlock("string", "type", false);
    expect(result).toContain("```type");
    expect(result).toContain("string");
    expect(result).toContain("```");
  });

  it("renders multiline code with padding", () => {
    const code = "{\n  name: string\n}";
    const result = hoverCodeBlock(code, "type", true);
    expect(result).toContain("```type");
    expect(result).toContain("<p></p>");
  });

  it("falls back to plainCodeBlock when no language", () => {
    const result = hoverCodeBlock("someCode", undefined, false);
    expect(result).toContain("<code>");
    expect(result).toContain("someCode");
  });
});

describe("plainCodeBlock", () => {
  it("wraps content in a code tag", () => {
    const result = plainCodeBlock("hello");
    expect(result).toContain("<code>hello</code>");
  });
});

describe("formatDiagnosticMessage with hoverCodeBlock", () => {
  it("formats special characters in object keys", async () => {
    const result = await prettifyErrorMessage(
      errorWithSpecialCharsInObjectKeys
    );
    expect(result).toContain("```type");
    expect(result).toContain("string");
    expect(result).toContain("abc*bc");
  });

  it("formats dash in object keys", async () => {
    const result = await prettifyErrorMessage(errorWithDashInObjectKeys);
    expect(result).toContain("```type");
    expect(result).toContain("first-name");
    expect(result).toContain("string");
  });
});

describe("errorCodeExplanationLink", () => {
  it("renders explanation link for numeric diagnostic codes", () => {
    expect(errorCodeExplanationLink(2322)).toContain(
      "https://typescript.tv/errors/ts2322"
    );
  });

  it("returns empty string for undefined or string diagnostic codes", () => {
    expect(errorCodeExplanationLink(undefined)).toBe("");
    expect(errorCodeExplanationLink("custom-code")).toBe("");
  });

  it("does not emit broken tsundefined link in hover output", async () => {
    const result = await prettifyDiagnosticForHover({
      message: "Type 'string' is not assignable to type 'number'.",
      range: {
        start: { line: 0, character: 0 },
        end: { line: 0, character: 1 },
      },
    });
    expect(result).not.toContain("tsundefined");
  });
});
