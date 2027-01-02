# Enquiry delivery failure

Use when an enquiry was accepted (the visitor saw a reference such as `VIT-1A2B3C4D5E6F`) but the team was not notified, or the outbox shows stuck or failed rows. Design: ADR-019, `docs/architecture/enquiry-sequence.md`.

Principles: the database is the record, email is only a notification. Never ask the prospect to resubmit because a notification failed. Never paste enquiry content (name, email, goal) into tickets, chat or logs; read it only as an authorised owner and notify by an approved channel. Do not run these steps against production without owner authorisation.

## Current state (2 Jan 2027)

Enquiries are stored in Supabase and emailed through Resend, at once after each one. The daily timer of the website's Worker sends what did not go out (ADR-057; `docs/operations/deployment.md`, Daily jobs). If the email service is not configured, the dispatch endpoint answers 503 `notifications-not-configured`, the timer's run shows as failed and the outbox rows stay `pending`: inspect the outbox (step 2) and notify the owner manually (step 6).

## 1. Confirm the enquiry is stored

Using the reference or the correlation id from the visitor, support or logs (`x-request-id` header, `correlationId` in log lines), run in the Supabase SQL editor or `psql` as an authorised role (the tables deny `anon` and `authenticated`). The reference is `'VIT-' || upper(substr(replace(id::text,'-',''),1,12))`.

```sql
select id, received_at, status, intent, correlation_id
from public.enquiries
where correlation_id = '<correlation id>'
   or upper(substr(replace(id::text,'-',''),1,12)) = upper('<12 hex characters after VIT->')
order by received_at desc;
```

No row means the submission was never accepted (the visitor saw an error, 429 or 503), so a resubmission is legitimate; check logs for `enquiry.*` events with that correlation id.

## 2. Inspect the outbox (identifiers only)

```sql
-- Overview by state
select state, kind, count(*) as n, min(created_at) as oldest
from public.notification_outbox
group by state, kind
order by state, kind;

-- Rows needing attention
select o.id, o.enquiry_id, o.kind, o.state, o.attempts, o.available_at,
       o.locked_until, o.last_error, o.created_at, o.correlation_id
from public.notification_outbox o
where o.state in ('pending', 'processing', 'failed')
order by o.created_at;
```

Reading the states: `pending` waits for a dispatch (or is a scheduled retry when `available_at` is in the future); `processing` is leased by a dispatcher until `locked_until` and is reclaimed after the lease expires (5 minutes); `failed` is a dead letter (attempts exhausted, or a permanent error); `sent` is done. `last_error` holds an error code only (for example `email-auth-rejected`), never provider text or enquiry content. Email adapter log events: `notification.email.sent`, `notification.email.failed` (provider, kind, reference, status; no addresses or content). Log events: `outbox.retry_scheduled`, `outbox.dead_letter`, `outbox.sent`, `outbox.mark_failed`, `enquiry.misconfigured`.

## 3. Find and fix the cause

| Symptom                                                                                           | Likely cause                                                                                            | Action                                                                             |
| ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| Rows `pending`, dispatch answers 503 `notifications-not-configured`                               | No notifier (`EMAIL_PROVIDER=none`)                                                                     | Expected today. Notify manually (step 6); the fix is an approved provider adapter  |
| Dispatch answers 503 `unavailable`                                                                | `OUTBOX_DISPATCH_SECRET` unset, or backend not `supabase`/misconfigured (`enquiry.misconfigured` log)   | Check environment variables for the deployment                                     |
| Dispatch answers 401                                                                              | Wrong or missing Bearer secret                                                                          | Use the secret from the provider store; do not paste it into chat                  |
| Rows `pending` with old `created_at`, no dispatches                                               | No scheduler; `after()` best-effort dispatch did not run                                                | Dispatch manually (step 4); owner decision on a scheduler                          |
| Rows `failed` with a provider error code                                                          | Provider outage, rejected sender, quota, bad recipient                                                  | Fix the provider issue, then requeue (step 5)                                      |
| `last_error` `email-auth-rejected`                                                                | Wrong, revoked or wrongly scoped `EMAIL_PROVIDER_API_KEY`, or wrong provider selected                   | Fix the key in the provider store (never paste it), redeploy, requeue (step 5)     |
| `last_error` `email-rejected`                                                                     | Sender (`EMAIL_FROM`) not verified or recipient rejected by the provider                                | Verify the sender domain at the provider; check `ENQUIRY_NOTIFICATION_TO`; requeue |
| `last_error` `email-rate-limited`, `email-provider-unavailable`, `email-timeout`, `email-network` | Provider quota or outage, or a network fault (retried automatically with backoff)                       | Wait for the retries; if rows reach `failed`, fix the cause and requeue            |
| `last_error` `email-redirect`                                                                     | The provider endpoint answered with a redirect (not followed); should not happen with the built-in URLs | Treat as a defect; do not retry; raise with engineering                            |
| `last_error` `email-kind-unsupported`                                                             | An `acknowledgement` row exists; customer receipts are not approved and are never sent                  | Do not requeue; raise with the owner (decision on acknowledgement emails)          |
| Rows `processing` past `locked_until`                                                             | A dispatcher crashed                                                                                    | They are reclaimed on the next dispatch; no action beyond dispatching              |

## 4. Dispatch a batch

The endpoint drains one batch (10 rows) per call and returns counts only. Pass the secret from your shell environment; do not print it.

```sh
curl -sS -X POST "https://<site origin>/api/internal/outbox/dispatch" \
  -H "Authorization: Bearer $OUTBOX_DISPATCH_SECRET"
# {"status":"ok","claimed":2,"sent":2,"retried":0,"failed":0}
```

Locally: `OUTBOX_DISPATCH_SECRET=... node tooling/scripts/dispatch-outbox-local.mjs [--url ...] [--watch 30]`. Retries back off 60 s, 120 s, 240 s and so on, capped at one hour; after 5 attempts a row becomes `failed`. Delivery is at-least-once: each message carries `<enquiryId>:<kind>` as its idempotency key so the provider can de-duplicate. Do not run overlapping manual loops against the same rows; claiming uses `FOR UPDATE SKIP LOCKED`, so concurrent runs are safe but wasteful.

## 5. Requeue dead letters

Only after the cause is fixed. This is a data change: owner authorisation required, record who and why.

```sql
update public.notification_outbox
set state = 'pending', attempts = 0, available_at = now(), locked_until = null, last_error = null
where id = '<outbox id>' and state = 'failed';
```

Then dispatch (step 4). Mark a row `sent` by hand only after the provider (or a human) has confirmed delivery:

```sql
update public.notification_outbox
set state = 'sent', sent_at = now(), locked_until = null, last_error = null
where id = '<outbox id>' and state in ('pending', 'failed');
```

## 6. Manual notification when an SLA is at risk

An authorised owner reads the enquiry from `public.enquiries` (columns `name`, `email`, `organisation`, `message`, `role`, `timeframe`, `intent`, `offer_slug`, `received_at`) and tells the responsible person through an approved channel, quoting only the reference. Then mark the outbox row `sent` as above so it is not sent twice, and keep the enquiry `status` honest (`received`, `acknowledged`, `actioned`, `closed`).

## Retention and deletion

Enquiries are deleted 24 months after receipt (owner decision, 11 October 2026; ADR-019, Retention). A daily cron calls `/api/internal/retention/purge` and the response is a count only. If a conversation is still active and its enquiry is about to expire, extend it by hand (use the reference, never paste personal data into tickets):

```sql
update public.enquiries set retention_until = now() + interval '24 months' where id = '<enquiry id>';
```

To check what is due without deleting anything: `select count(*) from public.enquiries where retention_until < now();`. If that count stays above zero after a day, check the Worker's Trigger Events for a failed run, `CRON_SECRET`, and that migration `20261011110000_enquiry_retention.sql` is applied (the route answers 503 without it).

## 7. After the incident

- Record the timeline, cause and affected references (no personal data).
- Confirm no enquiry stayed `pending` without a human having seen it.
- If the cause was missing infrastructure (provider, scheduler, alerting), raise it with the owner.
- There is no alerting on stuck outbox rows yet; a simple check is the overview query above run on a schedule once an owner is named.
