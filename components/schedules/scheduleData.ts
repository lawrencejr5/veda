import type { Doc } from '@/convex/_generated/dataModel';

export type ScheduleCategory = 'Work' | 'Personal' | 'Focus';

export type ScheduleItem = {
  id: string;
  dateKey: string; // YYYY-MM-DD
  title: string;
  time: string; // e.g. "7:00 AM"
  startMinutes?: number;
  duration: string; // e.g. "30m"
  durationMinutes?: number;
  location?: string;
  notes?: string;
  category: ScheduleCategory;
  completed: boolean;
  isPriority?: boolean;
};

export function formatMinutesToTime(startMinutes: number): string {
  const clamped = Math.max(0, Math.min(1439, Math.round(startMinutes)));
  const h24 = Math.floor(clamped / 60);
  const mins = String(clamped % 60).padStart(2, '0');
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 || 12;
  return `${h12}:${mins} ${period}`;
}

export function formatDurationMinutes(minutes: number): string {
  const safe = Math.max(5, Math.round(minutes));
  if (safe < 60) return `${safe}m`;
  const hrs = Math.floor(safe / 60);
  const rem = safe % 60;
  return rem === 0 ? `${hrs}h` : `${hrs}h ${rem}m`;
}

export function mapConvexScheduleToItem(doc: Doc<'schedules'>): ScheduleItem {
  return {
    id: doc._id,
    dateKey: doc.dateKey,
    title: doc.title,
    time: formatMinutesToTime(doc.startMinutes),
    startMinutes: doc.startMinutes,
    duration: formatDurationMinutes(doc.durationMinutes),
    durationMinutes: doc.durationMinutes,
    location: doc.location,
    notes: doc.notes,
    category: doc.category,
    completed: doc.completed,
    isPriority: doc.isPriority,
  };
}

export const WEEKDAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function toDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function fromDateKey(dateKey: string): Date {
  const [year, month, day] = dateKey.split('-').map(Number);
  return new Date(year, (month ?? 1) - 1, day ?? 1);
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

export function addMonths(date: Date, months: number): Date {
  const next = new Date(date.getFullYear(), date.getMonth() + months, 1);
  return next;
}

export function getStartOfWeek(date: Date): Date {
  const day = date.getDay(); // 0 = Sun, 1 = Mon ... 6 = Sat
  const diffToMonday = day === 0 ? -6 : 1 - day;
  return addDays(
    new Date(date.getFullYear(), date.getMonth(), date.getDate()),
    diffToMonday
  );
}

export function getWeekDays(anchorDate: Date): Date[] {
  const start = getStartOfWeek(anchorDate);
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

export function getMonthGridDays(monthAnchor: Date): {
  date: Date;
  inCurrentMonth: boolean;
}[] {
  const year = monthAnchor.getFullYear();
  const month = monthAnchor.getMonth();
  const firstOfMonth = new Date(year, month, 1);
  const startOfGrid = getStartOfWeek(firstOfMonth);
  const lastOfMonth = new Date(year, month + 1, 0);

  // Determine whether we need 5 or 6 rows
  const daysFromGridStart = Math.round(
    (lastOfMonth.getTime() - startOfGrid.getTime()) / (1000 * 60 * 60 * 24)
  );
  const totalCells = daysFromGridStart + 1 <= 35 ? 35 : 42;

  return Array.from({ length: totalCells }, (_, i) => {
    const date = addDays(startOfGrid, i);
    return {
      date,
      inCurrentMonth: date.getMonth() === month,
    };
  });
}

export function formatMonthYear(date: Date): string {
  return date.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });
}

export function formatDayHeading(dateKey: string): string {
  const todayKey = toDateKey(new Date());
  const tomorrowKey = toDateKey(addDays(new Date(), 1));
  const yesterdayKey = toDateKey(addDays(new Date(), -1));

  if (dateKey === todayKey) return 'Today';
  if (dateKey === tomorrowKey) return 'Tomorrow';
  if (dateKey === yesterdayKey) return 'Yesterday';

  const date = fromDateKey(dateKey);
  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

export function formatTimeFromDate(date: Date): string {
  let hours = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const period = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12 || 12;
  return `${hours}:${minutes} ${period}`;
}

export function parseTimeToMinutes(timeStr: string): number {
  const match = timeStr.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return 0;
  let hours = Number(match[1]);
  const minutes = Number(match[2]);
  const period = match[3].toUpperCase();
  if (period === 'PM' && hours !== 12) hours += 12;
  if (period === 'AM' && hours === 12) hours = 0;
  return hours * 60 + minutes;
}

export function createInitialSchedules(): ScheduleItem[] {
  const today = new Date();
  const todayKey = toDateKey(today);
  const tomorrowKey = toDateKey(addDays(today, 1));
  const twoDaysKey = toDateKey(addDays(today, 2));
  const yesterdayKey = toDateKey(addDays(today, -1));

  return [
    {
      id: 'sched-1',
      dateKey: todayKey,
      title: 'Meeting with Nyesom Wike',
      time: '7:00 AM',
      duration: '30m',
      location: 'Abuja Office · High priority',
      category: 'Work',
      completed: false,
      isPriority: true,
    },
    {
      id: 'sched-2',
      dateKey: todayKey,
      title: 'Product design sync with the Veda team',
      time: '11:30 AM',
      duration: '45m',
      location: 'Google Meet',
      category: 'Work',
      completed: false,
    },
    {
      id: 'sched-3',
      dateKey: todayKey,
      title: 'Submit NJFP verification documents',
      time: '2:00 PM',
      duration: '20m',
      location: 'Before 5:00 PM deadline',
      category: 'Personal',
      completed: false,
      isPriority: true,
    },
    {
      id: 'sched-4',
      dateKey: todayKey,
      title: 'Evening wrap-up & tomorrow’s plan',
      time: '6:00 PM',
      duration: '15m',
      location: 'Daily reflection',
      category: 'Focus',
      completed: false,
    },
    {
      id: 'sched-5',
      dateKey: tomorrowKey,
      title: 'Deep work block: AI insights flow',
      time: '9:00 AM',
      duration: '2h',
      location: 'Do Not Disturb',
      category: 'Focus',
      completed: false,
      isPriority: true,
    },
    {
      id: 'sched-6',
      dateKey: tomorrowKey,
      title: 'Weekly sprint check-in',
      time: '3:00 PM',
      duration: '30m',
      location: 'Zoom',
      category: 'Work',
      completed: false,
    },
    {
      id: 'sched-7',
      dateKey: twoDaysKey,
      title: 'Dentist appointment',
      time: '10:00 AM',
      duration: '45m',
      location: 'Victoria Island Clinic',
      category: 'Personal',
      completed: false,
    },
    {
      id: 'sched-8',
      dateKey: yesterdayKey,
      title: 'Finalize Veda color system & home layout',
      time: '1:00 PM',
      duration: '1h',
      location: 'Studio',
      category: 'Work',
      completed: true,
    },
  ];
}
