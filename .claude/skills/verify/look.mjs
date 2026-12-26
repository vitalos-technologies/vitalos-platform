// Opens pages in a real browser and says what is wrong with each: an error answer, an error in the console, a file that is
// missing, a page that scrolls sideways. Saves a picture of each in care/look/ (gitignored): open it, a clean exit is not proof.
//   node .claude/skills/verify/look.mjs http://localhost:3000 /contact /products [--wide] [--as staff@example.test]
// --as: signs in to the Super Admin, or to the client portal when the first page starts with /portal, with the password in
// LOOK_PASSWORD. A member of staff without an authenticator gets one, and the session is kept for the next run.
// CHROMIUM: a browser that is already installed; else the one `corepack pnpm exec playwright install chromium` fetched.
import { createHmac } from "node:crypto";
import { existsSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { join, relative } from "node:path";

const args = process.argv.slice(2);
const wide = args.includes("--wide");
const at = args.indexOf("--as");
const who = at >= 0 ? args.splice(at, 2)[1] : null;
const [base, ...paths] = args.filter((a) => a !== "--wide");
if (!base || !paths.length)
  throw new Error("say the address and at least one page: http://localhost:3000 /contact");
const root = join(import.meta.dirname, "../../..");
const { chromium } = createRequire(join(root, "package.json"))("@playwright/test");
const out = join(root, "care/look");
mkdirSync(out, { recursive: true });

/** The six digits an authenticator app would show now (RFC 6238). */
function digits(secret) {
  const bits = [...secret.replace(/\s/g, "")]
    .map((c) => "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567".indexOf(c).toString(2).padStart(5, "0"))
    .join("");
  const key = Buffer.from(bits.match(/.{8}/g).map((b) => parseInt(b, 2)));
  const count = Buffer.alloc(8);
  count.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30_000)));
  const mac = createHmac("sha1", key).update(count).digest();
  return String((mac.readUInt32BE(mac.at(-1) & 15) & 0x7fffffff) % 1_000_000).padStart(6, "0");
}

async function signIn(context, signInPage) {
  const page = await context.newPage();
  await page.goto(base + signInPage);
  await page.getByLabel("Email").fill(who);
  await page.locator('input[type="password"]').fill(process.env.LOOK_PASSWORD ?? "");
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForLoadState("networkidle");
  if (page.url().includes("/2fa/setup/")) {
    const secret = await page.getByTestId("totp-secret").innerText();
    await page.getByLabel("6-digit code").fill(digits(secret)); // sends itself at the sixth digit
    await page.waitForURL((url) => !url.pathname.includes("/2fa/"));
  }
  const where = new URL(page.url()).pathname;
  if (/sign-in|login/.test(where)) throw new Error(`${who} is not signed in: still at ${where}`);
  await page.close();
}

// A server that was started a moment ago: wait for it, two minutes at most.
for (let left = 120; !(await fetch(base).catch(() => null)); left--) {
  if (!left) throw new Error(`nothing answers at ${base}: read what the server printed`);
  await new Promise((done) => setTimeout(done, 1000));
}

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined });
const kept = who && join(out, `${who.replace(/[^a-z0-9]+/gi, "-")}.json`);
const context = await browser.newContext({
  viewport: wide ? { width: 1440, height: 900 } : { width: 390, height: 844 },
  locale: "en-GB",
  timezoneId: "Europe/London",
  reducedMotion: "reduce", // or a full-page picture is blank below the fold
  storageState: kept && existsSync(kept) ? kept : undefined,
});
if (kept && !existsSync(kept)) {
  await signIn(context, paths[0].startsWith("/portal") ? "/portal/sign-in/" : "/login/");
  await context.storageState({ path: kept });
}
let bad = 0;
for (const path of paths) {
  const page = await context.newPage();
  const wrong = [];
  page.on(
    "console",
    (m) => m.type() === "error" && wrong.push(`console: ${m.text().slice(0, 200)}`),
  );
  page.on("pageerror", (e) => wrong.push(`script: ${String(e).slice(0, 200)}`));
  page.on(
    "response",
    (r) => r.status() >= 400 && wrong.push(`${r.status()} ${r.url().slice(0, 160)}`),
  );
  await page.goto(base + path, { waitUntil: "load", timeout: 90_000 });
  await page.waitForLoadState("networkidle", { timeout: 8_000 }).catch(() => {}); // a page that keeps polling never is
  const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  if (over > 1) wrong.push(`scrolls sideways by ${over} px`);
  const landed = new URL(page.url()).pathname;
  if (who && /sign-in|\/login\//.test(landed))
    wrong.push("asked to sign in again: delete the .json in care/look/");
  const name = path.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "") || "home";
  const file = join(out, `${name}${wide ? "-wide" : ""}.png`);
  await page.screenshot({ path: file, fullPage: true });
  console.log(
    `${wrong.length ? "WRONG" : "ok"}  ${path} -> ${landed}  "${await page.title()}"  ${relative(process.cwd(), file)}`,
  );
  for (const w of wrong) console.log(`       ${w}`);
  bad += wrong.length ? 1 : 0;
  await page.close();
}
await browser.close();
process.exitCode = bad ? 1 : 0;
