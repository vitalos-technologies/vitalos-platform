/**
 * Pure sitemap publication rules shared by every content source (repo, draft, fixtures and any
 * wrapper). No I/O, no framework imports; the clock is always injected as `today`.
 */
import { isSitemapEligible } from "./gates";
import type { PublicationGates } from "./gates";
import { labTypes, routes } from "../routes";
import type { SitemapEntry } from "./types";

const nonEmpty = (value: string | null | undefined): string | undefined =>
  typeof value === "string" && value.trim() !== "" ? value : undefined;

export interface LabAssetSitemapInput {
  labType?: string | null | undefined;
  updatedAt?: string | null | undefined;
}

/**
 * `/labs/<type>` category entries: only while the Labs gate is open, and only for a known lab
 * type that has at least one sitemap-eligible asset (callers pass the assets they already list,
 * so noindex, non-public and unpublished assets never count). Types come out in canonical
 * `labTypes` order; `lastModified` is the newest asset update of that type.
 */
export function labTypeSitemapEntries(
  assets: readonly LabAssetSitemapInput[],
  gates: PublicationGates,
): SitemapEntry[] {
  if (!isSitemapEligible("labs", gates)) return [];
  const entries: SitemapEntry[] = [];
  for (const type of labTypes) {
    const ofType = assets.filter((asset) => asset.labType === type);
    if (ofType.length === 0) continue;
    const lastModified = ofType
      .map((asset) => nonEmpty(asset.updatedAt))
      .filter((value): value is string => value !== undefined)
      .sort()
      .at(-1);
    entries.push({
      path: routes.labType(type),
      kind: "route",
      ...(lastModified === undefined ? {} : { lastModified }),
    });
  }
  return entries;
}
