/**
 * Centralized EMA Hub pricing & licensing configuration.
 * All prices are indicative EUR (VAT 0%) and easy to adjust or wire to Stripe Checkout later.
 */

export type PlanId = 'opensource' | 'cloud' | 'institutional';

export interface PricingPlan {
  id: PlanId;
  featured?: boolean;
  monthlyPriceEur: number | null; // null = custom quote
  annualPriceEur: number | null;  // per month when billed annually
  stripePaymentLinkUrl?: string;  // optional future Stripe Checkout / Payment Link
  name: { fi: string; en: string };
  badge: { fi: string; en: string };
  subtitle: { fi: string; en: string };
  priceNote: { fi: string; en: string };
  ctaLabel: { fi: string; en: string };
  highlights: { fi: string[]; en: string[] };
}

export const PRICING_PLANS: PricingPlan[] = [
  {
    id: 'opensource',
    monthlyPriceEur: 0,
    annualPriceEur: 0,
    name: {
      fi: 'Open Source',
      en: 'Open Source',
    },
    badge: {
      fi: 'AGPLv3 · Itse asennettava',
      en: 'AGPLv3 · Self-Hosted',
    },
    subtitle: {
      fi: 'Tutkimusryhmille, joilla on oma IT-tuki ja halu ylläpitää omaa Supabase-instanssia.',
      en: 'For research groups with in-house IT who prefer to host and manage their own Supabase stack.',
    },
    priceNote: {
      fi: 'Ikiaikaisesti ilmainen AGPLv3-lisenssillä',
      en: 'Free forever under GNU AGPLv3',
    },
    ctaLabel: {
      fi: 'Avaa GitHubissa',
      en: 'View on GitHub',
    },
    highlights: {
      fi: [
        'Täysi lähdekoodi: osallistujan PWA + tutkijan työpöytä + tietokanta',
        'Suomi ja englanti valmiina',
        'PostgreSQL Row-Level Security (RLS) -eristys',
        'CSV-vienti ja koodikirja (codebook)',
        'Yhteisötuki ja dokumentaatio',
      ],
      en: [
        'Full source code: Participant PWA + Researcher Dashboard + DB',
        'Finnish and English built in',
        'PostgreSQL Row-Level Security (RLS) isolation',
        'CSV export with automatic codebook',
        'Community documentation & GitHub issues',
      ],
    },
  },
  {
    id: 'cloud',
    featured: true,
    monthlyPriceEur: 290,
    annualPriceEur: 240,
    name: {
      fi: 'Hallinnoitu Tutkimuspilvi',
      en: 'Managed Research Cloud',
    },
    badge: {
      fi: 'Suosituin tutkijoille',
      en: 'Most Popular for Studies',
    },
    subtitle: {
      fi: 'Avaimet käteen -pilvipalvelu EU-alueella. Aloita aineistonkeruu saman päivän aikana ilman palvelinylläpitoa.',
      en: 'Turnkey EU-hosted cloud instance. Launch your EMA study in hours with zero server maintenance.',
    },
    priceNote: {
      fi: '/ kk (alv 0 %) · Laskutus projektikaudelle tai vuosittain',
      en: '/ mo (excl. VAT) · Monthly, annual, or grant-period invoicing',
    },
    ctaLabel: {
      fi: 'Tilaa tai pyydä tarjous',
      en: 'Order or Request Quote',
    },
    highlights: {
      fi: [
        'EU-alueella ylläpidetty tietokanta & automaattiset varmuuskopiot',
        'Esikonfiguroidut Web Push -ilmoitukset (iOS & Android PWA)',
        'GDPR-tietojenkäsittelysopimus (DPA) & tietoturvatiivistelmä',
        'Jopa 3 aktiivista tutkimusta ja 500 osallistujaa',
        'Verkkolaskutus yliopistoille, apurahoille ja hyvinvointialueille',
        'Käyttöönoton opastus ja sähköpostituki tutkijoille',
      ],
      en: [
        'EU-hosted Postgres database with automated daily backups',
        'Pre-configured Web Push notifications (iOS & Android PWA)',
        'GDPR Data Processing Agreement (DPA) & ethics brief',
        'Up to 3 active studies and 500 participants',
        'E-invoicing (PO / cost center) for universities & hospitals',
        'Onboarding walkthrough and researcher email support',
      ],
    },
  },
  {
    id: 'institutional',
    monthlyPriceEur: null,
    annualPriceEur: null,
    name: {
      fi: 'Organisaatio & White-Label',
      en: 'Institutional & White-Label',
    },
    badge: {
      fi: 'Kaupallinen lisenssi',
      en: 'Commercial Licence',
    },
    subtitle: {
      fi: 'Yliopistoille, hyvinvointialueille ja klinikoille: oma brändi, oma domain ja kaupallinen lisenssi ilman AGPLv3-velvoitetta.',
      en: 'For universities, hospital districts, and clinics: custom branding, own domain, and commercial licence without AGPLv3 obligations.',
    },
    priceNote: {
      fi: 'Räätälöity vuosilisenssi tai monivuotinen sopimus',
      en: 'Tailored annual licence or multi-year institutional agreement',
    },
    ctaLabel: {
      fi: 'Pyydä instituutiotarjous',
      en: 'Request Institutional Quote',
    },
    highlights: {
      fi: [
        'Kaupallinen lisenssi (ei AGPLv3-lähdekoodin jakovelvoitetta)',
        'Oma brändäys, logo, väripaletti ja verkkotunnus (White-Label)',
        'Rajoittamaton määrä tutkimuksia ja tutkimusryhmiä',
        'Mahdollisuus EU-pilveen tai organisaation omaan ympäristöön',
        'Palvelutasosopimus (SLA) ja priorisoitu tekninen tuki',
        'Hankinta-, tietoturva- ja eettisen toimikunnan dokumentaatiotuki',
      ],
      en: [
        'Commercial licence (exempt from AGPLv3 source-sharing)',
        'Full white-label branding, custom domain, and palette presets',
        'Unlimited studies, cohorts, and isolated research teams',
        'Deploy in managed EU cloud or your institution’s infrastructure',
        'Service Level Agreement (SLA) and priority engineering support',
        'Procurement, IT security review, and ethics board documentation',
      ],
    },
  },
];
