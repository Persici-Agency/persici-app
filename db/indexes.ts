import type { IndexSpecification, CreateIndexesOptions } from 'mongodb';
import { COLLECTIONS } from '@/lib/mongodb-collections';

export interface CollectionIndexSpec {
  collection: string;
  keys: IndexSpecification;
  options: CreateIndexesOptions & { name: string };
}

/**
 * Single-source declarative MongoDB index definitions for persici-app.
 * Only migrations_history.id and dashboard_users.email carry unique constraints
 * so index sync stays safe against legacy duplicate CMS documents.
 */
export const DECLARED_INDEXES: CollectionIndexSpec[] = [
  {
    collection: 'migrations_history',
    keys: { id: 1 },
    options: { name: 'uniq_migration_id', unique: true },
  },
  {
    collection: COLLECTIONS.USERS,
    keys: { email: 1 },
    options: { name: 'uniq_dashboard_user_email', unique: true },
  },
  {
    collection: COLLECTIONS.USERS,
    keys: { role: 1, status: 1 },
    options: { name: 'idx_users_role_status' },
  },
  {
    collection: COLLECTIONS.PAGES,
    keys: { page: 1 },
    options: { name: 'idx_page_contents_page' },
  },
  {
    collection: COLLECTIONS.PAGES,
    keys: { slug: 1 },
    options: { name: 'idx_page_contents_slug' },
  },
  {
    collection: COLLECTIONS.PROJECTS,
    keys: { slug: 1 },
    options: { name: 'idx_projects_slug' },
  },
  {
    collection: COLLECTIONS.PROJECTS,
    keys: { categorySlug: 1, order: 1 },
    options: { name: 'idx_projects_cat_order' },
  },
  {
    collection: COLLECTIONS.PROJECTS,
    keys: { featured: 1, status: 1 },
    options: { name: 'idx_projects_featured_status' },
  },
  {
    collection: COLLECTIONS.PROJECT_CATEGORIES,
    keys: { slug: 1 },
    options: { name: 'idx_project_categories_slug' },
  },
  {
    collection: COLLECTIONS.PROJECT_CATEGORIES,
    keys: { order: 1 },
    options: { name: 'idx_project_categories_order' },
  },
  {
    collection: COLLECTIONS.INSIGHTS,
    keys: { slug: 1 },
    options: { name: 'idx_insights_slug' },
  },
  {
    collection: COLLECTIONS.INSIGHTS,
    keys: { status: 1, publishedAt: -1 },
    options: { name: 'idx_insights_status_published' },
  },
  {
    collection: COLLECTIONS.CAREERS,
    keys: { slug: 1 },
    options: { name: 'idx_careers_slug' },
  },
  {
    collection: COLLECTIONS.CAREERS,
    keys: { status: 1 },
    options: { name: 'idx_careers_status' },
  },
  {
    collection: COLLECTIONS.JOB_APPLICATIONS,
    keys: { roleSlug: 1, createdAt: -1 },
    options: { name: 'idx_job_apps_role_created' },
  },
  {
    collection: COLLECTIONS.JOB_APPLICATIONS,
    keys: { status: 1, createdAt: -1 },
    options: { name: 'idx_job_apps_status_created' },
  },
  {
    collection: COLLECTIONS.JOB_APPLICATIONS,
    keys: { email: 1 },
    options: { name: 'idx_job_apps_email' },
  },
  {
    collection: COLLECTIONS.APPLICANT_COMMUNICATIONS,
    keys: { applicationId: 1, createdAt: -1 },
    options: { name: 'idx_app_comms_app_created' },
  },
  {
    collection: COLLECTIONS.CONTACT_SUBMISSIONS,
    keys: { status: 1, createdAt: -1 },
    options: { name: 'idx_contact_status_created' },
  },
  {
    collection: COLLECTIONS.CONTACT_SUBMISSIONS,
    keys: { email: 1 },
    options: { name: 'idx_contact_email' },
  },
  {
    collection: COLLECTIONS.DISCOVERY_SUBMISSIONS,
    keys: { status: 1, createdAt: -1 },
    options: { name: 'idx_discovery_status_created' },
  },
  {
    collection: COLLECTIONS.DISCOVERY_SUBMISSIONS,
    keys: { email: 1 },
    options: { name: 'idx_discovery_email' },
  },
  {
    collection: COLLECTIONS.APPOINTMENTS,
    keys: { status: 1, createdAt: -1 },
    options: { name: 'idx_appointments_status_created' },
  },
  {
    collection: COLLECTIONS.APPOINTMENTS,
    keys: { email: 1 },
    options: { name: 'idx_appointments_email' },
  },
  {
    collection: COLLECTIONS.MEDIA,
    keys: { key: 1 },
    options: { name: 'idx_media_key' },
  },
  {
    collection: COLLECTIONS.MEDIA,
    keys: { folder: 1, mediaType: 1 },
    options: { name: 'idx_media_folder_type' },
  },
  {
    collection: COLLECTIONS.SETTINGS,
    keys: { key: 1 },
    options: { name: 'idx_system_settings_key' },
  },
  {
    collection: COLLECTIONS.NAVIGATION,
    keys: { key: 1 },
    options: { name: 'idx_navigation_menus_key' },
  },
  {
    collection: COLLECTIONS.REVIEWS,
    keys: { order: 1 },
    options: { name: 'idx_reviews_order' },
  },
  {
    collection: COLLECTIONS.TESTIMONIALS,
    keys: { order: 1 },
    options: { name: 'idx_testimonials_order' },
  },
  {
    collection: COLLECTIONS.TEAM_MEMBERS,
    keys: { order: 1 },
    options: { name: 'idx_team_members_order' },
  },
  {
    collection: COLLECTIONS.SERVICES,
    keys: { slug: 1 },
    options: { name: 'idx_services_slug' },
  },
  {
    collection: COLLECTIONS.SERVICES,
    keys: { order: 1 },
    options: { name: 'idx_services_order' },
  },
  {
    collection: COLLECTIONS.SOLUTIONS,
    keys: { slug: 1 },
    options: { name: 'idx_solutions_slug' },
  },
  {
    collection: COLLECTIONS.SOLUTIONS,
    keys: { order: 1 },
    options: { name: 'idx_solutions_order' },
  },
  {
    collection: COLLECTIONS.INDUSTRIES,
    keys: { slug: 1 },
    options: { name: 'idx_industries_slug' },
  },
  {
    collection: COLLECTIONS.INDUSTRIES,
    keys: { order: 1 },
    options: { name: 'idx_industries_order' },
  },
  {
    collection: COLLECTIONS.CLIENT_LOGOS,
    keys: { order: 1 },
    options: { name: 'idx_client_logos_order' },
  },
  {
    collection: COLLECTIONS.AI_USAGE_LOGS,
    keys: { createdAt: -1 },
    options: { name: 'idx_ai_usage_created' },
  },
  {
    collection: COLLECTIONS.AI_USAGE_LOGS,
    keys: { provider: 1, createdAt: -1 },
    options: { name: 'idx_ai_usage_provider_created' },
  },
  {
    collection: COLLECTIONS.IMAGE_DISPLAY,
    keys: { slotKey: 1 },
    options: { name: 'idx_image_display_slot_key_unique', unique: true },
  },
  {
    collection: COLLECTIONS.IMAGE_DISPLAY,
    keys: { imageUrl: 1 },
    options: { name: 'idx_image_display_url' },
  },
];
