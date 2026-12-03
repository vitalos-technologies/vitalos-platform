import { describe, expect, it } from "vitest";
import { evaluateGates } from "./gates";
import { labTypeSitemapEntries } from "./sitemap-rules";

describe("labTypeSitemapEntries", () => {
  const assets = [
    { labType: "experiments", updatedAt: "2026-02-01" },
    { labType: "experiments", updatedAt: "2026-03-01" },
    { labType: "research" },
    { labType: "bogus", updatedAt: "2026-01-01" },
    { labType: null },
  ];
  it("lists known types with assets in canonical order while the gate is open", () => {
    expect(labTypeSitemapEntries(assets, evaluateGates({ labs: 1 }))).toEqual([
      { path: "/labs/research", kind: "route" },
      { path: "/labs/experiments", kind: "route", lastModified: "2026-03-01" },
    ]);
  });
  it("lists nothing when the gate is closed or there are no assets", () => {
    expect(labTypeSitemapEntries(assets, evaluateGates())).toEqual([]);
    expect(labTypeSitemapEntries([], evaluateGates({ labs: 1 }))).toEqual([]);
  });
});
