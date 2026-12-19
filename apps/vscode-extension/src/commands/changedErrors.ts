import { patchCoordinates } from "@mattbusel/throng-review/coordinates";
import type { Range } from "vscode-languageserver-types";

export function changedErrors(
  patch: string,
  errors: readonly { range: Range; message: string }[]
): string[] {
  const added = new Set<number>();
  for (const row of patchCoordinates(patch)) {
    if (row.type === "added") added.add(row.newLine - 1);
  }

  const messages: string[] = [];
  for (const {
    range: { start, end },
    message,
  } of errors) {
    // Ranges are end-exclusive. A point diagnostic still belongs to its start line.
    const last =
      end.line > start.line && end.character === 0 ? end.line - 1 : end.line;
    for (let line = start.line; line <= last; line++) {
      if (added.has(line)) {
        messages.push(`${start.line + 1}:${start.character + 1} ${message}`);
        break;
      }
    }
  }
  return messages;
}
