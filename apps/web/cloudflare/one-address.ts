/**
 * The website has one address, https://vitalos.co.uk (ADR-057). Vercel sent visitors of http:// and of
 * www.vitalos.co.uk there by itself; on Cloudflare the Worker does it. Null when the address is right already,
 * and on the Worker's own test address.
 */
export function toOneAddress(url: URL): Response | null {
  const ours = url.hostname === "vitalos.co.uk" || url.hostname === "www.vitalos.co.uk";
  if (!ours || (url.protocol === "https:" && url.hostname === "vitalos.co.uk")) return null;
  return new Response(null, {
    status: 308,
    headers: { location: `https://vitalos.co.uk${url.pathname}${url.search}` },
  });
}
