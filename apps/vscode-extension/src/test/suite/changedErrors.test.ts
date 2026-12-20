import { strict as assert } from "node:assert";
import { changedErrors } from "../../commands/changedErrors";

suite("Errors on changed lines", () => {
  const patch =
    "@@ -2,3 +2,4 @@\r\n context\r\n-old\r\n+one\r\n+two\r\n context\r\n@@ -10 +11 @@\n-old\n+++counter;";
  const error = (
    message: string,
    line: number,
    end: number,
    character = 0
  ) => ({
    message,
    range: { start: { line, character: 0 }, end: { line: end, character } },
  });

  test("handles multiline spans once, exclusive ends and point diagnostics", () => {
    assert.deepEqual(
      changedErrors(patch, [
        error("ends before edit", 1, 2),
        error("overlap", 1, 3, 5),
        error("context", 4, 4),
        error("point", 10, 10),
      ]),
      ["2:1 overlap", "11:1 point"]
    );
  });

  test("no matches for deletion-only or empty diffs", () => {
    for (const patch of ["", "@@ -3 +2,0 @@\n-old"])
      assert.deepEqual(changedErrors(patch, [error("existing", 1, 4)]), []);
  });
});
