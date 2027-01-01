/**
 * The website's Worker (ADR-057): the app as OpenNext builds it, one address for every visitor, and the header
 * that keeps browsers to https, which Vercel used to add.
 */
// eslint-disable-next-line @typescript-eslint/ban-ts-comment -- the import resolves once the app is built, and not before
// @ts-ignore: exists only once `pnpm build:cloudflare` has run
import app from "./.open-next/worker.js";
import { toOneAddress } from "./cloudflare/one-address";

type Context = { waitUntil(promise: Promise<unknown>): void; passThroughOnException(): void };

const worker = {
  async fetch(request: Request, env: unknown, ctx: Context): Promise<Response> {
    const reply: Response =
      toOneAddress(new URL(request.url)) ?? (await app.fetch(request, env, ctx));
    const response = new Response(reply.body, reply);
    response.headers.set("strict-transport-security", "max-age=63072000");
    return response;
  },
};

export default worker;
