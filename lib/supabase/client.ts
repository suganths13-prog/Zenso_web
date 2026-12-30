"use client";
import { createBrowserClient } from "@supabase/ssr";
import { config } from "./config";
import type { Database } from "@/types/database.types";
export function createClient() {
  const { url, key } = config();
  return createBrowserClient<Database>(url, key);
}
