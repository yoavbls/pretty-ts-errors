import { has } from "@pretty-ts-errors/utils";
import {
  getDiagnosticCacheKey,
  prettifyDiagnosticForHover,
} from "@pretty-ts-errors/vscode-formatter";
import {
  ExtensionContext,
  languages,
  MarkdownString,
  window,
  Uri,
  type Diagnostic,
} from "vscode";
import {
  createConverter,
  type Converter,
} from "vscode-languageclient/lib/common/codeConverter";
import { hoverProvider } from "./provider/hoverProvider";
import {
  formattedDiagnosticsStore,
  type FormattedDiagnostic,
} from "./formattedDiagnosticsStore";
import { logger } from "./logger";
import { enabledCommands } from "./commands/enabledCommands";

/**
 * The list of diagnostic sources that pretty-ts-errors supports
 */
const supportedDiagnosticSources = [
  "ts",
  "ts-plugin",
  "deno-ts",
  "js",
  "glint",
];

export function registerOnDidChangeDiagnostics(context: ExtensionContext) {
  const converter = createConverter();
  const uriDiagnosticVersions = new Map<string, number>();

  context.subscriptions.push(
    languages.onDidChangeDiagnostics(async (e) => {
      await logger.measure("onDidChangeDiagnostics", async () => {
        for (const uri of e.uris) {
          const storeKey = uri.toString();
          const version = (uriDiagnosticVersions.get(storeKey) ?? 0) + 1;
          uriDiagnosticVersions.set(storeKey, version);

          await logger.measure(
            `diagnostics for: ${uri.toString(true)}`,
            async () => {
              const diagnostics = languages.getDiagnostics(uri);
              const supportedDiagnostics = diagnostics.filter(
                (diagnostic) =>
                  diagnostic.source &&
                  has(supportedDiagnosticSources, diagnostic.source)
              );

              const items: FormattedDiagnostic[] = await Promise.all(
                supportedDiagnostics.map((diagnostic) =>
                  getFormattedDiagnostic(diagnostic, converter)
                )
              );

              // Skip stale async results if a newer diagnostic event fired for this URI.
              if (uriDiagnosticVersions.get(storeKey) !== version) {
                return;
              }

              if (items.length === 0) {
                logger.trace(
                  `no diagnostics for ${uri.toString(true)}, removing from store`
                );
                formattedDiagnosticsStore.delete(storeKey);
                uriDiagnosticVersions.delete(storeKey);
              } else {
                logger.trace(
                  `storing ${items.length} formatted diagnostics for ${uri.toString(true)}`
                );
                formattedDiagnosticsStore.set(storeKey, items);
              }

              if (items.length > 0) {
                ensureHoverProviderIsRegistered(uri, context);
              }
            }
          );
        }
      });
    })
  );
}

/**
 * To prevent infinite memory consumption use a max size for the cache
 *
 * TODO: consider making this configurable to the end user with a sensible `min` and `max`
 */
const CACHE_SIZE_MAX = 100;

/**
 * A local cache that maps TS diagnostics as `string` to their formatted `MarkdownString` counter part.
 * @see https://github.com/yoavbls/pretty-ts-errors/pull/62
 *
 * One reason this cache is critical is because the TypeScript Language Features extension is very noisy and will constantly push all diagnostics for a file,
 * even if there were no actual changes.
 * @see https://github.com/yoavbls/pretty-ts-errors/issues/139#issuecomment-3401279357
 *
 * TODO: create a proper LRU cache, to prevent exceeding the cache size being a bottleneck
 * @see https://github.com/yoavbls/pretty-ts-errors/issues/104
 */
const cache = new Map<string, MarkdownString>();

async function getFormattedDiagnostic(
  diagnostic: Diagnostic,
  converter: Converter
): Promise<FormattedDiagnostic> {
  // formatDiagnosticForHover converts message based on LSP Diagnostic type, not VSCode Diagnostic type, so it can be used in other IDEs.
  // Here we convert VSCode Diagnostic to LSP Diagnostic to make formatDiagnosticForHover recognize it.
  const lspDiagnostic = converter.asDiagnostic(diagnostic);
  const cacheKey = getDiagnosticCacheKey(lspDiagnostic);

  let formattedMessage = cache.get(cacheKey);
  if (!formattedMessage) {
    const formattedDiagnostic = await prettifyDiagnosticForHover(lspDiagnostic);
    const markdownString = new MarkdownString(formattedDiagnostic);

    markdownString.isTrusted = { enabledCommands };
    markdownString.supportHtml = true;

    formattedMessage = markdownString;
    if (cache.size > CACHE_SIZE_MAX) {
      const firstCacheKey = cache.keys().next().value!;
      cache.delete(firstCacheKey);
    }
    cache.set(cacheKey, formattedMessage);
  }

  return {
    range: diagnostic.range,
    contents: [formattedMessage],
    lspDiagnostic,
  };
}

/**
 * A set to prevent registering duplicate hover providers.
 */
const registeredLanguages = new Set<string>();

/**
 * Ensure a hover provider is registered for any visible editors where pretty-ts-errors has a formatted diagnostic
 */
function ensureHoverProviderIsRegistered(uri: Uri, context: ExtensionContext) {
  const editor = window.visibleTextEditors.find(
    (editor) => editor.document.uri.toString() === uri.toString()
  );
  const languageId = editor?.document.languageId;
  if (languageId && !registeredLanguages.has(languageId)) {
    logger.debug(`registering hover provider for language id: ${languageId}`);
    registeredLanguages.add(languageId);
    context.subscriptions.push(
      languages.registerHoverProvider(
        {
          language: languageId,
        },
        hoverProvider
      )
    );
  }
}
