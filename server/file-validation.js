export const LIMIT = 10 * 1024 * 1024;
export const MIME = {
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
};
export function validateFile(bytes, filename, command) {
  if (!bytes.length || bytes.length > LIMIT)
    throw Error("Choose a non-empty file smaller than 10 MB.");
  const ext = filename.split(".").pop().toLowerCase();
  let ok = false;
  if (ext === "pdf")
    ok = new TextDecoder().decode(bytes.slice(0, 5)) === "%PDF-";
  if (ext === "docx")
    ok =
      bytes[0] === 80 &&
      bytes[1] === 75 &&
      new TextDecoder().decode(bytes).includes("word/");
  if (ext === "png")
    ok =
      bytes[0] === 137 && bytes[1] === 80 && bytes[2] === 78 && bytes[3] === 71;
  if (["jpg", "jpeg"].includes(ext))
    ok = bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
  if (ext === "webp")
    ok =
      new TextDecoder().decode(bytes.slice(0, 4)) === "RIFF" &&
      new TextDecoder().decode(bytes.slice(8, 12)) === "WEBP";
  const mime = MIME[ext];
  if (!ok || !mime)
    throw Error(
      "File contents do not match a supported PDF, DOCX, PNG, JPG or WebP file.",
    );
  if (command.type === "version.add" && !["pdf", "docx"].includes(ext))
    throw Error("Résumés must be PDF or DOCX.");
  if (
    command.type === "attachment.add" &&
    command.parentType === "project" &&
    !mime.startsWith("image/")
  )
    throw Error("Choose a PNG, JPG or WebP screenshot.");
  return mime;
}
