import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { NextRequest } from "next/server";
import { cards } from "../src/lib/data/cards";
import {
  ALLOWED_AFFILIATE_SLUGS,
  US_REG_Z_DISCLAIMER,
  getAffiliateGoPath,
  getAffiliateUrl,
  hasAffiliateLink,
  isAllowedAffiliateSlug,
  resolveAffiliateDestination,
  slugToAffiliateEnvVar,
  validateAffiliateDestinationUrl,
} from "../src/lib/data/affiliates";
import { siteConfig } from "../src/lib/site.config";
import { GET } from "../src/app/go/[slug]/route";

const REPO_ROOT = path.resolve(__dirname, "..");

test("ALLOWED_AFFILIATE_SLUGS covers every card slug in catalog", () => {
  assert.equal(ALLOWED_AFFILIATE_SLUGS.size, cards.length);
  assert.ok(ALLOWED_AFFILIATE_SLUGS.size >= 100);
  for (const card of cards) {
    assert.equal(
      isAllowedAffiliateSlug(card.slug),
      true,
      `Expected ${card.slug} to be allowlisted`
    );
  }
});

test("slugToAffiliateEnvVar maps card slugs to AFFIL_CARDSORTED_* names", () => {
  assert.equal(
    slugToAffiliateEnvVar("chase-sapphire-preferred"),
    "AFFIL_CARDSORTED_CHASE_SAPPHIRE_PREFERRED"
  );
  assert.equal(
    slugToAffiliateEnvVar("opensky-secured-visa"),
    "AFFIL_CARDSORTED_OPENSKY_SECURED_VISA"
  );
  assert.equal(
    slugToAffiliateEnvVar("capital-one-spark-1-5-percent"),
    "AFFIL_CARDSORTED_CAPITAL_ONE_SPARK_1_5_PERCENT"
  );
});

test("validateAffiliateDestinationUrl fails closed on invalid, non-HTTPS, placeholder, or self URLs", () => {
  const invalidUrls: Array<string | undefined | null> = [
    undefined,
    null,
    "",
    "   ",
    "#",
    "http://partner.anrdoezrs.net/click-123",
    "javascript:alert(1)",
    "data:text/html,<script>alert(1)</script>",
    "ftp://partner.net/offer",
    "https://track.flexlinkspro.com/g.ashx?foid={OFFER_ID}",
    "https://track.flexlinkspro.com/g.ashx?foid=%7BOFFER_ID%7D",
    "https://partner.net/apply/<slug>",
    "https://partner.net/apply/%3Cslug%3E",
    "https://partner.net/REPLACE_ME",
    "https://partner.net/YOUR_LINK_HERE",
    "https://partner.net/placeholder/card",
    "https://example.com/offer",
    "https://user:pass@partner.net/offer",
    "https://partner.net/offer with spaces",
    "https://partner.net/offer\r\nX-Injected: true",
    "https://localhost/offer",
    "https://127.0.0.1/offer",
    "https://[::1]/offer",
    "https://cardsorted.com/go/chase-sapphire-preferred",
    "https://www.cardsorted.com/cards/chase-sapphire-preferred",
  ];

  for (const candidate of invalidUrls) {
    assert.equal(
      validateAffiliateDestinationUrl(candidate),
      null,
      `Expected ${String(candidate)} to be rejected`
    );
  }

  const validUrl =
    "https://www.anrdoezrs.net/click-100999999-12345678?sid=cardsorted";
  assert.equal(validateAffiliateDestinationUrl(`  ${validUrl}  `), validUrl);
});

test("resolveAffiliateDestination and CTA helpers fail closed when unconfigured or malformed", () => {
  const emptyEnv: Record<string, string | undefined> = {};

  assert.equal(
    resolveAffiliateDestination("chase-sapphire-preferred", emptyEnv),
    null
  );
  assert.equal(getAffiliateGoPath("chase-sapphire-preferred", emptyEnv), null);
  assert.equal(getAffiliateUrl("chase-sapphire-preferred", emptyEnv), null);
  assert.equal(hasAffiliateLink("chase-sapphire-preferred", emptyEnv), false);

  // Unknown, uppercase, or traversal slugs must never resolve even if env var exists
  const poisonedEnv: Record<string, string | undefined> = {
    AFFIL_CARDSORTED_EVIL_SLUG: "https://evil.partner.net/steal",
    AFFIL_CARDSORTED_CHASE_SAPPHIRE_PREFERRED:
      "https://track.flexlinkspro.com/g.ashx?foid=101",
  };

  for (const badSlug of [
    "",
    "evil-slug",
    "CHASE-SAPPHIRE-PREFERRED",
    "../chase-sapphire-preferred",
    "chase_sapphire_preferred",
    "chase-sapphire-preferred?next=https://evil.net",
    "a".repeat(100),
    null,
    undefined,
    42,
  ]) {
    assert.equal(
      resolveAffiliateDestination(badSlug, poisonedEnv),
      null,
      `Expected bad slug ${String(badSlug)} to fail closed`
    );
    assert.equal(getAffiliateGoPath(badSlug, poisonedEnv), null);
  }

  assert.equal(
    resolveAffiliateDestination("chase-sapphire-preferred", poisonedEnv),
    "https://track.flexlinkspro.com/g.ashx?foid=101"
  );
  assert.equal(
    getAffiliateGoPath("chase-sapphire-preferred", poisonedEnv),
    "/go/chase-sapphire-preferred"
  );
  assert.equal(
    hasAffiliateLink("chase-sapphire-preferred", poisonedEnv),
    true
  );
});

test("GET /go/[slug] returns 404 with no-store & noindex when unconfigured or malformed", async () => {
  const envKey = "AFFIL_CARDSORTED_OPENSKY_SECURED_VISA";
  const previous = process.env[envKey];
  delete process.env[envKey];

  try {
    const req = new NextRequest("https://cardsorted.com/go/opensky-secured-visa");
    const res = await GET(req, {
      params: Promise.resolve({ slug: "opensky-secured-visa" }),
    });
    assert.equal(res.status, 404);
    assert.match(res.headers.get("cache-control") ?? "", /no-store/i);
    assert.equal(res.headers.get("x-robots-tag"), "noindex, nofollow");

    // Malformed / unknown slug
    const badRes = await GET(
      new NextRequest("https://cardsorted.com/go/..%2Fsecret"),
      { params: Promise.resolve({ slug: "../secret" }) }
    );
    assert.equal(badRes.status, 404);
    assert.match(badRes.headers.get("cache-control") ?? "", /no-store/i);
    assert.equal(badRes.headers.get("x-robots-tag"), "noindex, nofollow");

    // Rejecting params promise must return 404 cleanly without throwing
    const brokenRes = await GET(req, {
      params: Promise.reject(new Error("malformed params")),
    });
    assert.equal(brokenRes.status, 404);
    assert.match(brokenRes.headers.get("cache-control") ?? "", /no-store/i);
    assert.equal(brokenRes.headers.get("x-robots-tag"), "noindex, nofollow");

    // Placeholder / non-HTTPS env value must still fail closed with 404
    process.env[envKey] = "http://insecure.partner.net/click";
    const httpRes = await GET(req, {
      params: Promise.resolve({ slug: "opensky-secured-visa" }),
    });
    assert.equal(httpRes.status, 404);

    process.env[envKey] = "https://partner.net/click?sub={SUB_ID}";
    const placeholderRes = await GET(req, {
      params: Promise.resolve({ slug: "opensky-secured-visa" }),
    });
    assert.equal(placeholderRes.status, 404);
  } finally {
    if (previous === undefined) {
      delete process.env[envKey];
    } else {
      process.env[envKey] = previous;
    }
  }
});

test("GET /go/[slug] returns 302 with security headers for configured HTTPS partner URL", async () => {
  const envKey = "AFFIL_CARDSORTED_OPENSKY_SECURED_VISA";
  const previous = process.env[envKey];
  const partnerUrl = "https://track.flexlinkspro.com/g.ashx?foid=12345&trid=999";
  process.env[envKey] = partnerUrl;

  try {
    const req = new NextRequest("https://cardsorted.com/go/opensky-secured-visa");
    const res = await GET(req, {
      params: Promise.resolve({ slug: "opensky-secured-visa" }),
    });
    assert.equal(res.status, 302);
    assert.equal(res.headers.get("location"), partnerUrl);
    assert.match(res.headers.get("cache-control") ?? "", /no-store/i);
    assert.equal(res.headers.get("x-robots-tag"), "noindex, nofollow");
    assert.equal(
      res.headers.get("referrer-policy"),
      "no-referrer-when-downgrade"
    );
  } finally {
    if (previous === undefined) {
      delete process.env[envKey];
    } else {
      process.env[envKey] = previous;
    }
  }
});

test("compliance guardrails: entity, editorial attribution, no sale banner, no stale claims", () => {
  assert.equal(siteConfig.publisher.legalName, "Baxter House Consultants Ltd");
  assert.equal(siteConfig.publisher.companyNumber, "10247877");
  assert.equal(
    siteConfig.publisher.registeredAddress,
    "132B Petersham Road, Richmond, TW10 6TZ, United Kingdom"
  );
  assert.equal(siteConfig.authors.length, 1);
  assert.equal(siteConfig.authors[0]?.name, "CardSorted Editorial Team");
  assert.match(US_REG_Z_DISCLAIMER, /verify current terms directly/i);

  // Domain sale notice component must be deleted
  assert.equal(
    fs.existsSync(path.join(REPO_ROOT, "src/components/DomainSaleNotice.tsx")),
    false
  );
  assert.equal(
    fs.existsSync(
      path.join(REPO_ROOT, "src/components/DomainSaleNotice.module.css")
    ),
    false
  );

  // Scan all files in src/ for prohibited strings
  const banned =
    /two cores|operations ltd|rachel torres|david chen|nina patel|\bcfp\b|\bcfa\b|\bafc\b|re-verified monthly|verified monthly|updated monthly|reviewed monthly|verified this month|domainsalenotice|this domain is for sale|https:\/\/www\.cardsorted\.com\/go\/|\/authors\//i;

  const violations: string[] = [];
  function walk(dir: string) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(fullPath);
      } else {
        const content = fs.readFileSync(fullPath, "utf8");
        const match = content.match(banned);
        if (match) {
          violations.push(
            `${path.relative(REPO_ROOT, fullPath)} matched "${match[0]}"`
          );
        }
      }
    }
  }

  walk(path.join(REPO_ROOT, "src"));
  assert.deepEqual(violations, []);
});
