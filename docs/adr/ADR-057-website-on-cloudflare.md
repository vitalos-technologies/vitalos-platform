# ADR 057 The website runs on Cloudflare Workers

- **Status:** Accepted (owner decision, 31 Dec 2026)
- **Replaces:** Vercel as the website's host. The Super Admin, Supabase and the two existing Workers stay where they are.

## Context

On 31 December 2026 the website reached the monthly computing limit of its Vercel plan and was paused. A large part of that computing came from the content timer, which wakes the app every minute whether or not anything is due. The owner asked to move the sites to Cloudflare, where the domains are managed and a Workers plan already runs.

## Decision

- The website is the Worker `vitalos-web`: the same Next.js app, built with OpenNext (`pnpm --filter @vitalos/web build:cloudflare`, `apps/web/wrangler.jsonc`). It still builds for a Node.js host, so going back needs no code.
- `website-publish.yml` publishes it after a merge to `main`, in the `production` environment.
- The website has one address. `apps/web/worker.ts` sends `http://` and `www.vitalos.co.uk` to `https://vitalos.co.uk` and keeps browsers to https, as Vercel did by itself.
- Pages built ahead of time are served as files by Cloudflare and use no computing. Each request has a ceiling on computing time.
- On Cloudflare the visitor's address is `cf-connecting-ip` and the country `cf-ipcountry`, and no other header is believed (`packages/security/src/rate-limit.ts`).

## Two stages

1. **The website.** Every page whose content lives in the repository, the Askbridge chat (ADR-045) and the form on `/pay`, which posts to the Super Admin (`PAY_CHECKOUT_ORIGIN`). This needs no secret.
2. **What needs secrets.** They are set on the Worker, because Vercel does not return a sensitive value.
   - **Enquiries:** stored in Supabase, with one daily timer that sends unsent emails and deletes expired enquiries (`apps/web/cloudflare/daily-jobs.ts`).
   - **Still to come:** Insights and Careers, with a shared cache that can be expired by tag (R2 and a Durable Object, since a Worker keeps nothing between requests). The content timer then runs inside this Worker and wakes the app only when something is due. Until then both sections are closed, as they are whenever they are not configured, and so is Relay.

## Consequences

- Vercel Web Analytics and Speed Insights stop, as they are served by Vercel. Cloudflare Web Analytics is the candidate for stage 2; it needs its own privacy check.
- Rate limits held in memory are per Worker instance, as they were per function instance.
