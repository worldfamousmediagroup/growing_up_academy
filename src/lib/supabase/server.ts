import "server-only";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { createClient as createPlainClient } from "@supabase/supabase-js";
import { publicEnv, serverEnv } from "@/lib/env";

/** Supabase client acting as the signed-in adult, through their session cookie. */
export async function createClient() {
  const cookieStore = await cookies();
  return createServerClient(publicEnv.supabaseUrl, publicEnv.supabaseKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(toSet) {
        try {
          for (const { name, value, options } of toSet) cookieStore.set(name, value, options);
        } catch {
          // Called from a Server Component: the proxy refreshes the session instead.
        }
      },
    },
  });
}

/** Anonymous client for public, published content. Holds no session. */
export function createPublicClient() {
  return createPlainClient(publicEnv.supabaseUrl, publicEnv.supabaseKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/**
 * Service-role client. Bypasses row-level security, so it is used only for
 * verified Stripe webhooks, account deletion and data export, and to fetch a
 * book file once storybook_file_allowed has said yes. Never use it for
 * anything a request parameter can steer to another family.
 */
export function createServiceClient() {
  const { supabaseSecretKey } = serverEnv();
  if (!supabaseSecretKey) throw new Error("SUPABASE_SECRET_KEY is not set");
  return createPlainClient(publicEnv.supabaseUrl, supabaseSecretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
