import { Bell, CalendarClock, ClipboardList, Download, FlaskConical, MessageSquare, Users } from 'lucide-react';

export interface HelpTopic {
  id: string;
  title: string;
  summary: string;
  icon: typeof Bell;
  /** Page where the steps are carried out; also marks the topic matching the current page. */
  href: string;
  linkLabel: string;
  steps: string[];
  tip?: string;
}

export const helpTopics: HelpTopic[] = [
  {
    id: 'studies',
    title: 'Studies & join code',
    summary: 'Create a study and invite people to it',
    icon: FlaskConical,
    href: '/protocols',
    linkLabel: 'Open Studies',
    steps: [
      'Create a study and choose when its schedule starts: on enrollment, or around an anchor event date.',
      'Open the study and write the consent and GDPR text participants see when they join.',
      'Pick the study in the selector at the top, then copy its join code next to the name.',
    ],
    tip: 'Each study is a separate workspace with its own surveys, schedules and participants.',
  },
  {
    id: 'surveys',
    title: 'Surveys',
    summary: 'Build questionnaires and read answers',
    icon: ClipboardList,
    href: '/surveys',
    linkLabel: 'Open Surveys',
    steps: [
      'Choose New survey and add your questions.',
      'Open a survey: Questions, Schedule and Answers are its three tabs. Answers shows who has answered.',
      'Archive a survey you no longer use. Surveys that already have answers cannot be deleted.',
    ],
    tip: 'Short surveys of one to two minutes are easier to answer several times a day.',
  },
  {
    id: 'scheduling',
    title: 'Scheduling',
    summary: 'Send surveys once or automatically',
    icon: CalendarClock,
    href: '/surveys',
    linkLabel: 'Open Surveys',
    steps: [
      'Open a survey, choose the Schedule tab and add a schedule. Everyone who joins the study gets it.',
      'For a single prompt, choose Send once on the same tab. All sends on the Surveys page shows the whole queue.',
      'If people joined before you changed a schedule, choose Apply study schedule to joined participants.',
      'Set a time limit to answer, so an unanswered survey expires and counts as missed.',
    ],
    tip: 'A random time window stops participants from anticipating when it arrives.',
  },
  {
    id: 'participants',
    title: 'Participants',
    summary: 'Invite, follow answer rates, manage',
    icon: Users,
    href: '/participants',
    linkLabel: 'Open Participants',
    steps: [
      'Share the study with Invite (QR poster), or create a personal code with New participant code.',
      'To send a survey directly, select one or more participants and choose Send survey.',
      'Use Details on a row to see one participant, and Message to write to them.',
      'The ••• menu archives a participant (answers are kept) or marks them as a test account.',
      'In the same menu, mark your own trial accounts as test accounts to keep them out of exports.',
    ],
    tip: 'Participants stay anonymous: never ask for a name, email or phone number.',
  },
  {
    id: 'messages',
    title: 'Messages',
    summary: 'Answer participants anonymously',
    icon: MessageSquare,
    href: '/chat',
    linkLabel: 'Open Messages',
    steps: [
      'A red dot on Messages means a participant is waiting for a reply.',
      'Choose the participant on the left to read the conversation. Opening it marks it as read.',
      'Write your reply and send it. It appears in the participant app.',
    ],
    tip: 'You can hide the red dot in Settings, under Notifications.',
  },
  {
    id: 'export',
    title: 'Data export',
    summary: 'Download answers and the codebook',
    icon: Download,
    href: '/export',
    linkLabel: 'Open Data Export',
    steps: [
      'Open Data & privacy, then Data Export.',
      'Download the answers and the codebook as CSV files. An answer rate file is also available.',
      'Test participants are included only if you choose to include them.',
    ],
    tip: 'R and Python starter scripts help you load the files.',
  },
  {
    id: 'alerts',
    title: 'Notifications & settings',
    summary: 'Desktop alerts, theme and time zone',
    icon: Bell,
    href: '/',
    linkLabel: 'Open Overview',
    steps: [
      'Open the gear button at the top right.',
      'Choose the theme, layout density, time zone and clock format.',
      'Under Notifications, turn the unread dot on or off and enable desktop alerts.',
    ],
  },
];
