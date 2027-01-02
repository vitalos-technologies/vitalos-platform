/**
 * The website's Worker (ADR-057): the app as OpenNext builds it, one address for every visitor, the header
 * that keeps browsers to https, which Vercel used to add, and the daily jobs. A job that fails shows as a failed
 * run of the timer.
 */
// eslint-disable-next-line @typescript-eslint/ban-ts-comment -- the import resolves once the app is built, and not before
// @ts-ignore: exists only once `pnpm build:cloudflare` has run
import app from "./.open-next/worker.js";
import { runDailyJobs } from "./cloudflare/daily-jobs";
import { toOneAddress } from "./cloudflare/one-address";

type Env = { NEXT_PUBLIC_SITE_URL: string; CRON_SECRET: string };
type Context = { waitUntil(promise: Promise<unknown>): void; passThroughOnException(): void };

const worker = {
  async fetch(request: Request, env: Env, ctx: Context): Promise<Response> {
    const reply: Response =
      toOneAddress(new URL(request.url)) ?? (await app.fetch(request, env, ctx));
    const response = new Response(reply.body, reply);
    response.headers.set("strict-transport-security", "max-age=63072000");
    return response;
  },

  scheduled(_event: unknown, env: Env, ctx: Context): Promise<void> {
    return runDailyJobs((path) =>
      app.fetch(
        new Request(new URL(path, env.NEXT_PUBLIC_SITE_URL), {
          method: "POST",
          headers: { authorization: `Bearer ${env.CRON_SECRET}` },
        }),
        env,
        ctx,
      ),
    );
  },
};

export default worker;
