export const SUPER_ADMIN_EMAIL = 'achmed.ram@gmail.com';

export const ROLE_OPTIONS = ['user', 'news_editor', 'a1_editor', 'finance', 'support', 'admin'];

export const ROLE_LABELS = {
  user: 'User',
  news_editor: 'News Editor',
  a1_editor: 'A1 Editor',
  finance: 'Finance',
  support: 'Support',
  admin: 'Admin',
};

export function isSuperAdmin(session) {
  if (!session?.user?.email) return false;
  return session.user.email.toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase();
}

export function effectiveRole(session, dbRole) {
  if (isSuperAdmin(session)) return 'super_admin';
  return dbRole || 'user';
}

export const PERMISSIONS = {
  // Tabs
  tab_overview:          ['super_admin', 'admin', 'finance', 'support', 'a1_editor', 'news_editor'],
  tab_access_requests:   ['super_admin', 'admin', 'finance', 'support'],
  tab_lessons:           ['super_admin', 'admin', 'a1_editor'],
  tab_activities:        ['super_admin', 'admin', 'a1_editor'],
  tab_articles:          ['super_admin', 'admin', 'news_editor'],
  tab_users:             ['super_admin', 'admin', 'finance', 'support'],
  tab_devices:           ['super_admin', 'admin', 'finance', 'support'],
  tab_claims:            ['super_admin', 'admin', 'finance', 'support'],
  tab_entitlements:      ['super_admin', 'admin', 'finance', 'support'],
  tab_banners:           ['super_admin', 'admin'],
  tab_products_payments: ['super_admin', 'admin', 'finance'],
  tab_app_settings:      ['super_admin', 'admin'],
  tab_audit_logs:        ['super_admin', 'admin', 'finance'],

  // Actions
  approve_request:      ['super_admin', 'admin', 'finance'],
  reject_request:       ['super_admin', 'admin', 'finance'],
  grant_entitlement:    ['super_admin', 'admin', 'finance'],
  revoke_entitlement:   ['super_admin', 'admin', 'finance'],
  remove_device:        ['super_admin', 'admin', 'support'],
  change_role:          ['super_admin'],
  edit_products:        ['super_admin', 'admin', 'finance'],
  edit_payment_methods: ['super_admin', 'admin', 'finance'],
  edit_app_settings:    ['super_admin', 'admin'],
  edit_content:         ['super_admin', 'admin', 'a1_editor'],
  edit_articles:        ['super_admin', 'admin', 'news_editor'],
  view_all_articles:    ['super_admin', 'admin'],
  edit_banners:         ['super_admin', 'admin'],
};

export function can(role, key) {
  const allowed = PERMISSIONS[key];
  if (!allowed) return false;
  return allowed.includes(role);
}