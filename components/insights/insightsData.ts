import Ionicons from '@expo/vector-icons/Ionicons';

export type InsightPlatform =
  | 'gmail'
  | 'x'
  | 'linkedin'
  | 'instagram'
  | 'whatsapp'
  | 'calendar'
  | 'outlook'
  | 'slack'
  | 'youtube';

export type InsightCategory = 'Email' | 'Socials' | 'Calendar';

export type InsightFilter = 'All' | 'Priority' | InsightCategory;

export type ConnectedAccount = {
  id: InsightPlatform;
  name: string;
  handle: string;
  tagline: string;
  icon: keyof typeof Ionicons.glyphMap;
  connected: boolean;
};

export type InsightEntry = {
  id: string;
  platform: InsightPlatform;
  category: InsightCategory;
  sourceLabel: string;
  sender: string;
  timeAgo: string;
  title: string;
  summary: string;
  sourceSnippet: string;
  actionLabel: string;
  prompt: string;
  isPriority: boolean;
  handled: boolean;
};

export const INSIGHT_FILTERS: InsightFilter[] = [
  'All',
  'Priority',
  'Email',
  'Socials',
  'Calendar',
];

export function getPlatformIcon(
  platform: InsightPlatform
): keyof typeof Ionicons.glyphMap {
  switch (platform) {
    case 'gmail':
      return 'mail-outline';
    case 'x':
      return 'logo-twitter';
    case 'linkedin':
      return 'logo-linkedin';
    case 'instagram':
      return 'logo-instagram';
    case 'whatsapp':
      return 'logo-whatsapp';
    case 'calendar':
      return 'calendar-outline';
    case 'outlook':
      return 'mail-open-outline';
    case 'slack':
      return 'logo-slack';
    case 'youtube':
      return 'logo-youtube';
  }
}

export function createInitialAccounts(): ConnectedAccount[] {
  return [
    {
      id: 'gmail',
      name: 'Gmail',
      handle: 'lawrencejr@gmail.com',
      tagline: 'Emails, deadlines and receipts',
      icon: 'mail-outline',
      connected: true,
    },
    {
      id: 'calendar',
      name: 'Google Calendar',
      handle: 'lawrencejr@gmail.com',
      tagline: 'Meetings and conflicts',
      icon: 'calendar-outline',
      connected: true,
    },
    {
      id: 'x',
      name: 'X',
      handle: '@lawrencejr',
      tagline: 'Mentions, replies and reach',
      icon: 'logo-twitter',
      connected: true,
    },
    {
      id: 'linkedin',
      name: 'LinkedIn',
      handle: 'Lawrence Jr.',
      tagline: 'Messages and connection requests',
      icon: 'logo-linkedin',
      connected: true,
    },
    {
      id: 'whatsapp',
      name: 'WhatsApp',
      handle: 'Synced',
      tagline: 'Group chats and unread threads',
      icon: 'logo-whatsapp',
      connected: true,
    },
    {
      id: 'instagram',
      name: 'Instagram',
      handle: '',
      tagline: 'DMs and collab requests',
      icon: 'logo-instagram',
      connected: false,
    },
    {
      id: 'outlook',
      name: 'Outlook',
      handle: '',
      tagline: 'Work email and invites',
      icon: 'mail-open-outline',
      connected: false,
    },
    {
      id: 'slack',
      name: 'Slack',
      handle: '',
      tagline: 'Team channels and mentions',
      icon: 'logo-slack',
      connected: false,
    },
    {
      id: 'youtube',
      name: 'YouTube',
      handle: '',
      tagline: 'Comments and channel activity',
      icon: 'logo-youtube',
      connected: false,
    },
  ];
}

export function createInitialInsights(): InsightEntry[] {
  return [
    {
      id: 'ins-1',
      platform: 'gmail',
      category: 'Email',
      sourceLabel: 'Gmail',
      sender: 'NJFP Portal',
      timeAgo: '12m ago',
      title: 'Verification documents due by 5:00 PM',
      summary:
        'NJFP sent an urgent reminder asking you to upload your signed verification form before 5:00 PM today.',
      sourceSnippet:
        '"Dear Lawrence, please ensure your updated verification documents and ID scan are submitted via the NJFP portal no later than 5:00 PM WAT today to avoid delays."',
      actionLabel: 'Draft reply',
      prompt: 'Help me review the NJFP email and draft my document submission.',
      isPriority: true,
      handled: false,
    },
    {
      id: 'ins-2',
      platform: 'x',
      category: 'Socials',
      sourceLabel: 'X',
      sender: '@lawrencejr · Post',
      timeAgo: '28m ago',
      title: 'Your AI workflow post hit 14.2K views',
      summary:
        '3 founders replied asking how you structured Veda’s voice memory stack—engagement is peaking right now.',
      sourceSnippet:
        '@dev_tolu: "Cleanest mobile AI UX I’ve seen this month. Are you using Convex + Expo Router under the hood?" (+2 similar replies)',
      actionLabel: 'Draft reply',
      prompt:
        'Draft a concise, helpful reply to the founders asking about Veda on X.',
      isPriority: true,
      handled: false,
    },
    {
      id: 'ins-3',
      platform: 'calendar',
      category: 'Calendar',
      sourceLabel: 'Calendar',
      sender: 'Smart conflict check',
      timeAgo: '45m ago',
      title: '11:30 AM sync overlaps a call invite',
      summary:
        'Your Product design sync with the Veda team clashes with a tentative partner call. Moving the call to 2:00 PM frees your morning.',
      sourceSnippet:
        'Conflict: "Product design sync (11:30 AM–12:15 PM)" vs "Partner Intro Call [Tentative] (11:30 AM–12:00 PM)"',
      actionLabel: 'Reschedule',
      prompt:
        'Move the tentative 11:30 AM partner call invite to 2:00 PM today.',
      isPriority: true,
      handled: false,
    },
    {
      id: 'ins-4',
      platform: 'linkedin',
      category: 'Socials',
      sourceLabel: 'LinkedIn',
      sender: 'Tunde Adeyemi · DM',
      timeAgo: '1h ago',
      title: 'Follow-up on your AI product concepts',
      summary:
        'A product lead from Lagos reached out asking if you are free next week to chat about AI assistant design patterns.',
      sourceSnippet:
        '"Hey Lawrence, loved your latest portfolio breakdown. Would you be open to a quick 20-minute coffee chat next Tuesday?"',
      actionLabel: 'Reply to DM',
      prompt:
        'Draft a warm LinkedIn reply to Tunde Adeyemi suggesting Tuesday afternoon.',
      isPriority: false,
      handled: false,
    },
    {
      id: 'ins-5',
      platform: 'whatsapp',
      category: 'Socials',
      sourceLabel: 'WhatsApp',
      sender: 'Veda Core Group',
      timeAgo: '2h ago',
      title: '3 unread messages ready for sign-off',
      summary:
        'Your team finalized the onboarding copy and shared two updated splash icon previews waiting on your approval.',
      sourceSnippet:
        'Ada: "Uploaded v3 copy + warm cream splash screen. @Lawrencejr let us know if we should ship to TestFlight tonight."',
      actionLabel: 'Summarize chat',
      prompt:
        'Summarize the 3 unread messages in Veda Core Group and draft my approval.',
      isPriority: false,
      handled: false,
    },
    {
      id: 'ins-6',
      platform: 'gmail',
      category: 'Email',
      sourceLabel: 'Gmail',
      sender: 'Air Peace',
      timeAgo: '4h ago',
      title: 'Abuja → Lagos check-in is now open',
      summary:
        'Online check-in opened for tomorrow’s 8:15 AM flight. Your boarding pass and terminal details are saved.',
      sourceSnippet:
        '"Check-in is open for flight P4-7121 (ABV → LOS) departing tomorrow at 08:15 AM from Domestic Terminal."',
      actionLabel: 'Add to schedule',
      prompt:
        'Add my 8:15 AM Abuja to Lagos flight and airport buffer to tomorrow’s schedule.',
      isPriority: false,
      handled: false,
    },
    {
      id: 'ins-7',
      platform: 'instagram',
      category: 'Socials',
      sourceLabel: 'Instagram',
      sender: '@techwithmaya · Request',
      timeAgo: '5h ago',
      title: 'Creator collab request in DM Requests',
      summary:
        'A tech creator (48K followers) wants to feature Veda in a weekend productivity apps reel.',
      sourceSnippet:
        '"Hi! Huge fan of minimal productivity tools—would love to feature Veda in my upcoming iOS workflow reel if you have a TestFlight link."',
      actionLabel: 'Review DM',
      prompt:
        'Help me reply to @techwithmaya on Instagram with a friendly TestFlight invite.',
      isPriority: false,
      handled: false,
    },
  ];
}
