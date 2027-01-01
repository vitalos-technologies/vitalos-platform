import { describe, expect, it } from "vitest";
import { toOneAddress } from "./one-address";

const goesTo = (url: string) => toOneAddress(new URL(url))?.headers.get("location") ?? null;

describe("the website has one address", () => {
  it("sends www and http there, with the path and the question", () => {
    expect(goesTo("https://www.vitalos.co.uk/contact?a=1&b=2")).toBe(
      "https://vitalos.co.uk/contact?a=1&b=2",
    );
    expect(goesTo("http://vitalos.co.uk/")).toBe("https://vitalos.co.uk/");
    expect(goesTo("http://www.vitalos.co.uk/about")).toBe("https://vitalos.co.uk/about");
    expect(toOneAddress(new URL("http://vitalos.co.uk/"))?.status).toBe(308);
  });

  it("leaves the right address, the test address and a look-alike alone", () => {
    expect(goesTo("https://vitalos.co.uk/contact")).toBeNull();
    expect(goesTo("http://localhost:8787/")).toBeNull();
    expect(goesTo("https://vitalos-web.example.workers.dev/")).toBeNull();
    expect(goesTo("https://www.vitalos.co.uk.example.com/")).toBeNull();
  });
});
