import { modifyRouteRegex } from "next/dist/lib/redirect-status";
import { compileNonPath, matchHas } from "next/dist/shared/lib/router/utils/prepare-destination";
import { getPathMatch } from "next/dist/shared/lib/router/utils/path-match";
import { describe, expect, it } from "vitest";
import nextConfig from "../../next.config";

const PATHS = ["/", "/about", "/texas/dui-cost", "/embed/california/divorce-cost", "/sitemap.xml"];

async function target(host: string, path: string): Promise<string | null> {
  for (const rule of (await nextConfig.redirects?.()) ?? []) {
    const params = getPathMatch(rule.source, { strict: true, removeUnnamedParams: true, regexModifier: (regex) => modifyRouteRegex(regex, ["/_next"]) })(path);
    const has = params && matchHas({ headers: { host } } as Parameters<typeof matchHas>[0], {}, rule.has, rule.missing);
    if (!has) continue;
    expect("permanent" in rule && rule.permanent).toBe(true);
    const { path: rest = [] } = params as { path?: string[] };
    return compileNonPath(rule.destination.replace("/:path*", `/${rest.join("/")}`), {});
  }
  return null;
}

describe("the old vercel.app address", () => {
  it("sends every page to the same page of the site", async () => {
    for (const path of PATHS) expect(await target("legalcostcalc.vercel.app", path), path).toBe(`https://legalcostcalc.co${path}`);
  });

  it("leaves the site itself, previews and the local server alone", async () => {
    for (const host of ["legalcostcalc.co", "www.legalcostcalc.co", "legalcostcalc-git-x.vercel.app", "localhost:4326"])
      for (const path of PATHS) expect(await target(host, path), host + path).toBeNull();
  });
});
