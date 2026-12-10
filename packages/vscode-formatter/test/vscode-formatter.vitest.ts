import { describe, it, expect } from "vitest";
import { createErrorMessagePrettifier } from "@pretty-ts-errors/formatter";
import { hoverCodeBlock } from "../src/components/hoverCodeBlock";
import { plainCodeBlock } from "../src/components/plainCodeBlock";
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

describe("embedSymbolLinks", () => {
  it("attaches symbol link to prose reference without corrupting type blocks", async () => {
    const result = await prettifyDiagnosticForHover({
      code: 2741,
      message:
        "Property 'foo' is missing in type '{ 'foo': number }' but required in type 'Bar'.",
      range: {
        start: { line: 0, character: 0 },
        end: { line: 0, character: 1 },
      },
      relatedInformation: [
        {
          message: "'foo' is declared here.",
          location: {
            uri: "file:///test.ts",
            range: {
              start: { line: 1, character: 2 },
              end: { line: 1, character: 5 },
            },
          },
        },
      ],
    });
    expect(result).toContain("<code>foo</code> <a href=");
    expect(result).not.toContain("{ <a href=");
    expect(result).toContain("foo: number");
  });
});
