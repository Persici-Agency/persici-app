export const COLLECTIONS = {
  PAGES: 'page_contents',
  PROJECTS: 'projects',
  PROJECT_CATEGORIES: 'project_categories',
  SERVICES: 'services',
  SOLUTIONS: 'solutions',
  INDUSTRIES: 'industries',
  INSIGHTS: 'insights',
  CLIENT_LOGOS: 'client_logos',
  REVIEWS: 'reviews',
  TESTIMONIALS: 'testimonials',
  TEAM_MEMBERS: 'team_members',
  CONTACT_SUBMISSIONS: 'contact_submissions',
  DISCOVERY_SUBMISSIONS: 'discovery_submissions',
  APPOINTMENTS: 'appointments',
  JOB_APPLICATIONS: 'job_applications',
  APPLICANT_COMMUNICATIONS: 'applicant_communications',
  CAREERS: 'career_openings',
  MEDIA: 'media_items',
  USERS: 'dashboard_users',
  NAVIGATION: 'navigation_menus',
  SETTINGS: 'system_settings',
  AI_USAGE_LOGS: 'ai_usage_logs',
  IMAGE_DISPLAY: 'image_display_settings',
} as const;

export type CollectionName = (typeof COLLECTIONS)[keyof typeof COLLECTIONS];

export class DatabaseUnavailableError extends Error {
  constructor(message = 'MongoDB connection is unavailable.') {
    super(message);
    this.name = 'DatabaseUnavailableError';
  }
}
