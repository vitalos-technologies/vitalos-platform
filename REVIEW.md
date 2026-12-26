# What a review looks for

The standard for every code review here: `/code-review`, the `reviewer` agent and one session checking another's. No automatic
review runs on pull requests in this repository, because it needs a secret and `AGENTS.md` allows none in a pull request's
jobs. `AGENTS.md` has the project's rules; this page says which breaches count.

## Report

Real defects only, each with the input or state that breaks it:

- **Wrong results:** correctness bugs and regressions; a missing value shown as zero or as healthy; a time compared in the
  wrong zone; two reads that can straddle a change and disagree.
- **Who may see it:** a rule checked only in the browser or the template; a customer who can reach another organisation's
  record; a staff role that sees more than its own; "Preview as customer" that can write; an internal note in the portal.
- **What comes in from outside:** an endpoint without a session that does anything before it has checked the signature, the
  token or the secret; a body or an upload without a limit; content from a visitor, an email or a model shown without the
  shared cleaner; a link to text a visitor typed; an address a visitor can choose and the server then opens.
- **Secrets and people's data:** a secret or a `server-only` module that can reach a client bundle; a secret, a name, an email
  or a message body in a log, a workflow's output or an artifact; anything in `.pulse/`, a document or a test that is not for
  the public, since this repository is.
- **Boundaries:** an app importing another app; a rule of the business in a view or a component; a provider called without its
  adapter; mail sent outside the mailers; a model called outside the `apps.aicore` gateway and its caps.
- **What the site says:** a client, a result, a certificate or a price nobody approved; sample or simulated content shown
  as real; a page or an insight published past its gate.
- **Money:** a total, tax or currency worked out in more than one place; a payment counted twice when a webhook repeats.
- **Live database changes:** a migration that is not safe on a table with rows, that drops or renames without the two-step
  way in `AGENTS.md`, that grants more than it says or leaves row security off, or that the code already deployed cannot run
  beside.
- **Workflows:** a permission or a secret in a pull request's job; an action not pinned to a commit; input pasted into a
  script; a job without a time limit; anything a fork's code could reach.
- **Tests:** one that would not catch the bug the change fixes, one that was loosened or skipped, or one that depends on the
  time of day, on the order of the tests, on another test's data or on the database it happens to run on.

Not style, naming, praise or a retelling of the diff. A finding you cannot give a failing case for is a question.

This repository is public. A hole that is open on the live site is told to the owner in the session, never in a review, an
issue, a commit or a comment (`SECURITY.md`).

## Severity

- **P1**, must be fixed before the merge: a wrong result, lost data, a security gap, or a broken rule above.
- **P2**, should be fixed: real, but limited in reach.

## Not reviewed

Made by a tool, checked by its own test, or for reference only. Say what you left out.

- `pnpm-lock.yaml`
- `superadmin/email-layout/**`
- `docs/email/baseline/**`
- `docs/relay/reference/**`
- `docs/content/imports/**`
- `docs/seo/crawl/**`
- `Claude outputs/**`
- `**/__screenshots__/**`
- `**/generated/**`
- `.pulse/sessions/**`
- `**/*.svg`
