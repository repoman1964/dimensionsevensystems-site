/** Site-wide config. */

export const site = {
  name: "Dimension Seven Systems",
  tagline: "Pass the audit. Keep the funding.",
  description:
    "TEFA compliance strategy for Texas private schools. Audit readiness, compliance reviews, cash-flow strategy and policy watch, from someone who has worked inside TEFA since it launched.",
  url: "https://dimensionsevensystems.com",
  locale: "en_US",
  email: "jose@dimensionsevensystems.com",
  legalName: "Dimension Seven Systems",
  legalEntity: "Dimension Seven Systems",
  address: {
    city: "Atlanta",
    region: "GA",
    country: "US",
  },
  founder: {
    name: "Jose",
    title: "Founder & TEFA Compliance Strategist",
  },
  legal: {
    privacyUpdated: "December 19, 2026",
    termsUpdated: "December 19, 2026",
  },
} as const;

export const addressLine = `${site.address.city}, ${site.address.region}`;

/** Approximate TEFA student counts, used on the health-check form. */
export const schoolSizes = [
  "Under 50 TEFA students",
  "50 to 100",
  "100 to 300",
  "300 to 500",
  "500+ or multiple campuses",
  "Not sure yet",
];
