import { tools } from './tools/index.js';
import { toolHandlers } from './handlers.js';

const common = ['list_entities', 'get_entity_state', 'get_snapshot'];
const files = ['read_file', 'list_files', 'write_file', 'delete_file', 'check_config', 'reload_config',
  'git_pending', 'git_history', 'git_diff', 'git_commit', 'create_checkpoint', 'end_checkpoint'];
const groups = {
  readonly: [...common, 'get_history', 'get_statistics', 'logbook_entries', 'get_area_registry',
    'get_device_registry', 'get_entity_registry', 'list_automations', 'list_scripts', 'list_helpers',
    'list_zones', 'list_calendars', 'get_calendar_events', 'list_todos', 'get_repairs'],
  control: [...common, 'call_service', 'lock', 'unlock', 'open_lock', 'open_cover', 'close_cover', 'stop_cover'],
  files,
  automation: [...common, ...files, 'list_automations', 'get_automation', 'create_automation',
    'update_automation', 'delete_automation', 'list_scripts', 'get_script', 'create_script',
    'update_script', 'delete_script', 'list_helpers', 'create_helper', 'delete_helper',
    'list_blueprints', 'import_blueprint', 'get_history', 'get_logs'],
  dashboard: [...common, ...files, 'analyze_entities_for_dashboard', 'preview_dashboard',
    'apply_dashboard', 'delete_dashboard', 'get_area_registry', 'list_themes', 'get_theme',
    'create_theme', 'update_theme', 'delete_theme', 'reload_themes', 'check_theme_config'],
  maintenance: [...common, 'get_logs', 'core_logs', 'get_repairs', 'check_config', 'reload_config',
    'restart', 'git_history', 'git_pending', 'git_diff', 'git_rollback', 'list_installed_addons',
    'addon_info', 'addon_logs', 'restart_addon', 'hacs_status', 'hacs_list_repositories',
    'zha_device_diagnostics', 'zha_read_attribute', 'zha_verify_setpoint'],
};

// Resolve once at startup. Both MCP methods use exactly the same allowlist.
export function selectProfile(value = 'full') {
  const selected = value.split(',').map(s => s.trim());
  let catalog = tools;
  if (selected.length !== 1 || selected[0] !== 'full') {
    const enabled = new Set<string>();
    for (const group of selected) {
      if (!Object.hasOwn(groups, group)) {
        throw new Error('Invalid HA_MCP_PROFILE. Use full or a comma-separated selection of ' +
          Object.keys(groups).join(', '));
      }
      for (const name of groups[group as keyof typeof groups]) enabled.add('ha_' + name);
    }
    catalog = tools.filter(t => enabled.has(t.name));
    if (catalog.length !== enabled.size) throw new Error('MCP profile contains an unknown tool');
  }
  const handlers = new Map(catalog.map(t => [t.name, toolHandlers[t.name]]));
  return { tools: catalog, handler: (name: string) => handlers.get(name) };
}
