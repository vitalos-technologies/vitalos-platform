/**
 * The daily jobs Cloudflare's clock asks for (`triggers` in wrangler.jsonc), which Vercel Cron used to call
 * (ADR-057). One timer for all of them, as every timer wakes the app. Enquiry emails that did not go out at
 * once come first; then enquiries past their retention period are deleted (ADR-019).
 */
export const DAILY_JOBS = ["/api/internal/outbox/dispatch", "/api/internal/retention/purge"];

/** Asks for each job in turn. One that fails never stops the next; what failed is thrown at the end. */
export async function runDailyJobs(call: (path: string) => Promise<Response>): Promise<void> {
  const failed: string[] = [];
  for (const path of DAILY_JOBS) {
    try {
      const response = await call(path);
      // Read to its end, which keeps the work inside this call. The jobs answer with counts, never content.
      const body = await response.text();
      if (!response.ok) failed.push(`${path} answered ${response.status}: ${body.slice(0, 200)}`);
    } catch (error) {
      failed.push(`${path} failed: ${error instanceof Error ? error.name : "unknown"}`);
    }
  }
  if (failed.length > 0) throw new Error(failed.join("\n"));
}
