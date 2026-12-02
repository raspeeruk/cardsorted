import { cards } from "@/lib/data/cards";

export const US_REG_Z_DISCLAIMER =
  "Rates, fees, and welcome offers change frequently; always verify current terms directly with the card issuer.";

export interface AffiliateConfig {
  disclosureText: string;
  shortDisclosure: string;
  regZDisclaimer: string;
}

export const affiliateConfig: AffiliateConfig = {
  disclosureText:
    "CardSorted is an independent credit card comparison service published by Baxter House Consultants Ltd. We may receive compensation when you apply for credit card offers through tracked partner links on our site. This compensation may affect how and where products appear, including the order in which they appear, but it does not influence our editorial ratings or opinions. Rates, fees, and welcome offers change frequently; always verify current terms directly with the card issuer.",
  shortDisclosure:
    "We may earn a commission when you apply through tracked partner links. Rates, fees, and welcome offers change frequently; always verify current terms directly with the card issuer.",
  regZDisclaimer: US_REG_Z_DISCLAIMER,
};

const SAFE_SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const MAX_SLUG_LENGTH = 80;
const ENV_VAR_PREFIX = "AFFIL_CARDSORTED_";

/**
 * Explicit allowlist of every known card slug in the CardSorted catalog.
 * Only slugs present in this set can resolve an outbound partner redirect.
 */
export const ALLOWED_AFFILIATE_SLUGS: ReadonlySet<string> = new Set(
  cards.map((card) => card.slug)
);

/**
 * Convert an allowlisted card slug into its server-side environment variable name.
 * Example: "chase-sapphire-preferred" -> "AFFIL_CARDSORTED_CHASE_SAPPHIRE_PREFERRED"
 */
export function slugToAffiliateEnvVar(cardSlug: string): string {
  const normalized = cardSlug
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
  return `${ENV_VAR_PREFIX}${normalized}`;
}

export function isAllowedAffiliateSlug(cardSlug: unknown): cardSlug is string {
  if (typeof cardSlug !== "string") return false;
  if (cardSlug.length === 0 || cardSlug.length > MAX_SLUG_LENGTH) return false;
  if (!SAFE_SLUG_PATTERN.test(cardSlug)) return false;
  return ALLOWED_AFFILIATE_SLUGS.has(cardSlug);
}

function isDisallowedHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  if (!host || !host.includes(".") || host.startsWith(".") || host.endsWith(".")) {
    return true;
  }
  if (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    host === "example.com" ||
    host.endsWith(".example.com") ||
    host === "cardsorted.com" ||
    host.endsWith(".cardsorted.com")
  ) {
    return true;
  }
  // Reject IPv4 or IPv6 literal hosts
  if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(host) || host.includes(":")) {
    return true;
  }
  return false;
}

/**
 * Validate a configured partner destination URL.
 * Fail-closed: only explicit, non-placeholder HTTPS URLs to external domains pass.
 */
export function validateAffiliateDestinationUrl(
  rawUrl: string | undefined | null
): string | null {
  if (typeof rawUrl !== "string") return null;
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed === "#") return null;

  // Reject control characters, whitespace, or unreplaced template placeholders
  if (/[\s\u0000-\u001F\u007F]/.test(trimmed)) return null;
  if (/[{}<>]|%(?:7b|7d|3c|3e)/i.test(trimmed)) return null;
  if (/\b(?:placeholder|replace_me|replace_with|todo|your_[a-z0-9_]+)\b/i.test(trimmed)) {
    return null;
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== "https:") return null;
  if (parsed.username !== "" || parsed.password !== "") return null;
  if (isDisallowedHost(parsed.hostname)) return null;

  return parsed.toString();
}

/**
 * Resolve an allowlisted card slug to its validated HTTPS affiliate URL from
 * `AFFIL_CARDSORTED_<UPPER_SNAKE_SLUG>`. Returns null when unconfigured or invalid.
 */
export function resolveAffiliateDestination(
  cardSlug: unknown,
  env: Record<string, string | undefined> = process.env
): string | null {
  if (!isAllowedAffiliateSlug(cardSlug)) return null;
  const envVarName = slugToAffiliateEnvVar(cardSlug);
  return validateAffiliateDestinationUrl(env[envVarName]);
}

/**
 * Return the safe internal `/go/<slug>` redirect path ONLY when a valid
 * `AFFIL_CARDSORTED_*` destination is configured; otherwise null.
 */
export function getAffiliateGoPath(
  cardSlug: unknown,
  env: Record<string, string | undefined> = process.env
): string | null {
  if (!isAllowedAffiliateSlug(cardSlug)) return null;
  const destination = resolveAffiliateDestination(cardSlug, env);
  if (!destination) return null;
  return `/go/${cardSlug}`;
}

export function getAffiliateUrl(
  cardSlug: string,
  env: Record<string, string | undefined> = process.env
): string | null {
  return getAffiliateGoPath(cardSlug, env);
}

export function hasAffiliateLink(
  cardSlug: string,
  env: Record<string, string | undefined> = process.env
): boolean {
  return resolveAffiliateDestination(cardSlug, env) !== null;
}
