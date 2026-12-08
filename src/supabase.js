import { createClient } from "@supabase/supabase-js";
const url = import.meta.env.VITE_SUPABASE_URL,
  key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
export const configured = Boolean(url && key && !url.includes("YOUR_PROJECT"));
export const supabase = configured
  ? createClient(url, key, {
      auth: {
        storageKey: "pebble-auth-v1",
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        flowType: "pkce",
      },
    })
  : null;
export async function apiFetch(path, options = {}) {
  if (!supabase) throw Error("Supabase is not configured.");
  const { data, error } = await supabase.auth.getSession();
  if (error || !data.session)
    throw Error("Please sign in to open your workspace.");
  const request = (token) =>
    fetch(path, {
      ...options,
      headers: { ...options.headers, Authorization: "Bearer " + token },
    });
  let response = await request(data.session.access_token);
  if (response.status === 401) {
    const refreshed = await supabase.auth.refreshSession();
    if (refreshed.error || !refreshed.data.session) {
      await supabase.auth.signOut({ scope: "local" });
      return response;
    }
    response = await request(refreshed.data.session.access_token);
  }
  return response;
}
export async function uploadFile(file, pending) {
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
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user)
    throw Error("Please sign in again before uploading.");
  const path = data.user.id + "/" + pending.command.requestId + "." + extension;
  const result = await supabase.storage
    .from("pebble-files")
    .upload(path, file, {
      contentType: types[extension],
      upsert: false,
      cacheControl: "0",
    });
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
