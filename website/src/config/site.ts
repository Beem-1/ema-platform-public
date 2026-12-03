/**
 * Centralized EMA Hub website & commercial contact configuration.
 * Update these values in one place when launching with final company/domain details.
 */

export const siteConfig = {
  brandName: 'EMA Hub',
  editionLabel: 'Institutional Edition',
  copyrightHolder: 'Konsta Kallio-Mannila',
  copyrightYear: 2026,
  licenseName: 'GNU AGPLv3 + Commercial Licence',
  githubUrl:
    process.env.NEXT_PUBLIC_GITHUB_URL ||
    'https://github.com/ema-hub/ema-platform',
  contactEmail:
    process.env.NEXT_PUBLIC_CONTACT_EMAIL || 'sales@emahub.fi',
  demoDashboardUrl: process.env.NEXT_PUBLIC_DEMO_DASHBOARD_URL || '',
};

export type BrandPresetId =
  | 'botanical-sage'
  | 'nordic-forest'
  | 'university-navy'
  | 'oxford-slate';

export interface BrandPreset {
  id: BrandPresetId;
  name: string;
  exampleOrgFi: string;
  exampleOrgEn: string;
  accent: string;
  accentDeep: string;
  canvas: string;
  ink: string;
  tint: string;
  heroStart: string;
  heroEnd: string;
}

export const BRAND_PRESETS: BrandPreset[] = [
  {
    id: 'botanical-sage',
    name: 'Botanical Sage',
    exampleOrgFi: 'EMA Hub — Kliininen tutkimus',
    exampleOrgEn: 'EMA Hub — Clinical Research',
    accent: '#8BA66B',
    accentDeep: '#46632E',
    canvas: '#EEF1EA',
    ink: '#0F0F0F',
    tint: '#C5D2B5',
    heroStart: '#4B6B36',
    heroEnd: '#8BA66B',
  },
  {
    id: 'nordic-forest',
    name: 'Nordic Forest',
    exampleOrgFi: 'HUS / Hyvinvointialue — Kliininen yksikkö',
    exampleOrgEn: 'Nordic University Hospital — Clinical Unit',
    accent: '#4F7CAC',
    accentDeep: '#2C5278',
    canvas: '#EDF2F6',
    ink: '#0F172A',
    tint: '#C4D7E8',
    heroStart: '#234263',
    heroEnd: '#4F7CAC',
  },
  {
    id: 'university-navy',
    name: 'University Navy',
    exampleOrgFi: 'Helsingin yliopisto — Psykologian osasto',
    exampleOrgEn: 'University of Helsinki — Psychology Dept.',
    accent: '#3B6698',
    accentDeep: '#1E3A5F',
    canvas: '#EFF2F6',
    ink: '#0B1324',
    tint: '#CBD6E4',
    heroStart: '#182F4D',
    heroEnd: '#3B6698',
  },
  {
    id: 'oxford-slate',
    name: 'Oxford Slate',
    exampleOrgFi: 'Tampereen yliopisto — Terveystieteet',
    exampleOrgEn: 'Tampere University — Health Sciences',
    accent: '#64748B',
    accentDeep: '#334155',
    canvas: '#F1F3F5',
    ink: '#111315',
    tint: '#CBD5E1',
    heroStart: '#263241',
    heroEnd: '#64748B',
  },
];
