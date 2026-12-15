import { JsonLd } from "./JsonLd";
import { siteConfig } from "@/lib/site.config";

export function OrganizationSchema() {
  const data = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: siteConfig.name,
    legalName: siteConfig.publisher.legalName,
    identifier: siteConfig.publisher.companyNumber,
    url: siteConfig.url,
    description: `${siteConfig.name} is a ${siteConfig.voice.companyDescriptor} published by ${siteConfig.publisher.legalName} that helps consumers compare US credit cards by credit tier, spending habits, and rewards.`,
    address: {
      "@type": "PostalAddress",
      streetAddress: siteConfig.publisher.streetAddress,
      addressLocality: siteConfig.publisher.addressLocality,
      postalCode: siteConfig.publisher.postalCode,
      addressCountry: siteConfig.publisher.addressCountry,
    },
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "customer service",
      url: `${siteConfig.url}/about`,
    },
    sameAs: [siteConfig.social.linkedin, siteConfig.social.twitter].filter(
      Boolean
    ),
  };

  return <JsonLd data={data} />;
}
