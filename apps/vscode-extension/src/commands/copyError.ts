import {
  commands,
  DiagnosticSeverity,
  env,
  extensions,
  window,
  type ExtensionContext,
  type Uri,
} from "vscode";
import { getSupportedDiagnostics } from "../diagnostics";
import { changedErrors } from "./changedErrors";
import { execute } from "./execute";

const COMMAND_ID = "prettyTsErrors.copyError";

type GitExtension = {
  getAPI(version: 1): {
    getRepository(
      uri: Uri
    ): { diffWithHEAD(path: string): Promise<string> } | null;
  };
};

async function copyChangedErrors() {
  const document = window.activeTextEditor?.document;
  if (!document || document.isDirty || document.uri.scheme !== "file") {
    window.showWarningMessage(
      "Save the active file before comparing it with Git HEAD."
    );
    return;
  }
  const version = document.version;
  const git = await extensions
    .getExtension<GitExtension>("vscode.git")
    ?.activate();
  const repository = git?.getAPI(1).getRepository(document.uri);
  if (!repository) {
    window.showWarningMessage("No Git repository found for the active file.");
    return;
  }
  const patch = await repository.diffWithHEAD(document.uri.fsPath);
  if (
    window.activeTextEditor?.document !== document ||
    document.version !== version
  )
    return;

  const errors = getSupportedDiagnostics(document.uri).filter(
    (d) => d.severity === DiagnosticSeverity.Error
  );
  const messages = changedErrors(patch, errors);
  if (!messages.length) {
    window.showInformationMessage("No TypeScript errors on changed lines.");
    return;
  }
  await env.clipboard.writeText(messages.join("\n\n"));
  window.showInformationMessage(
    "Copied errors on changed lines to the clipboard."
  );
}

export function registerCopyError(context: ExtensionContext) {
  const changedCommand = "prettyTsErrors.copyChangedErrors";
  context.subscriptions.push(
    commands.registerCommand(changedCommand, () =>
      execute(changedCommand, copyChangedErrors)
    ),
    commands.registerCommand(COMMAND_ID, async (errorMessage: unknown) =>
      execute(COMMAND_ID, async () => {
        if (typeof errorMessage !== "string") {
          throw new Error("cannot write non-string value to clipboard", {
            cause: errorMessage,
          });
        }
        await env.clipboard.writeText(errorMessage);
        window.showInformationMessage("Copied error message to clipboard!");
      })
    )
  );
}
