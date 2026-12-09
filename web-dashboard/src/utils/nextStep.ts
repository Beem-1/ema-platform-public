export interface StudyProgress {
  studyId: string;
  scheduleMode: 'enrollment' | 'anchor_event' | 'manual';
  /** Active surveys, the one the researcher is looking at first. */
  surveyIds: string[];
  /** Surveys that have at least one automatic schedule. */
  scheduledSurveyIds: string[];
  participantCount: number;
}

export interface NextStepInfo {
  key: 'survey' | 'schedule' | 'invite' | 'send' | 'follow';
  title: string;
  detail: string;
  cta: string;
  href: string;
}

/** The researcher's path: survey, schedule, invite, follow the answers. */
export function nextStep({ scheduleMode, surveyIds, scheduledSurveyIds, participantCount }: StudyProgress): NextStepInfo {
  const first = surveyIds[0];
  if (!first) {
    return {
      key: 'survey',
      title: 'Create your first survey',
      detail: 'Write the questions participants will answer.',
      cta: 'Create survey',
      href: '/surveys/create',
    };
  }
  const scheduled = surveyIds.find((id) => scheduledSurveyIds.includes(id));
  if (scheduleMode !== 'manual' && !scheduled) {
    return {
      key: 'schedule',
      title: 'Add a schedule',
      detail: 'People who join before there is a schedule get nothing automatically.',
      cta: 'Set schedule',
      href: `/surveys/${first}?tab=schedule`,
    };
  }
  if (participantCount === 0) {
    return {
      key: 'invite',
      title: 'Invite participants',
      detail:
        scheduleMode === 'manual'
          ? 'Share the join link or QR poster. You send each survey yourself.'
          : 'Share the join link or QR poster. Everyone who joins gets the study schedule.',
      cta: 'Invite participants',
      href: '/participants',
    };
  }
  return {
    key: 'follow',
    title: 'Follow the answers',
    detail: 'See who has answered and who has not.',
    cta: 'View answers',
    href: `/surveys/${scheduled ?? first}?tab=responses`,
  };
}

export interface PathState extends StudyProgress {
  /** Prompts ever queued or sent in the study. */
  sendCount: number;
  answerCount: number;
}

export interface PathStep {
  key: 'survey' | 'schedule' | 'participants' | 'send' | 'answers';
  label: string;
  done: boolean;
  href: string;
}

/** The whole study at a glance: its four steps, which are done, and what comes next. */
export function studyPath(state: PathState): { steps: PathStep[]; next: NextStepInfo } {
  const { scheduleMode, surveyIds, scheduledSurveyIds, participantCount, sendCount, answerCount } = state;
  const manual = scheduleMode === 'manual';
  const first = surveyIds[0];
  const scheduled = surveyIds.find((id) => scheduledSurveyIds.includes(id));
  const onSurvey = (tab: string) => (first ? `/surveys/${scheduled ?? first}${tab}` : '/surveys');

  const survey: PathStep = { key: 'survey', label: 'Survey', done: Boolean(first), href: first ? `/surveys/${first}` : '/surveys/create' };
  const people: PathStep = { key: 'participants', label: 'Participants', done: participantCount > 0, href: '/participants' };
  const answers: PathStep = { key: 'answers', label: 'Answers', done: answerCount > 0, href: onSurvey('?tab=responses') };
  const steps: PathStep[] = manual
    ? [survey, people, { key: 'send', label: 'Send', done: sendCount > 0, href: '/participants' }, answers]
    : [survey, { key: 'schedule', label: 'Schedule', done: Boolean(scheduled), href: onSurvey('?tab=schedule') }, people, answers];

  let next = nextStep(state);
  if (manual && next.key === 'follow' && sendCount === 0) {
    next = {
      key: 'send',
      title: 'Send a survey',
      detail: 'This study sends nothing by itself. Select participants and send them a survey.',
      cta: 'Choose participants',
      href: '/participants',
    };
  }
  return { steps, next };
}

/** send: nothing sent yet by hand. auto: a schedule does the sending. manual: sent before, may send again. */
export type SendGuideKind = 'send' | 'auto' | 'manual';

/** What the participant list should say, so it only asks for a hand-sent survey when one is needed. */
export function sendGuide(kind: SendGuideKind, selected: number): { title: string; detail: string; primary: 'select' | 'responses' | 'send' } {
  if (selected > 0) {
    return {
      title: `Next: Send a survey to ${selected} selected`,
      detail:
        kind === 'auto'
          ? 'This is an extra send on top of the schedule. Choose the survey and the time.'
          : 'Choose the survey and send it now or at a time you pick.',
      primary: 'send',
    };
  }
  if (kind === 'send') {
    return {
      title: 'Next: Select participants',
      detail: 'Tick one or more participants in the list. You can then send them a survey directly.',
      primary: 'select',
    };
  }
  return {
    title: 'Next: Follow the answers',
    detail:
      kind === 'auto'
        ? 'The study schedule sends by itself. To send something extra, tick participants in the list.'
        : 'To send another survey, tick participants in the list.',
    primary: 'responses',
  };
}
