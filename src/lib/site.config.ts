// ============================================================================
// Site Configuration — CardSorted
// ============================================================================
// SINGLE SOURCE OF TRUTH for all brand-specific values.
// Every component imports from here.
// ============================================================================

export interface Author {
  slug: string;
  name: string;
  credentials: string;
  title: string;
  bio: string;
  expertise: string[];
  education: string;
  linkedin?: string;
}

export interface PublisherInfo {
  legalName: string;
  companyNumber: string;
  registeredAddress: string;
  streetAddress: string;
  addressLocality: string;
  postalCode: string;
  addressCountry: string;
  jurisdiction: string;
}

export interface SiteConfig {
  name: string;
  domain: string;
  url: string;
  tagline: string;
  description: string;
  publisher: PublisherInfo;
  emails: {
    support: string;
    privacy: string;
    legal: string;
  };
  authors: Author[];
  voice: {
    tone: string;
    companyDescriptor: string;
  };
  social: {
    linkedin: string;
    twitter: string;
  };
  analytics: {
    gaId: string;
    gscProperty: string;
  };
}

// ============================================================================
// CardSorted Configuration
// ============================================================================

export const siteConfig: SiteConfig = {
  name: "CardSorted",
  domain: "cardsorted.com",
  url: "https://cardsorted.com",
  tagline: "Every card ranked. Your score, your categories, your match.",
  description:
    "Compare credit cards by credit score, spending category, and rewards. CardSorted ranks every major US credit card so you find the right one in seconds — not hours.",

  publisher: {
    legalName: "Baxter House Consultants Ltd",
    companyNumber: "10247877",
    registeredAddress:
      "132B Petersham Road, Richmond, TW10 6TZ, United Kingdom",
    streetAddress: "132B Petersham Road",
    addressLocality: "Richmond",
    postalCode: "TW10 6TZ",
    addressCountry: "GB",
    jurisdiction: "England and Wales",
  },

  emails: {
    support: "hello@cardsorted.com",
    privacy: "privacy@cardsorted.com",
    legal: "legal@cardsorted.com",
  },

  authors: [
    {
      slug: "editorial-team",
      name: "CardSorted Editorial Team",
      credentials: "Baxter House Consultants Ltd",
      title: "Editorial Research Desk",
      bio: "The CardSorted Editorial Team is published by Baxter House Consultants Ltd (Company No. 10247877). Our desk compiles US credit card comparisons, fee breakdowns, and category guides from publicly available card issuer disclosures and cardmember agreements. Rates, fees, and welcome offers change frequently; always verify current terms directly with the card issuer.",
      expertise: [
        "Credit card rewards and fee comparisons",
        "Public issuer disclosure research",
        "Credit-tier and category card matching",
        "Introductory APR and balance transfer structures",
        "Credit building and secured card basics",
      ],
      education: "Published by Baxter House Consultants Ltd",
    },
  ],

  voice: {
    tone: "direct-no-nonsense",
    companyDescriptor: "credit card comparison service",
  },

  social: {
    linkedin: "",
    twitter: "",
  },

  analytics: {
    gaId: "G-2E96HWXMTE",
    gscProperty: "sc-domain:cardsorted.com",
  },
};

// ============================================================================
// Convenience exports
// ============================================================================

export const SITE_NAME = siteConfig.name;
export const SITE_URL = siteConfig.url;
export const SITE_DESCRIPTION = siteConfig.description;
export const PUBLISHER = siteConfig.publisher;
export const AUTHORS = siteConfig.authors;
