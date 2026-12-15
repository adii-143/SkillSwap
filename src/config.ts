export const APP_NAME = 'SkillSwap';
export const APP_TAGLINE = 'Peer Skill Exchange & Time-Credit Platform';

// Student Roll Number displayed prominently on the landing page
export const ROLL_NUMBER = '2601030069';

export const STARTING_CREDITS = 10;
export const MAX_ACTIVE_BOOKINGS = 3;
export const MIN_CREDIT_COST = 1;
export const MAX_CREDIT_COST = 5;
export const TWO_HOURS_MS = 2 * 60 * 60 * 1000;
export const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export const LEVELS = ['Beginner', 'Intermediate', 'Advanced'] as const;
export const DURATIONS = [30, 60] as const;
export const CATEGORIES = [
  'Programming',
  'Design',
  'Music',
  'Languages',
  'Math & Science',
  'Data & AI',
  'Communication',
] as const;

export const STORAGE_KEY = 'skillswap_state_v1';
export const THEME_STORAGE_KEY = 'skillswap_theme_v1';
