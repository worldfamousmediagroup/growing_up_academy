import { serviceClient } from "./helpers";

/** Every e2e run starts with empty rate-limit counters, so reruns are not throttled. */
export default async function globalSetup() {
  const { error } = await serviceClient().from("rate_limit_hits").delete().gte("hits", 0);
  if (error) throw new Error(`Could not clear rate limits: ${error.message}`);
}
