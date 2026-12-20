import { Diagnostic } from "vscode-languageserver-types";
import { URI } from "vscode-uri";

/**
 * Append "Go to symbol" links after formatted `<code>symbol</code>` references
 * when `relatedInformation` includes a `'symbol' is declared here.` entry.
 */
export function embedSymbolLinks(
  formattedMessage: string,
  diagnostic: Diagnostic
): string {
  if (
    !diagnostic?.relatedInformation?.[0]?.message?.includes("is declared here")
  ) {
    return formattedMessage;
  }
  const ref = diagnostic.relatedInformation[0];
  const symbolName = ref?.message.match(/'(?<symbol>[^']*)' is declared here./)
    ?.groups?.["symbol"];

  if (!symbolName) {
    return formattedMessage;
  }

  const args = [URI.parse(ref.location.uri), ref.location.range];
  const href = URI.parse(
    `command:prettyTsErrors.revealSelection?${encodeURIComponent(
      JSON.stringify(args)
    )}`
  );

  const link = `<a href="${href}" title="Go to symbol"><span class="codicon codicon-go-to-file" ></span></a>&nbsp;`;
  const plainCodeTarget = `<code>${symbolName}</code>`;
  if (formattedMessage.includes(plainCodeTarget)) {
    return formattedMessage.replaceAll(
      plainCodeTarget,
      `${plainCodeTarget} ${link}`
    );
  }

  const quotedSymbol = `'${symbolName}'`;
  return formattedMessage.replaceAll(quotedSymbol, `${quotedSymbol} ${link}`);
}
