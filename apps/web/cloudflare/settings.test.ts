import { readFileSync } from "node:fs";
import { PRIVACY_NOTICE_VERSION } from "@vitalos/cms/repo";
import ts from "typescript";
import { describe, expect, it } from "vitest";

const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");
const { vars, secrets } = ts.parseConfigFileTextToJson("wrangler.jsonc", read("../wrangler.jsonc"))
  .config as { vars: Record<string, string>; secrets: { required: string[] } };

describe("the Worker's settings", () => {
  it("records consent against the privacy notice the website shows", () => {
    expect(vars.ENQUIRY_PRIVACY_NOTICE_VERSION).toBe(PRIVACY_NOTICE_VERSION);
  });

  it("holds no secret, only the names of the ones a publish needs", () => {
    for (const name of secrets.required) expect(vars).not.toHaveProperty(name);
  });

  it("gives the build and the running site the same public settings", () => {
    const workflow = read("../../../.github/workflows/website-publish.yml");
    for (const name of [
      "VITALOS_DEPLOY_ENV",
      "NEXT_PUBLIC_SITE_URL",
      "VITALOS_CONTENT_SOURCE",
      "NEXT_PUBLIC_TURNSTILE_SITE_KEY",
      "ASKBRIDGE_SITE_KEY",
      "PAY_CHECKOUT_ORIGIN",
    ]) {
      const built = new RegExp(`^ +${name}: "?([^"\\n]+)"?$`, "m").exec(workflow)?.[1];
      expect(built, name).toBe(vars[name]);
    }
  });
});
