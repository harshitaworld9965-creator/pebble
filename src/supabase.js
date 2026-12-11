import { createClient } from "@supabase/supabase-js";
import { boundedFetch } from "../lib/network.js";
import { makeClientRequests } from "./client-requests.js";
const url = import.meta.env.VITE_SUPABASE_URL,
  key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
export const configured = Boolean(url && key && !url.includes("YOUR_PROJECT"));
export const supabase = configured
  ? createClient(url, key, {
      global: { fetch: boundedFetch((...args) => fetch(...args), 60000) },
      auth: {
        storageKey: "pebble-auth-v1",
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        flowType: "pkce",
      },
    })
  : null;
export const { apiFetch, uploadFile } = makeClientRequests(supabase);
