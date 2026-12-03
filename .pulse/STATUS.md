---
pulse: status/1
project: platform
name: Vitalos Platform
repo: vitalos-technologies/vitalos-platform
visibility: public
stage: Live
health: red
progress: 74
updated: 2026-12-03
updated_by: session_014Kmrfe23BAmyJGugSGVk7Z (research)
---

# Vitalos Platform: status

## Summary
Health red since 3 Dec 2026: the website and the Super Admin are both down for billing reasons, not code (hosting accounts need payment). Monorepo behind the live vitalos.co.uk website (Next.js on Vercel), the internal Django Super Admin and the client portal. The AI & Data launch milestone (VAD-001 to VAD-010), the AI-assisted admin workspace and the client portal are built and live; the site assistant moved to Askbridge (ADR-045).

## Now
- Owner approved every open owner item on 3 Dec 2026; work that does not need the hosting back is done or in review, the rest is prepared in docs/ai-data/operations/activation-2026-12.md
- #87 Health & Care launch brought up to date and held until the Super Admin hosting is back

## Next
- When hosting is back: production test enquiry (VAD-003), Turnstile keys, live AI, retention dry-run check then enforcement, merge #87
- WS-006 remainder: per-milestone tasks and test cases, AI-drafted progress summaries with human approval
- PORTAL-14 later phases: email OTP, contractual e-signature, live monitoring, retention jobs
- Other follow-ups: tracked privately on Pulse.

## Needs Temitope
- Tracked privately on Pulse (this repository is public).

## Blockers
- Tracked privately on Pulse (this repository is public).

## Links
- Website: https://vitalos.co.uk
- AI & Data: https://vitalos.co.uk/ai-data
- Askbridge: https://askbridge.vitalos.co.uk
