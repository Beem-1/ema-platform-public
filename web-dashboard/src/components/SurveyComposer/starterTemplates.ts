import type { BuilderQuestion } from './SurveyComposer';

export interface StarterTemplate {
  id: string;
  badge: string;
  title_en: string;
  title_fi: string;
  desc_en: string;
  desc_fi: string;
  triggerType: 'scheduled' | 'event';
  eventLabel_en?: string;
  eventLabel_fi?: string;
  questions: Omit<BuilderQuestion, 'id'>[];
}

// Empty on purpose: the composer shows its Templates button only when this list has entries.
// Add a template here only if its wording is public domain or written for this project
// (see "Questionnaire Licensing" in CLAUDE.md).
export const STARTER_TEMPLATES: StarterTemplate[] = [];
