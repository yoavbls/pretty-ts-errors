import { describe, it, expect } from "vitest";
import { createErrorMessagePrettifier } from "@pretty-ts-errors/formatter";
import { hoverCodeBlock } from "../src/components/hoverCodeBlock";
import { htmlCodeBlock } from "../src/components/htmlCodeBlock";
import { plainCodeBlock } from "../src/components/plainCodeBlock";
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

  it("escapes HTML special characters in generic types", () => {
    const result = plainCodeBlock("Array<string> & Record<'a', \"b\">");
    expect(result).toContain(
      "<code>Array&lt;string&gt; &amp; Record&lt;&#39;a&#39;, &quot;b&quot;&gt;</code>"
    );
  });
});

describe("htmlCodeBlock", () => {
  it("escapes HTML special characters when no language is provided", () => {
    const result = htmlCodeBlock("Array<string> & Foo", undefined, false);
    expect(result).toBe("<code>Array&lt;string&gt; &amp; Foo</code>");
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
