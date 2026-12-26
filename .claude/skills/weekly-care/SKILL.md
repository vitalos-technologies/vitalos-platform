---
name: weekly-care
description: One part of this project's weekly upkeep, done alone and kept small - flaky-tests, security, speed, unused-code, documents or odd-inputs. The scheduled tasks use it; use it too when asked to do one of these by hand.
---

# Weekly care

You do one topic, the one named in the request. Start from the Monday report: the open issue labelled `weekly-care`
(`gh api "repos/{owner}/{repo}/issues?labels=weekly-care&state=open"`). If there is none, or it is more than eight days old, make your own part: `python3 scripts/weekly_care.py tests` (or `security`, `dead-code`, `speed`).

## For every topic

1. **Nothing to do is a good result.** Say so in one line on that issue and stop. Don't go looking for other work.
2. **Check nobody is on it:** the open pull requests that touch the same files.
3. **One small draft pull request,** from a branch `claude/weekly-<topic>-<date>`, under about 300 changed lines. Take the
   worst one or two things, finish them, and list the rest.
4. **Fix the cause.** Never skip, repeat, loosen or delete a test to get green, never lower a limit, never
   silence a finding in the code.
5. **Prove it** with the `verify` skill, and say what you ran and saw in the pull request.
6. **Review it once yourself** with `/code-review` and `REVIEW.md`: no automatic review runs in this repository. Fix what it
   gets right, and say in the pull request what it read and found.
7. **Stay out of production:** don't merge, mark ready, deploy, start a workflow that runs production, or call the live
   database or a provider. Use sample data. No helper agents.
   This repository is public: never describe an open hole in an issue, a comment, a commit, a pull request or
   `scripts/weekly_care.json`.
8. **Leave one comment** on the report's issue, under 100 words: what you looked at, the pull request, what you left and
   why. Someone else checks it before it is merged.

## flaky-tests (Monday)

Take a test from the report that has no cause yet. Read both logs of the commit, the red one and the green one
(`gh api repos/{owner}/{repo}/actions/jobs/<id>/logs`), and ask what differed: the hour or the date, another test's
leftovers, tests running at the same time, the machine's network, a page that moves while it is clicked. Make it fail here
first: many repeats, that order, or that clock (`faketime`). If a visitor could meet the same fault, fix the page; otherwise
the test. A longer limit is a fix only when the log shows the work simply took that long. The report reads `ci.yml`; look at
the Super Admin's own workflow (`superadmin.yml`) too.

## security (Tuesday)

The issue only has counts. Make the list yourself, on your own machine: `python3 scripts/weekly_care.py security`. For each
new finding: who can reach it, and with what? A real hole gets a fix and a test in which the attack is refused; the pull
request says what the code does now, not what could be done before. Anything else goes into `scripts/weekly_care.json` with
its reason. A hole that is open in production now: write nothing here, tell the owner in the session what is at risk, and
stop. Then the packages, the website's and the Super Admin's: any advisory whose fix is in the same major version, with the
suites of what you updated. An open Dependabot pull request for it comes first: finish that one, don't open a second. An
exception goes in `docs/security/dependency-advisories.md`, with its reason and its next date.

## speed (Wednesday)

Even week number: the slowest page over the target. Odd: the job that keeps pull requests waiting longest. One change,
measured with the same tool before and after, three runs each. If the difference is within the noise, throw it away and
say so. A page's JavaScript has its own limits in `tests/performance/budgets.json`: lower one after a saving, never raise it.

## unused-code (Thursday)

For each name in the report, look for it as text too (`git grep`): Django templates, command names, URL names, styles and
configuration use names a tool can't see. A file run by hand belongs in `knip.jsonc` with the others. Remove the code with its
tests and its lines in the documents. Then one finished switch: a setting that has been on for everyone for a month and is
neither a kill switch nor a price. Take out its check and the old path, and name it for the owner to confirm.

## documents (Friday)

Take the three pages whose code changed most since they were last edited (`git log`). Read the code they describe and follow
their steps, except those for production. Correct what is wrong. An accepted decision in `docs/adr/` is never rewritten: add
a dated status update at its end, and its line in the index. Never edit a generated page or a dated report by hand.

## odd-inputs (Saturday)

One area a week, in turn: the website's pages and their query strings, the enquiry and careers forms, the Super Admin's
forms and imports, the client portal, the signed endpoints under `/api/`, incoming mail and payment webhooks, what people
upload. Send it what nobody planned for: empty, very long, the wrong type, missing and repeated fields, other alphabets, other
time zones, midnight, huge and negative numbers, thousands of variations from a fixed seed, for a few minutes at most and
only on your own machine. For each crash or wrong answer: the smallest input that causes it, the fix, and an ordinary test
with it. One that is a hole on the live site follows the security rule above.
