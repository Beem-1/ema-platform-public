import { Download, History, LayoutDashboard, FolderKanban, ClipboardList, Users, MessageSquare } from 'lucide-react';

export const primaryNavItems = [
  { href: '/', label: 'Home' },
  { href: '/protocols', label: 'Studies' },
  { href: '/surveys', label: 'Surveys' },
  { href: '/participants', label: 'Participants' },
  { href: '/chat', label: 'Messages' },
];

export const governanceNavItems = [
  { href: '/export', label: 'Data Export', icon: Download },
  { href: '/activity', label: 'Activity Log', icon: History },
];

export const navIcons: Record<string, typeof Download> = {
  '/': LayoutDashboard,
  '/protocols': FolderKanban,
  '/surveys': ClipboardList,
  '/participants': Users,
  '/chat': MessageSquare,
};

export function getBreadcrumbs(pathname: string | null): { label: string; href?: string }[] | null {
  if (!pathname) return null;
  if (pathname.startsWith('/protocols/')) {
    return [
      { label: 'Studies', href: '/protocols' },
      { label: 'Study Settings' },
    ];
  }
  if (pathname === '/surveys/create') {
    return [
      { label: 'Surveys', href: '/surveys' },
      { label: 'New survey' },
    ];
  }
  if (pathname.startsWith('/surveys/') && pathname.endsWith('/edit')) {
    const id = pathname.split('/')[2];
    return [
      { label: 'Surveys', href: '/surveys' },
      { label: 'Survey', href: `/surveys/${id}` },
      { label: 'Edit Survey' },
    ];
  }
  if (pathname.startsWith('/surveys/')) {
    return [
      { label: 'Surveys', href: '/surveys' },
      { label: 'Survey' },
    ];
  }
  if (pathname === '/schedules') {
    return [
      { label: 'Surveys', href: '/surveys' },
      { label: 'All sends' },
    ];
  }
  return null;
}
