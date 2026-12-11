import { boundedFetch, withDeadline } from "../lib/network.js";
export function makeClientRequests(supabase, fetcher = (...args) => globalThis.fetch(...args), {
  authTimeout = 12000, requestTimeout = 40000, uploadTimeout = 90000,
} = {}) {
  const requestFetch = boundedFetch(fetcher, requestTimeout);
  const authMessage = "Your sign-in connection stalled. Your draft is still here. Try again; if this continues, reopen Pebble.";
  const session = () => withDeadline(() => supabase.auth.getSession(), authTimeout, authMessage);
  async function apiFetch(path, options = {}) {
    if (!supabase) throw Error("Supabase is not configured.");
    const { data, error } = await session();
    if (error || !data.session)
      throw Error("Please sign in to open your workspace.");
    const request = (token) =>
      requestFetch(path, {
        ...options,
        headers: { ...options.headers, Authorization: "Bearer " + token },
      });
    let response = await request(data.session.access_token);
    if (response.status === 401) {
      const refreshed = await withDeadline(() => supabase.auth.refreshSession(), authTimeout, authMessage);
      if (refreshed.error || !refreshed.data.session) {
        void supabase.auth.signOut({ scope: "local" }).catch(() => {});
        return response;
      }
      response = await request(refreshed.data.session.access_token);
    }
    return response;
  }
  async function uploadFile(file, pending) {
    if (pending.upload) return pending.upload;
    const extension = file.name.split(".").pop().toLowerCase();
    const types = {
      pdf: "application/pdf",
      docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      png: "image/png",
      jpg: "image/jpeg",
      jpeg: "image/jpeg",
      webp: "image/webp",
    };
    if (!types[extension])
      throw Error("Choose a PDF, DOCX, PNG, JPG or WebP file.");
    if (file.size < 1 || file.size > 10 * 1024 * 1024)
      throw Error("Choose a non-empty file smaller than 10 MB.");
    if (
      pending.command.type === "version.add" &&
      !["pdf", "docx"].includes(extension)
    )
      throw Error("Résumés must be PDF or DOCX.");
    if (
      pending.command.type === "attachment.add" &&
      pending.command.parentType === "project" &&
      !types[extension].startsWith("image/")
    )
      throw Error("Choose a PNG, JPG or WebP screenshot.");
    const { data, error } = await session();
    if (error || !data.session)
      throw Error("Please sign in again before uploading.");
    const path = data.session.user.id + "/" + pending.command.requestId + "." + extension;
    const result = await withDeadline(() => supabase.storage
      .from("pebble-files")
      .upload(path, file, {
        contentType: types[extension],
        upsert: false,
        cacheControl: "0",
      }), uploadTimeout, "Upload took too long. Your draft is still here; try again.");
    if (result.error) {
      if (
        !["409", "Duplicate"].includes(String(result.error.statusCode)) &&
        !/already exists|duplicate/i.test(result.error.message)
      )
        throw Error("Upload failed: " + result.error.message);
    }
    pending.upload = { path, name: file.name, size: file.size };
    return pending.upload;
  }

  return { apiFetch, uploadFile };
}
