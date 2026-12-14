// سجل أزرار المطور: أكثر من 100 زر حقيقي موزعين على أقسام منظمة
// كل قسم يُبنى منه صفحة في لوحة المطور، وكل action له معالج في adminHandlers.js
export const ADMIN_SECTIONS = [
  {
    id: 'start_msg',
    title: '📝 رسالة /start',
    actions: [
      'start_edit', 'start_preview', 'start_reset', 'start_guide',
      'start_chars', 'start_stats', 'start_toggle_html', 'start_copy_raw',
    ],
  },
  {
    id: 'stats',
    title: '📊 إحصائيات البوت',
    actions: [
      'stats_users_total', 'stats_users_active', 'stats_users_new',
      'stats_downloads_ok', 'stats_downloads_fail', 'stats_server',
      'stats_full', 'stats_refresh', 'stats_export', 'stats_reset',
      'stats_hourly', 'stats_platforms', 'stats_last_download',
    ],
  },
  {
    id: 'broadcast',
    title: '📣 الإذاعة العامة',
    actions: [
      'bc_text', 'bc_photo', 'bc_report_last', 'bc_history',
      'bc_dryrun', 'bc_cancel', 'bc_stats', 'bc_copy_last',
    ],
  },
  {
    id: 'forcesub',
    title: '🔒 الاشتراك الإجباري',
    actions: [
      'fs_enable', 'fs_disable', 'fs_add', 'fs_remove',
      'fs_list', 'fs_test', 'fs_clear', 'fs_count', 'fs_toggle_info',
    ],
  },
  {
    id: 'users_mgmt',
    title: '👥 إدارة المستخدمين',
    actions: [
      'usr_ban', 'usr_unban', 'usr_banned_list', 'usr_search',
      'usr_info', 'usr_count', 'usr_top', 'usr_reset_stats',
      'usr_notify_banned', 'usr_purge_inactive', 'usr_export', 'usr_first',
      'usr_last', 'usr_downloaders', 'usr_inactive_count', 'usr_random',
    ],
  },
  {
    id: 'downloads_mgmt',
    title: '📥 إدارة التحميلات',
    actions: [
      'dl_platform_on', 'dl_platform_off', 'dl_platform_list',
      'dl_set_maxsize', 'dl_set_daily', 'dl_log_view',
      'dl_log_clear', 'dl_clear_tmp', 'dl_test_probe', 'dl_toggle_mode',
      'dl_today_count', 'dl_failed_list', 'dl_success_rate', 'dl_avg_size',
    ],
  },
  {
    id: 'maintenance',
    title: '🛠️ التثبيت والصيانة',
    actions: [
      'mnt_recheck_tools', 'mnt_reinstall_libs', 'mnt_maintenance_on',
      'mnt_maintenance_off', 'mnt_status_tools', 'mnt_uptime',
      'mnt_restart_hint', 'mnt_env_view', 'mnt_disk_usage', 'mnt_log_tail',
      'mnt_mem', 'mnt_node_version',
    ],
  },
  {
    id: 'backup',
    title: '💾 النسخ الاحتياطي',
    actions: [
      'bk_create', 'bk_list', 'bk_restore_hint', 'bk_size',
      'bk_cleanup', 'bk_send_last', 'bk_count', 'bk_verify',
    ],
  },
  {
    id: 'errors',
    title: '🚨 سجل الأخطاء',
    actions: [
      'err_view', 'err_clear', 'err_count', 'err_tail', 'err_last_hour',
      'err_top',
    ],
  },
  {
    id: 'settings',
    title: '⚙️ إعدادات عامة',
    actions: [
      'set_view', 'set_daily', 'set_maxsize', 'set_owner_add',
      'set_owner_list', 'set_reset', 'set_data_dir', 'set_defaults_info',
    ],
  },
  {
    id: 'quick',
    title: '⚡ إجراءات سريعة',
    actions: [
      'q_ping', 'q_selftest', 'q_open_user_menu', 'q_whoami',
      'q_chatid', 'q_uptime', 'q_help', 'q_data_files', 'q_links_count',
    ],
  },
];

// إجمالي أزرار المطور = مجموع الإجراءات في كل الأقسام
export const ADMIN_ACTIONS = ADMIN_SECTIONS.flatMap((s) =>
  s.actions.map((a) => s.id + ':' + a)
);

export function adminActionExists(key) {
  const parts = key.split(':');
  const section = ADMIN_SECTIONS.find((s) => s.id === parts[0]);
  if (!section) return false;
  return section.actions.includes(parts[1]);
}
