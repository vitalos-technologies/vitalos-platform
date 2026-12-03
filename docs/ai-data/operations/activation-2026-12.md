# Activation checklist: owner decisions of 3 Dec 2026

Status: prepared 3 Dec 2026. The owner approved every open owner item for the platform on 3 Dec 2026 (decision recorded on Pulse and on issues #43 and #75). This page lists what follows from each approval, what is done, and the exact remaining steps.

Two outages, both billing rather than code, block most of the steps below. Do not debug them as code faults or redeploy until billing is fixed:

- the Vercel account answers 402, so vitalos.co.uk is down and Vercel settings cannot be changed;
- the Super Admin and client portal on Google Cloud are down because the credit is finished.

Only the owner makes payments: no agent triggers a charge, on any account.

## 1. AI & Data proposition (VAD-001): done

Approved by the owner on 3 Dec 2026: the public proposition, hero and calls to action at `vitalos.co.uk/ai-data` as built (blueprint §3.2 Option B). Recorded in [TASKS.md](../TASKS.md) and [first-sale readiness](../commercial/20-first-sale-readiness.md) item 1. The offers stay without public prices (AID-006); publishing prices is a separate commercial decision.

## 2. Production test enquiry (VAD-003): approved, waiting for the site

Run once vitalos.co.uk answers again.

1. Open `https://vitalos.co.uk/ai-data/contact` in a normal browser (not automated), with JavaScript on.
2. Complete the human check (Turnstile, once section 3 is done; before that the form relies on the honeypot and rate limits).
3. Use a `@vitalos.co.uk` address you read, organisation "Vitalos test", sector "Other", and start the problem text with `TEST ENQUIRY: VAD-003 production check, please ignore`.
4. Expect the thank-you page with a `VIT-` reference. Record the reference only (never the address) in TASKS.md VAD-003.
5. Check the notification email arrives with `X-Vitalos-Pipeline: ai-data`, and, once the Super Admin is back, that AI & Data › Pipeline shows one Opportunity at stage New for that reference.
6. Archive the test Opportunity and enquiry in the Super Admin through its normal archive action (not a manual database delete).

VAD-003 moves to Done only when steps 4 and 5 are observed in production.

## 3. Turnstile: approved, keys are the owner's step

Use the Cloudflare Turnstile widget **"Vitalos"** (hostname vitalos.co.uk only). Do not use "Vitalos website", which Askbridge shares.

The code is ready: the website verifies tokens when both keys are set (`apps/web/src/features/enquiries/adapters/turnstile-verifier.ts`), the CSP adds `challenges.cloudflare.com` only then (`packages/security`), and the Super Admin verifies `/pay/checkout/` and the enquiry API with the same secret.

Once Vercel is unblocked, the owner (signed in to Cloudflare, Vercel and GitHub):

1. Cloudflare › Turnstile › "Vitalos": copy the site key and the secret key.
2. Vercel › vitalos-platform › Settings › Environment Variables, Production: set `NEXT_PUBLIC_TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY` (both together; one without the other fails the build).
3. GitHub › Settings › Environments › Production › Secrets: set `TURNSTILE_SECRET_KEY` to the same secret, for the Super Admin.
4. Redeploy the website (Vercel › Deployments › Redeploy the latest production deployment). The Super Admin picks the secret up on its next deploy once Google Cloud is back.
5. Check: the contact form shows the Cloudflare check, and a submission succeeds.

## 4. Live AI: approved, within the `apps.aicore` caps

Prerequisites: the Super Admin is back up, and the Anthropic key that was pasted in chat has been rotated (owner item "Rotate exposed keys"). After rotating, the owner stores the new key as `AI_DATA_LLM_API_KEY` in the GitHub `production` environment, and the next Super Admin deploy carries it.

Then, signed in to the Super Admin:

1. AI settings: leave the daily, per-run and monthly caps as they are; turn on **Live model path**. Turn on **Website brief assist** only if wanted (it is callable by anyone who can reach the website, inside its share of the daily cap).
2. Run one demonstrator case and check AI & Data › Budget shows the run.
3. Record known spend so far in AI & Data › Budget (the two AC-14 evaluation runs of 29 Oct 2026 are recorded in PLAN.md).

The `AI_DATA_DISABLED` environment variable remains the emergency stop and overrides the database switch.

## 5. Retention enforcement: approved, after the dry runs match

`RETENTION_ENFORCE` is a variable in the GitHub `production` environment, passed to the Super Admin at deploy. It turns on three policies at once:

| Policy                                                                                                                                                                    | Command                       | Expected dry-run result                                                                                 |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------- | ------------------------------------------------------------------------------------------------------- |
| Enquiries: resolved ones anonymised after 24 months; spam deleted after the inbox's spam retention days                                                                   | `enforce_enquiry_retention`   | 0 to anonymise (the pipeline went live in October 2026); spam: only items older than the printed cutoff |
| Recruitment: applications and CVs 6 months after the later of the decision and the role closing (`hired` never deleted); unfinished CV uploads and tickets after 24 hours | content tick `retention` step | 0 applications (Careers opened after 16 Oct 2026); uploads: only ones older than 24 hours               |
| Client portal delivery records                                                                                                                                            | `portal_delivery_retention`   | 0 in every category until late January 2027 ([policy](portal-delivery-retention.md))                    |

Once the Super Admin is back:

1. Run each command in the release job (or read the tick's `last_result`) and record the counts per category in the Pulse note for this project (counts only, no record contents).
2. If every count matches the table, set the `production` environment variable `RETENTION_ENFORCE=true` and redeploy through `superadmin-deploy.yml` (`workflow_dispatch`, `confirm=DEPLOY`).
3. If any count is not what the table expects, stop: the clock or the data is wrong. Investigate before enforcing.
4. After the first enforced daily run, check the `portal.delivery_retention` audit event and the logged counts.

Until then every job stays a dry run and deletes nothing.

## 6. Insights and Careers (#43, #48, #49)

- **#49** (remove the ADR-028 repo files for Insights and Careers): approved; done in its own pull request.
- **#48** (paid scheduler for the content tick): recommendation taken is neither paid option. The free Cloudflare Worker tick (ADR-042) is enough, and both options were priced for Azure, which the Super Admin left on 1 Nov 2026. Closed; nothing to pay.
- **Opening Insights and Careers:** the remaining step on #43 is the owner's, signed in to the Super Admin once it is back: Settings › Website content, open Insights and Careers, then publish the first Insight and open the first role (`docs/content/README.md`, "Opening Insights and Careers"). Careers CV uploads also need the Cloudflare R2 bucket the issue lists, which is already created.

## 7. Stale pull requests

Triaged on 3 Dec 2026 under the owner's approval:

| PR                       | Outcome                                                                                                                                                                                                                                                                                   |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| #70 sitemap revalidate   | Still wanted. Brought up to date with `main`; its Azure release-job instructions were dropped as obsolete. Merged once green.                                                                                                                                                             |
| #87 Health & Care launch | Still wanted (owner-approved 26 Oct). Brought up to date with `main`. Held: it changes the Super Admin and adds a Supabase migration, and merging Super Admin code redeploys to Google Cloud, which is down. Merge after the migration is applied, once Google Cloud billing is restored. |
| #82 Relay case ID        | Closed: the site assistant is now Askbridge (ADR-045).                                                                                                                                                                                                                                    |
| #69 17 Oct review fixes  | Closed: a 300-file integration branch that conflicts with `main` and depended on a Relay migration no longer planned. Worthwhile fixes come back as small PRs.                                                                                                                            |
