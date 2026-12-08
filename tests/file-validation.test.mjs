import test from "node:test";
import assert from "node:assert/strict";
import { validateFile, LIMIT } from "../server/file-validation.js";
test("file limits and signature checks apply to server-verified upload content", () => {
  assert.throws(
    () => validateFile(new Uint8Array(0), "a.pdf", { type: "version.add" }),
    /non-empty/,
  );
  assert.throws(
    () =>
      validateFile(new Uint8Array(LIMIT + 1), "a.pdf", { type: "version.add" }),
    /10 MB/,
  );
  assert.equal(
    validateFile(new TextEncoder().encode("%PDF-1.4"), "a.pdf", {
      type: "version.add",
    }),
    "application/pdf",
  );
  assert.throws(
    () =>
      validateFile(new TextEncoder().encode("%PDF-1.4"), "a.jpg", {
        type: "attachment.add",
      }),
    /contents/,
  );
  assert.throws(
    () =>
      validateFile(new TextEncoder().encode("%PDF-1.4"), "a.pdf", {
        type: "attachment.add",
        parentType: "project",
      }),
    /screenshot/,
  );
});
