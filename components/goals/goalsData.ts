import { addDays, fromDateKey, toDateKey } from '@/components/schedules/scheduleData';
import type { Doc } from '@/convex/_generated/dataModel';

export type GoalCategory = 'Career' | 'Health' | 'Personal' | 'Finance';

export type GoalFilter = 'All' | 'Active' | 'Completed';

export type GoalMilestone = {
  id: string;
  title: string;
  done: boolean;
};

export type GoalItem = {
  id: string;
  title: string;
  description: string;
  category: GoalCategory;
  targetDateKey: string; // YYYY-MM-DD
  milestones: GoalMilestone[];
};

export type ConvexHydratedGoal = Doc<'goals'> & {
  subgoals: Doc<'subgoals'>[];
};

export function mapConvexGoalToGoalItem(goal: ConvexHydratedGoal): GoalItem {
  return {
    id: goal._id,
    title: goal.title,
    description: goal.description ?? '',
    category: goal.category,
    targetDateKey: goal.targetDateKey,
    milestones: goal.subgoals.map((s) => ({
      id: s._id,
      title: s.title,
      done: s.done,
    })),
  };
}

export const GOAL_FILTERS: GoalFilter[] = ['All', 'Active', 'Completed'];

export const GOAL_CATEGORIES: GoalCategory[] = [
  'Career',
  'Health',
  'Personal',
  'Finance',
];

export function getGoalProgress(goal: GoalItem): number {
  if (goal.milestones.length === 0) return 0;
  const completed = goal.milestones.filter((m) => m.done).length;
  return Math.round((completed / goal.milestones.length) * 100);
}

export function isGoalCompleted(goal: GoalItem): boolean {
  return (
    goal.milestones.length > 0 && goal.milestones.every((m) => m.done)
  );
}

export function getTimelineInfo(goal: GoalItem): {
  label: string;
  isUrgent: boolean;
} {
  const completed = isGoalCompleted(goal);
  const target = fromDateKey(goal.targetDateKey);
  const formattedDate = target.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });

  if (completed) {
    return { label: `Completed · ${formattedDate}`, isUrgent: false };
  }

  const now = new Date();
  const todayMidnight = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  );
  const diffDays = Math.round(
    (target.getTime() - todayMidnight.getTime()) / (1000 * 60 * 60 * 24)
  );

  if (diffDays < 0) {
    return {
      label: `${Math.abs(diffDays)}d overdue · ${formattedDate}`,
      isUrgent: true,
    };
  }
  if (diffDays === 0) {
    return { label: `Due today · ${formattedDate}`, isUrgent: true };
  }
  if (diffDays === 1) {
    return { label: `1 day left · ${formattedDate}`, isUrgent: true };
  }
  if (diffDays <= 7) {
    return { label: `${diffDays} days left · ${formattedDate}`, isUrgent: true };
  }

  return { label: `${diffDays} days left · ${formattedDate}`, isUrgent: false };
}

export function createInitialGoals(): GoalItem[] {
  const today = new Date();

  return [
    {
      id: 'goal-1',
      title: 'Launch Veda v1.0 on TestFlight',
      description:
        'Ship the core home, schedules, insights, and goals experience to early testers.',
      category: 'Career',
      targetDateKey: toDateKey(addDays(today, 14)),
      milestones: [
        { id: 'm1', title: 'Design warm palette & typography', done: true },
        { id: 'm2', title: 'Build Home & Schedules timeline', done: true },
        { id: 'm3', title: 'Connect Gmail & social insights', done: true },
        { id: 'm4', title: 'Run QA & submit TestFlight build', done: false },
      ],
    },
    {
      id: 'goal-2',
      title: 'Complete NJFP verification & portfolio',
      description:
        'Finalize verification forms and update AI product concept case studies.',
      category: 'Personal',
      targetDateKey: toDateKey(addDays(today, 5)),
      milestones: [
        { id: 'm5', title: 'Prepare ID & verification scan', done: true },
        { id: 'm6', title: 'Upload documents to NJFP portal', done: false },
        { id: 'm7', title: 'Publish updated portfolio deck', done: false },
      ],
    },
    {
      id: 'goal-3',
      title: 'Run 60 km this month',
      description:
        'Keep morning energy high with three steady 5 km runs every week.',
      category: 'Health',
      targetDateKey: toDateKey(addDays(today, 21)),
      milestones: [
        { id: 'm8', title: 'Week 1 · 15 km', done: true },
        { id: 'm9', title: 'Week 2 · 15 km', done: true },
        { id: 'm10', title: 'Week 3 · 15 km', done: false },
        { id: 'm11', title: 'Week 4 · 15 km', done: false },
      ],
    },
    {
      id: 'goal-4',
      title: 'Build 3-month emergency buffer',
      description:
        'Automate monthly transfers into a dedicated high-yield reserve.',
      category: 'Finance',
      targetDateKey: toDateKey(addDays(today, 30)),
      milestones: [
        { id: 'm12', title: 'Set up automated savings rule', done: true },
        { id: 'm13', title: 'Reach 100% target reserve', done: true },
      ],
    },
  ];
}
