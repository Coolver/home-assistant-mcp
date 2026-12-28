import { accessTools } from './access.js';
import { Tool } from '@modelcontextprotocol/sdk/types.js';

const zhaEntity = { type: 'string', pattern: '^[a-z0-9_]+\\.[a-z0-9_]+$', description: 'Home Assistant entity provided by ZHA.' };
const zhaEndpoint = { type: 'integer', minimum: 1, maximum: 240, default: 1, description: 'Zigbee endpoint on the device.' };
const zhaId = {
  anyOf: [
    { type: 'integer', minimum: 0, maximum: 65535 },
    { type: 'string', pattern: '^0[xX][0-9a-fA-F]{1,4}$' },
  ],
};

export const tools: Tool[] = [
  // File Operations (Read-only)
  {
    name: 'ha_read_file',
    description: '[READ-ONLY] Read a file from Home Assistant configuration directory. Safe operation - only reads data.',
    inputSchema: {
      type: 'object',
      properties: {
        path: {
          type: 'string',
          description: 'Path to the file relative to /config (e.g., "configuration.yaml", "automations.yaml", "scripts/my_script.yaml")',
        },
      },
      required: ['path'],
    },
  },
  {
    name: 'ha_write_file',
    description: '[WRITE] Write content to a file in Home Assistant. MODIFIES configuration - requires approval. Provide a meaningful description of what and why you are changing (e.g., "Add motion sensor automation", "Fix temperature threshold", "Update dashboard layout").',
    inputSchema: {
      type: 'object',
      properties: {
        path: {
          type: 'string',
          description: 'Path to the file relative to /config',
        },
        content: {
          type: 'string',
          description: 'Content to write to the file',
        },
        description: {
          type: 'string',
          description: 'Optional: Human-readable description of what and why you are changing (e.g., "Add automation for motion sensor light control", "Fix temperature threshold in climate automation", "Update dashboard to show new sensors"). This will be used in Git commit message.',
        },
      },
      required: ['path', 'content'],
    },
  },
  {
    name: 'ha_list_files',
    description: '[READ-ONLY] List files and directories in Home Assistant with pagination support. Safe operation - only reads data. Default page_size is 250; if response has has_next=true, request next page.',
    inputSchema: {
      type: 'object',
      properties: {
        directory: {
          type: 'string',
          description: 'Directory path relative to /config (default: "/")',
        },
        pattern: {
          type: 'string',
          description: 'File glob pattern to filter results (default: "*.yaml"). Use "*" to list all files, "*.mdc" for Cursor rules, etc.',
        },
        page: {
          type: 'number',
          description: 'Page number (1-based, default 1)',
        },
        page_size: {
          type: 'number',
          description: 'Files per page (default 250, max 500)',
        },
        full_list: {
          type: 'boolean',
          description: 'If true, return full list without pagination',
        },
      },
    },
  },
  {
    name: 'ha_delete_file',
    description: '[WRITE] Delete a file from Home Assistant. DESTRUCTIVE - requires approval!',
    inputSchema: {
      type: 'object',
      properties: {
        path: {
          type: 'string',
          description: 'Path to the file to delete',
        },
      },
      required: ['path'],
    },
  },

  // Entity Operations (Read-only)
  {
    name: 'ha_list_entities',
    description:
      '[READ-ONLY] List entities in Home Assistant with optional filters, pagination and lightweight modes. Safe operation - only reads data. Use this instead of dumping all entities at once to avoid overloading LLM context. Use ids_only=true for most token-efficient discovery of what entities exist.',
    inputSchema: {
      type: 'object',
      properties: {
        domain: {
          type: 'string',
          description: 'Optional domain filter (e.g., "light", "climate", "sensor")',
        },
        search: {
          type: 'string',
          description: 'Optional substring to search in entity_id or friendly_name (e.g., "kitchen")',
        },
        fuzzy: {
          type: 'boolean',
          description: 'If true, use fuzzy matching for search (tolerates typos like "bedrrom" -> "bedroom"). Results sorted by relevance.',
        },
        fuzzy_threshold: {
          type: 'number',
          description: 'Minimum fuzzy match score 0-100 (default 60). Only used when fuzzy=true.',
        },
        page: {
          type: 'number',
          description: 'Page number (1-based, default 1). Use for pagination when there are many entities.',
        },
        page_size: {
          type: 'number',
          description: 'Entities per page (default 250, max 500). Helps keep responses small for LLMs.',
        },
        ids_only: {
          type: 'boolean',
          description:
            'If true, return only list of entity IDs without any other data. Most token-efficient option - use when you just need to discover what entities exist (similar to ha_list_scripts with ids_only=true).',
        },
        summary_only: {
          type: 'boolean',
          description:
            'If true, return only lightweight summary per entity (entity_id, state, domain, friendly_name) instead of full state objects. Ignored if ids_only=true. Recommended when exploring large installations.',
        },
      },
    },
  },
  {
    name: 'ha_get_entity_state',
    description: '[READ-ONLY] Get entity state and attributes. Safe operation - only reads data.',
    inputSchema: {
      type: 'object',
      properties: {
        entity_id: {
          type: 'string',
          description: 'Entity ID (e.g., "light.living_room", "climate.bedroom")',
        },
      },
      required: ['entity_id'],
    },
  },
  {
    name: 'ha_rename_entity',
    description: '[WRITE] Rename an entity_id in Home Assistant via Entity Registry. MODIFIES entity registry - requires approval. After renaming, you may need to reload automations/scripts that reference the entity.',
    inputSchema: {
      type: 'object',
      properties: {
        old_entity_id: {
          type: 'string',
          description: 'Current entity_id (e.g., "climate.sonoff_trvzb_thermostat")',
        },
        new_entity_id: {
          type: 'string',
          description: 'New entity_id (e.g., "climate.office_trv_thermostat")',
        },
      },
      required: ['old_entity_id', 'new_entity_id'],
    },
  },
  {
    name: 'ha_list_exposed_entities',
    description: '[READ-ONLY] List entities exposed to a voice assistant (Assist/Ollama, Alexa, Google Assistant). Safe operation - only reads data. Use to check which entities are available for voice control.',
    inputSchema: {
      type: 'object',
      properties: {
        assistant: {
          type: 'string',
          description: 'Assistant name: "conversation" (Assist/Ollama, default), "cloud.alexa", or "cloud.google_assistant"',
        },
      },
    },
  },
  {
    name: 'ha_expose_entities',
    description: '[WRITE] Expose or unexpose entities to a voice assistant. MODIFIES voice assistant configuration - requires approval. Changes take effect immediately (no HA restart needed).',
    inputSchema: {
      type: 'object',
      properties: {
        entity_ids: {
          type: 'array',
          items: { type: 'string' },
          description: 'List of entity IDs to expose or unexpose (e.g., ["light.kitchen", "sensor.temperature"])',
        },
        should_expose: {
          type: 'boolean',
          description: 'True to expose, False to unexpose (default: true)',
        },
        assistant: {
          type: 'string',
          description: 'Assistant name: "conversation" (default), "cloud.alexa", or "cloud.google_assistant"',
        },
      },
      required: ['entity_ids'],
    },
  },

  // Entity Registry Operations
  {
    name: 'ha_get_entity_registry',
    description: '[READ-ONLY] Get entities from Entity Registry with metadata (area_id, device_id, name, disabled status, etc.) and pagination/filtering. Safe operation - only reads data. If has_next=true, request next page.',
    inputSchema: {
      type: 'object',
      properties: {
        search: {
          type: 'string',
          description: 'Optional substring to search in entity_id, name, original_name',
        },
        domain: {
          type: 'string',
          description: 'Optional domain filter (e.g., "climate", "light")',
        },
        area_id: {
          type: 'string',
          description: 'Optional area_id filter',
        },
        page: {
          type: 'number',
          description: 'Page number (1-based, default 1)',
        },
        page_size: {
          type: 'number',
          description: 'Entities per page (default 250, max 500)',
        },
        full_list: {
          type: 'boolean',
          description: 'If true, return full list without pagination',
        },
      },
    },
  },
  {
    name: 'ha_get_entity_registry_entry',
    description: '[READ-ONLY] Get single entity from Entity Registry with metadata. Safe operation - only reads data.',
    inputSchema: {
      type: 'object',
      properties: {
        entity_id: {
          type: 'string',
          description: 'Entity ID (e.g., "climate.bedroom_trv")',
        },
      },
      required: ['entity_id'],
    },
  },
  {
    name: 'ha_update_entity_registry',
    description: '[WRITE] Update entity in Entity Registry (name, area_id, disabled status, etc.). MODIFIES entity registry - requires approval.',
    inputSchema: {
      type: 'object',
      properties: {
        entity_id: {
          type: 'string',
          description: 'Entity ID to update',
        },
        name: {
          type: 'string',
          description: 'New friendly name',
        },
        area_id: {
          type: 'string',
          description: 'Area ID to assign entity to',
        },
        disabled: {
          type: 'boolean',
          description: 'Disable/enable entity',
        },
        new_entity_id: {
          type: 'string',
          description: 'New entity_id (rename)',
        },
        icon: {
          type: 'string',
          description: 'Icon for entity',
        },
        aliases: {
          type: 'array',
          items: { type: 'string' },
          description: 'Aliases for entity',
        },
        labels: {
          type: 'array',
          items: { type: 'string' },
          description: 'Label ids. Replaces the entity\'s full label set. Pass [] to clear. Get ids from Home Assistant, do not invent them.',
        },
        categories: {
          type: 'object',
          additionalProperties: { type: 'string' },
          description: 'Scope to category_id, e.g. {"automation": "<id>"} or {"script": "<id>"}. Only scopes you send are changed. List ids with ha_list_categories first.',
        },
      },
      required: ['entity_id'],
    },
  },
  {
    name: 'ha_list_categories',
    description: '[READ-ONLY] List Home Assistant categories for a scope (automation, script, helpers). Use the returned category_id when setting categories on an entity. Safe operation - only reads data.',
    inputSchema: {
      type: 'object',
      properties: {
        scope: {
          type: 'string',
          description: 'Optional scope filter: automation, script, helpers, or another category scope',
        },
      },
    },
  },
  {
    name: 'ha_create_category',
    description: '[WRITE] Create a category in a scope (automation, script, helpers). Returns the new category_id. MODIFIES category registry - requires approval.',
    inputSchema: {
      type: 'object',
      properties: {
        scope: {
          type: 'string',
          description: 'Category scope, e.g. automation, script, helpers',
        },
        name: {
          type: 'string',
          description: 'Display name',
        },
        icon: {
          type: 'string',
          description: 'Optional mdi icon',
        },
      },
      required: ['scope', 'name'],
    },
  },
  {
    name: 'ha_update_category',
    description: '[WRITE] Rename a category or change its icon. MODIFIES category registry - requires approval.',
    inputSchema: {
      type: 'object',
      properties: {
        scope: {
          type: 'string',
          description: 'Category scope',
        },
        category_id: {
          type: 'string',
          description: 'Category id from ha_list_categories',
        },
        name: {
          type: 'string',
          description: 'New display name',
        },
        icon: {
          type: 'string',
          description: 'New mdi icon',
        },
      },
      required: ['scope', 'category_id'],
    },
  },
  {
    name: 'ha_remove_entity_registry_entry',
    description: '[WRITE] Remove entity from Entity Registry. MODIFIES entity registry - requires approval.',
    inputSchema: {
      type: 'object',
      properties: {
        entity_id: {
          type: 'string',
          description: 'Entity ID to remove from registry',
        },
      },
      required: ['entity_id'],
    },
  },
  {
    name: 'ha_find_dead_entities',
    description: '[READ-ONLY] Find "dead" entities in Entity Registry. Compares entities in registry (automation.* and script.*) with automations and scripts defined in YAML files to identify entities that exist in registry but are missing from YAML configuration. Safe operation - only reads data.',
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },

  // Area Registry Operations
  {
    name: 'ha_get_area_registry',
    description: '[READ-ONLY] Get areas from Area Registry with pagination/filtering. Safe operation - only reads data. If has_next=true, request next page.',
    inputSchema: {
      type: 'object',
      properties: {
        search: {
          type: 'string',
          description: 'Optional substring to search in area_id or area name',
        },
        page: {
          type: 'number',
          description: 'Page number (1-based, default 1)',
        },
        page_size: {
          type: 'number',
          description: 'Areas per page (default 250, max 500)',
        },
        full_list: {
          type: 'boolean',
          description: 'If true, return full list without pagination',
        },
      },
    },
  },
  {
    name: 'ha_get_area_registry_entry',
    description: '[READ-ONLY] Get single area from Area Registry. Safe operation - only reads data.',
    inputSchema: {
      type: 'object',
      properties: {
        area_id: {
          type: 'string',
          description: 'Area ID',
        },
      },
      required: ['area_id'],
    },
  },
  {
    name: 'ha_create_area',
    description: '[WRITE] Create new area in Area Registry. MODIFIES area registry - requires approval.',
    inputSchema: {
      type: 'object',
      properties: {
        name: {
          type: 'string',
          description: 'Area name (e.g., "Living Room")',
        },
        aliases: {
          type: 'array',
          items: { type: 'string' },
          description: 'Optional aliases for area',
        },
      },
      required: ['name'],
    },
  },
  {
    name: 'ha_update_area',
    description: '[WRITE] Update area in Area Registry. MODIFIES area registry - requires approval.',
    inputSchema: {
      type: 'object',
      properties: {
        area_id: {
          type: 'string',
          description: 'Area ID to update',
        },
        name: {
          type: 'string',
          description: 'New area name',
        },
        aliases: {
          type: 'array',
          items: { type: 'string' },
          description: 'New aliases list',
        },
      },
      required: ['area_id'],
    },
  },
  {
    name: 'ha_delete_area',
    description: '[WRITE] Delete area from Area Registry. MODIFIES area registry - requires approval.',
    inputSchema: {
      type: 'object',
      properties: {
        area_id: {
          type: 'string',
          description: 'Area ID to delete',
        },
      },
      required: ['area_id'],
    },
  },

  // Device Registry Operations
  {
    name: 'ha_get_device_registry',
    description: '[READ-ONLY] Get devices from Device Registry with metadata and pagination/filtering. Safe operation - only reads data. If has_next=true, request next page.',
    inputSchema: {
      type: 'object',
      properties: {
        search: {
          type: 'string',
          description: 'Optional substring to search in device id/name/model/manufacturer',
        },
        area_id: {
          type: 'string',
          description: 'Optional area_id filter',
        },
        page: {
          type: 'number',
          description: 'Page number (1-based, default 1)',
        },
        page_size: {
          type: 'number',
          description: 'Devices per page (default 250, max 500)',
        },
        full_list: {
          type: 'boolean',
          description: 'If true, return full list without pagination',
        },
      },
    },
  },
  {
    name: 'ha_get_device_registry_entry',
    description:
      '[READ-ONLY] Get single device from Device Registry with optional entities list. Safe operation - only reads data. Use include_entities=true to get all entities belonging to this device (entity_id, friendly_name, domain, device_class, current state) - useful for understanding what sensors/switches/etc. a device provides.',
    inputSchema: {
      type: 'object',
      properties: {
        device_id: {
          type: 'string',
          description: 'Device ID',
        },
        include_entities: {
          type: 'boolean',
          description:
            'If true, also return all entities belonging to this device with their descriptions (entity_id, friendly_name, domain, device_class, current state). Recommended when user asks about what entities a device has.',
        },
      },
      required: ['device_id'],
    },
  },
  {
    name: 'ha_zha_device_diagnostics',
    description: '[READ-ONLY] Get a ZHA device snapshot by entity, including registry firmware, availability, last seen, LQI, RSSI, quirk, neighbors and routes when available. No network scan. Use include_clusters to discover endpoints and directions. Snapshot data may be stale.',
    annotations: { readOnlyHint: true },
    inputSchema: {
      type: 'object',
      properties: {
        entity_id: zhaEntity,
        include_clusters: { type: 'boolean', default: false },
      },
      required: ['entity_id'],
      additionalProperties: false,
    },
  },
  {
    name: 'ha_zha_read_attribute',
    description: '[READ-ONLY] Request one fresh Zigbee cluster attribute from a ZHA device. Supply integer IDs or hex strings such as 0xFC11. Requires HA admin access. A timeout or missing attribute is inconclusive. Avoid repeated polling of battery devices.',
    annotations: { readOnlyHint: true },
    inputSchema: {
      type: 'object',
      properties: {
        entity_id: zhaEntity,
        endpoint_id: zhaEndpoint,
        cluster_id: { ...zhaId, description: 'Zigbee cluster ID.' },
        cluster_type: { type: 'string', enum: ['in', 'out'], default: 'in' },
        attribute: { ...zhaId, description: 'Zigbee attribute ID.' },
        manufacturer: { ...zhaId, description: 'Optional manufacturer code. Omit unless the device requires it.' },
      },
      required: ['entity_id', 'cluster_id', 'attribute'],
      additionalProperties: false,
    },
  },
  {
    name: 'ha_zha_verify_setpoint',
    description: '[READ-ONLY] Read a ZHA thermostat occupied heating setpoint directly and compare it with expected_c. Checks the reported target only. Does not change the temperature, prove command delivery or measure valve position.',
    annotations: { readOnlyHint: true },
    inputSchema: {
      type: 'object',
      properties: {
        entity_id: { ...zhaEntity, pattern: '^climate\\.[a-z0-9_]+$' },
        endpoint_id: zhaEndpoint,
        expected_c: { type: 'number', minimum: -273.15, maximum: 327.67, multipleOf: 0.01, description: 'Expected occupied heating setpoint in degrees Celsius.' },
      },
      required: ['entity_id', 'expected_c'],
      additionalProperties: false,
    },
  },
  {
    name: 'ha_update_device_registry',
    description: '[WRITE] Update device in Device Registry (area_id, name_by_user, disabled_by, etc.). MODIFIES device registry - requires approval.',
    inputSchema: {
      type: 'object',
      properties: {
        device_id: {
          type: 'string',
          description: 'Device ID to update',
        },
        area_id: {
          type: 'string',
          description: 'Area ID to assign device to',
        },
        name_by_user: {
          type: 'string',
          description: 'Custom name for device',
        },
        disabled_by: {
          type: 'string',
          description: 'Disable device (set to "user" to disable)',
        },
      },
      required: ['device_id'],
    },
  },
  {
    name: 'ha_remove_device_registry_entry',
    description: '[WRITE] Remove device from Device Registry. MODIFIES device registry - requires approval.',
    inputSchema: {
      type: 'object',
      properties: {
        device_id: {
          type: 'string',
          description: 'Device ID to remove from registry',
        },
      },
      required: ['device_id'],
    },
  },

  // Helper Operations
  {
    name: 'ha_list_helpers',
    description: '[READ-ONLY] List helpers in Home Assistant with pagination/filtering. Safe operation - only reads data. If has_next=true, request next page.',
    inputSchema: {
      type: 'object',
      properties: {
        domain: {
          type: 'string',
          description: 'Optional helper domain filter (e.g., input_boolean, input_number, group)',
        },
        search: {
          type: 'string',
          description: 'Optional substring to search in entity_id or friendly_name',
        },
        page: {
          type: 'number',
          description: 'Page number (1-based, default 1)',
        },
        page_size: {
          type: 'number',
          description: 'Helpers per page (default 250, max 500)',
        },
        full_list: {
          type: 'boolean',
          description: 'If true, return full list without pagination',
        },
      },
    },
  },
  {
    name: 'ha_create_helper',
    description: '[WRITE] Create a Home Assistant helper via YAML configuration. MODIFIES configuration - requires approval. Helper will be created in YAML file and reloaded automatically. Provide a meaningful description of what the helper is for (e.g., "Enable/disable climate system", "Set target temperature").',
    inputSchema: {
      type: 'object',
      properties: {
        type: {
          type: 'string',
          enum: [
            'input_boolean',
            'input_text',
            'input_number',
            'input_datetime',
            'input_select',
            // YAML-managed helper-like domains
            'group',
            'utility_meter',
          ],
          description: 'Helper type (YAML-managed helper or helper-like domain)',
        },
        config: {
          type: 'object',
          description: 'Helper configuration (must include "name" field)',
        },
        description: {
          type: 'string',
          description: 'Optional: Human-readable description of what the helper is for and why (e.g., "Enable/disable climate system control", "Set target temperature for living room"). This will be used in Git commit message.',
        },
      },
      required: ['type', 'config'],
    },
  },
  {
    name: 'ha_delete_helper',
    description: '[WRITE] Delete a Home Assistant helper from YAML configuration. MODIFIES configuration - requires approval.',
    inputSchema: {
      type: 'object',
      properties: {
        entity_id: {
          type: 'string',
          description: 'Full entity ID of helper to delete (e.g., "input_boolean.my_switch")',
        },
      },
      required: ['entity_id'],
    },
  },

  // Automation Operations
  {
    name: 'ha_create_automation',
    description: '[WRITE] Create new automation in Home Assistant. MODIFIES configuration - requires approval. Provide a meaningful description of what the automation does (e.g., "Control lights based on motion", "Adjust temperature based on schedule").',
    inputSchema: {
      type: 'object',
      properties: {
        config: {
          type: 'object',
          description: 'Automation configuration (id, alias, trigger, condition, action)',
        },
        description: {
          type: 'string',
          description: 'Optional: Human-readable description of what the automation does and why (e.g., "Control living room lights when motion detected", "Adjust bedroom temperature based on schedule", "Turn off all lights when leaving home"). This will be used in Git commit message.',
        },
      },
      required: ['config'],
    },
  },
  {
    name: 'ha_get_automation',
    description: '[READ-ONLY] Get configuration for a single automation from automations.yaml by automation_id. Safe operation - only reads data.',
    inputSchema: {
      type: 'object',
      properties: {
        automation_id: {
          type: 'string',
          description: 'Automation ID to fetch (e.g., "my_automation")',
        },
      },
      required: ['automation_id'],
    },
  },
  {
    name: 'ha_list_automations',
    description: '[READ-ONLY] List automations in Home Assistant with pagination/filtering. Safe operation - only reads data. Default page_size is 250. Use ids_only=true for most token-efficient listing, summary_only=true for lightweight listing without triggers/conditions/actions. If has_next=true, request next page.',
    inputSchema: {
      type: 'object',
      properties: {
        ids_only: {
          type: 'boolean',
          description: 'If true, return only list of automation IDs. Most token-efficient option.',
        },
        summary_only: {
          type: 'boolean',
          description: 'If true, return lightweight summary (id, alias, enabled, description) without triggers/conditions/actions. Saves tokens while still showing what each automation does.',
        },
        search: {
          type: 'string',
          description: 'Optional substring search in automation id or alias',
        },
        page: {
          type: 'number',
          description: 'Page number (1-based, default 1)',
        },
        page_size: {
          type: 'number',
          description: 'Automations per page (default 250, max 500)',
        },
        full_list: {
          type: 'boolean',
          description: 'If true, return full list without pagination',
        },
      },
    },
  },
  {
    name: 'ha_update_automation',
    description: '[WRITE] Update existing automation in Home Assistant. MODIFIES configuration - requires approval. Provide a meaningful description of what changed and why (e.g., "Update trigger time", "Add new condition", "Modify action sequence").',
    inputSchema: {
      type: 'object',
      properties: {
        automation_id: {
          type: 'string',
          description: 'Automation ID to update (e.g., "my_automation")',
        },
        config: {
          type: 'object',
          description: 'Updated automation configuration (id, alias, trigger, condition, action)',
        },
        description: {
          type: 'string',
          description: 'Optional: Human-readable description of what changed and why (e.g., "Update trigger time to 7 AM", "Add temperature condition", "Modify light brightness in action"). This will be used in Git commit message.',
        },
      },
      required: ['automation_id', 'config'],
    },
  },
  {
    name: 'ha_delete_automation',
    description: '[WRITE] Delete automation from Home Assistant. MODIFIES configuration - requires approval.',
    inputSchema: {
      type: 'object',
      properties: {
        automation_id: {
          type: 'string',
          description: 'Automation ID to delete (e.g., "my_automation")',
        },
      },
      required: ['automation_id'],
    },
  },

  // Script Operations
  {
    name: 'ha_create_script',
    description: '[WRITE] Create new script in Home Assistant. MODIFIES configuration - requires approval. Provide a meaningful description of what the script does (e.g., "Start morning routine", "Control climate system").',
    inputSchema: {
      type: 'object',
      properties: {
        config: {
          type: 'object',
          description: 'Script configuration object',
        },
        description: {
          type: 'string',
          description: 'Optional: Human-readable description of what the script does and why (e.g., "Start morning routine: turn on lights and adjust temperature", "Control climate system startup sequence"). This will be used in Git commit message.',
        },
      },
      required: ['config'],
    },
  },
  {
    name: 'ha_get_script',
    description: '[READ-ONLY] Get configuration for a single script from scripts.yaml by script_id. Safe operation - only reads data.',
    inputSchema: {
      type: 'object',
      properties: {
        script_id: {
          type: 'string',
          description: 'Script ID to fetch (e.g., "my_script")',
        },
      },
      required: ['script_id'],
    },
  },
  {
    name: 'ha_list_scripts',
    description: '[READ-ONLY] List scripts in Home Assistant with pagination/filtering. Safe operation - only reads data. Default page_size is 250. Use ids_only=true for token-efficient listing. If has_next=true, request next page.',
    inputSchema: {
      type: 'object',
      properties: {
        ids_only: {
          type: 'boolean',
          description: 'If true, return only list of script IDs. If false (default), return full script configurations.',
        },
        search: {
          type: 'string',
          description: 'Optional substring search in script id or alias',
        },
        page: {
          type: 'number',
          description: 'Page number (1-based, default 1)',
        },
        page_size: {
          type: 'number',
          description: 'Scripts per page (default 250, max 500)',
        },
        full_list: {
          type: 'boolean',
          description: 'If true, return full list without pagination',
        },
      },
    },
  },
  {
    name: 'ha_update_script',
    description: '[WRITE] Update existing script in Home Assistant. MODIFIES configuration - requires approval. Provide a meaningful description of what changed and why (e.g., "Update sequence actions", "Add delay", "Modify service call parameters").',
    inputSchema: {
      type: 'object',
      properties: {
        script_id: {
          type: 'string',
          description: 'Script ID to update (e.g., "my_script")',
        },
        config: {
          type: 'object',
          description: 'Updated script configuration object',
        },
        description: {
          type: 'string',
          description: 'Optional: Human-readable description of what changed and why (e.g., "Update sequence to add delay", "Modify service call target", "Add new action step"). This will be used in Git commit message.',
        },
      },
      required: ['script_id', 'config'],
    },
  },
  {
    name: 'ha_delete_script',
    description: '[WRITE] Delete script from Home Assistant. MODIFIES configuration - requires approval.',
    inputSchema: {
      type: 'object',
      properties: {
        script_id: {
          type: 'string',
          description: 'Script ID to delete (e.g., "my_script")',
        },
      },
      required: ['script_id'],
    },
  },

  // Git/Backup Operations
  {
    name: 'ha_git_commit',
    description: '[WRITE] Commit configuration to Git. Creates backup snapshot. If message is not provided and git_versioning_auto=false, returns suggested commit message that needs user confirmation.',
    inputSchema: {
      type: 'object',
      properties: {
        message: {
          type: 'string',
          description: 'Commit message describing the changes. If omitted and git_versioning_auto=false, the API will return a suggested message that you should show to the user for confirmation/editing before committing.',
        },
      },
    },
  },
  {
    name: 'ha_git_pending',
    description: '[READ-ONLY] Get information about uncommitted changes in shadow repository. Useful when git_versioning_auto=false to see what changes are pending commit. Safe operation - only reads data.',
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'ha_git_history',
    description: '[READ-ONLY] Get Git commit history. Safe operation - only reads data.',
    inputSchema: {
      type: 'object',
      properties: {
        limit: {
          type: 'number',
          description: 'Number of commits to retrieve (default: 20)',
        },
      },
    },
  },
  {
    name: 'ha_git_rollback',
    description: '[WRITE] Rollback configuration to specific commit. DESTRUCTIVE - requires approval!',
    inputSchema: {
      type: 'object',
      properties: {
        commit_hash: {
          type: 'string',
          description: 'Git commit hash to rollback to',
        },
      },
      required: ['commit_hash'],
    },
  },
  {
    name: 'ha_create_checkpoint',
    description: '[WRITE] Save the current configuration before making changes, with a tag and the user request description. Call at the start of a request. Edits made afterwards are still committed on their own.',
    inputSchema: {
      type: 'object',
      properties: {
        user_request: {
          type: 'string',
          description: 'Description of the user request (e.g., "Create nice_dark theme with dark blue header")',
        },
      },
      required: ['user_request'],
    },
  },
  {
    name: 'ha_end_checkpoint',
    description: '[WRITE] Close the open checkpoint and commit any changes still waiting. Call at the end of a request. A missed call does not drop edits: each write is committed as it happens.',
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'ha_git_diff',
    description: '[READ-ONLY] Show differences between commits. Safe operation - only reads data.',
    inputSchema: {
      type: 'object',
      properties: {
        commit1: {
          type: 'string',
          description: 'First commit hash (optional). If omitted, shows uncommitted changes',
        },
        commit2: {
          type: 'string',
          description: 'Second commit hash (optional). If omitted with commit1, shows changes since commit1 to HEAD',
        },
      },
    },
  },

  // System Operations
  {
    name: 'ha_check_config',
    description: '[READ-ONLY] Validate Home Assistant configuration. Safe operation - only checks, does not modify.',
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'ha_reload_config',
    description: '[WRITE] Reload Home Assistant configuration. APPLIES changes - requires approval!',
    inputSchema: {
      type: 'object',
      properties: {
        component: {
          type: 'string',
          description: 'Component to reload: "automations", "scripts", "templates", "core", or "all" (default: "all")',
          enum: ['automations', 'scripts', 'templates', 'core', 'all'],
        },
      },
    },
  },
  {
    name: 'ha_restart',
    description: '[WRITE] FULL restart of Home Assistant. Completely restarts HA Core. Use when configuration changes require full restart (e.g., new dashboards, integrations). HA will be unavailable for 30-60 seconds. DISRUPTIVE - requires approval!',
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'ha_get_logs',
    description: '[READ-ONLY] Get this add-on\'s own log (its connection and API chatter). For the Home Assistant Core log shown in Settings → System → Logs, use ha_core_logs. Safe operation - only reads data.',
    inputSchema: {
      type: 'object',
      properties: {
        limit: {
          type: 'number',
          description: 'Number of log entries to retrieve (default: 100)',
        },
        level: {
          type: 'string',
          description: 'Filter by log level: DEBUG, INFO, WARNING, ERROR (optional)',
          enum: ['DEBUG', 'INFO', 'WARNING', 'ERROR'],
        },
      },
    },
  },
  {
    name: 'ha_core_logs',
    description: '[READ-ONLY] Read the Home Assistant journal from Supervisor: Core (Settings → System → Logs), the Supervisor, or the host OS. Default source is core. level keeps that level and above plus the following traceback. host is the OS journal and is noisy. Not available outside Home Assistant OS. Safe operation - only reads data.',
    inputSchema: {
      type: 'object',
      properties: {
        source: {
          type: 'string',
          description: 'Which journal to read. Default: core',
          enum: ['core', 'supervisor', 'host'],
        },
        lines: {
          type: 'number',
          description: 'How many recent lines to fetch (default 100, max 500)',
        },
        level: {
          type: 'string',
          description: 'Optional minimum level. WARNING keeps warnings, errors, and critical lines.',
          enum: ['DEBUG', 'INFO', 'WARNING', 'ERROR', 'CRITICAL'],
        },
      },
    },
  },
  {
    name: 'ha_get_repairs',
    description: '[READ-ONLY] Get Home Assistant repair issues (configuration problems, deprecations, broken integrations). Similar to Settings -> System -> Repairs in the HA UI. Use to diagnose configuration issues.',
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'ha_get_snapshot',
    description: '[READ-ONLY] Get an aggregated snapshot of the Home Assistant instance: entity states, areas, devices, integrations, and automations in a single call. Use this to get full context about the user\'s smart home setup. Each section is optional via the include parameter to avoid overloading the context window.',
    inputSchema: {
      type: 'object',
      properties: {
        include: {
          type: 'string',
          description: 'Comma-separated sections to include: states, areas, devices, config_entries, automations. Default: "states,areas"',
        },
        domains: {
          type: 'string',
          description: 'Comma-separated domain filter for states (e.g. "light,switch,sensor"). Only applies to the states section.',
        },
        area_id: {
          type: 'string',
          description: 'Filter states and devices by area_id',
        },
        summary_only: {
          type: 'boolean',
          description: 'If true, states return only entity_id + state without full attributes (saves tokens). Default: false',
        },
      },
    },
  },
  {
    name: 'ha_logbook_entries',
    description: '[READ-ONLY] Fetch Home Assistant logbook entries for analyzing automations, scripts, and other events.',
    inputSchema: {
      type: 'object',
      properties: {
        start_time: {
          type: 'string',
          description: 'ISO timestamp (UTC) for the start of the window. Optional if lookback_minutes is provided.',
        },
        end_time: {
          type: 'string',
          description: 'ISO timestamp (UTC) for the end of the window. Defaults to now.',
        },
        lookback_minutes: {
          type: 'number',
          description: 'Lookback window in minutes when start_time is omitted (default: 120).',
        },
        limit: {
          type: 'number',
          description: 'Maximum number of entries to return (default: 100).',
        },
        entity_id: {
          type: 'string',
          description: 'Filter by a single entity_id (e.g., "script.my_script").',
        },
        entity_ids: {
          type: 'array',
          description: 'List of entity_ids to include (comma-separated or repeated query values).',
          items: { type: 'string' },
        },
        domains: {
          type: 'array',
          description: 'Filter by domains (e.g., automation, script, light).',
          items: { type: 'string' },
        },
        event_types: {
          type: 'array',
          description: 'Filter by logbook event types (e.g., automation_triggered, script_started).',
          items: { type: 'string' },
        },
        search: {
          type: 'string',
          description: 'Case-insensitive search string for name/message/entity_id.',
        },
      },
    },
  },
  {
    name: 'ha_install_hacs',
    description: '[WRITE] Install HACS (Home Assistant Community Store). Downloads latest HACS from GitHub, installs to custom_components, and restarts Home Assistant. Opens access to 1000+ integrations. MODIFIES configuration - requires approval!',
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'ha_uninstall_hacs',
    description: '[WRITE] Uninstall HACS itself (the whole Community Store). Removes the HACS directory and storage files, then restarts Home Assistant. To remove one integration, theme, or dashboard card, use ha_hacs_remove_repository instead. DESTRUCTIVE - requires approval!',
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'ha_hacs_status',
    description: '[READ-ONLY] Check if HACS is installed and get version info. ALWAYS call this FIRST when user mentions HACS or asks about custom integrations. If not installed, offer to install via ha_install_hacs. Safe operation - only reads data.',
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'ha_hacs_list_repositories',
    description: '[READ-ONLY] List available HACS repositories (integrations, themes, plugins) with pagination/filtering. Requires HACS. Safe operation - only reads data. If has_next=true, request next page.',
    inputSchema: {
      type: 'object',
      properties: {
        category: {
          type: 'string',
          description: 'Optional category filter',
          enum: ['integration', 'theme', 'plugin', 'appdaemon', 'netdaemon', 'python_script'],
        },
        search: {
          type: 'string',
          description: 'Optional substring search in repository full name/name/description',
        },
        page: {
          type: 'number',
          description: 'Page number (1-based, default 1)',
        },
        page_size: {
          type: 'number',
          description: 'Repositories per page (default 250, max 500)',
        },
        full_list: {
          type: 'boolean',
          description: 'If true, return full list without pagination',
        },
      },
    },
  },
  {
    name: 'ha_hacs_install_repository',
    description: '[WRITE] Install integration/theme/plugin from HACS. Requires HACS to be installed. MODIFIES configuration - requires approval!',
    inputSchema: {
      type: 'object',
      properties: {
        repository: {
          type: 'string',
          description: 'Repository name to install (e.g., "AlexxIT/XiaomiGateway3")',
        },
        category: {
          type: 'string',
          description: 'Repository category: integration, theme, plugin, appdaemon, netdaemon, python_script (default: integration)',
          enum: ['integration', 'theme', 'plugin', 'appdaemon', 'netdaemon', 'python_script'],
        },
      },
      required: ['repository'],
    },
  },
  {
    name: 'ha_hacs_remove_repository',
    description: '[WRITE] Remove one installed HACS repository, the same as the HACS Remove button. Deletes the downloaded files and, for a dashboard card, its Lovelace resource. Does not uninstall HACS and does not delete an integration config entry. Pass the same author/name used to install it. DESTRUCTIVE - requires approval.',
    inputSchema: {
      type: 'object',
      properties: {
        repository: {
          type: 'string',
          description: 'Repository full name (e.g. "author/card-name") or the HACS repository_id from ha_hacs_list_repositories',
        },
      },
      required: ['repository'],
    },
  },
  {
    name: 'ha_hacs_search',
    description: '[READ-ONLY] Search HACS repositories by name, author, or description. If HACS not installed yet, use ha_hacs_status first and offer to install HACS. Safe operation - only reads data.',
    inputSchema: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: 'Search query (e.g., "xiaomi", "gateway", "sensor")',
        },
        category: {
          type: 'string',
          description: 'Filter by category (optional)',
          enum: ['integration', 'theme', 'plugin', 'appdaemon', 'netdaemon', 'python_script'],
        },
      },
      required: ['query'],
    },
  },
  {
    name: 'ha_hacs_update_all',
    description: '[WRITE] Update all installed HACS repositories to latest versions. Home Assistant restart required after updates. MODIFIES configuration - requires approval!',
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'ha_hacs_repository_details',
    description: '[READ-ONLY] Get detailed information about a specific HACS repository (stars, authors, versions, etc). Safe operation - only reads data.',
    inputSchema: {
      type: 'object',
      properties: {
        repository_id: {
          type: 'string',
          description: 'Repository identifier (e.g., "AlexxIT/XiaomiGateway3" or part of entity_id)',
        },
      },
      required: ['repository_id'],
    },
  },

  // ==================== Add-on Management ====================

  {
    name: 'ha_list_store_addons',
    description: '[READ-ONLY] List add-ons from add-on store catalog with pagination/filtering. Safe operation - only reads data. If has_next=true, request next page.',
    inputSchema: {
      type: 'object',
      properties: {
        search: {
          type: 'string',
          description: 'Optional substring search in add-on name, slug, description',
        },
        page: {
          type: 'number',
          description: 'Page number (1-based, default 1)',
        },
        page_size: {
          type: 'number',
          description: 'Add-ons per page (default 250, max 500)',
        },
        full_list: {
          type: 'boolean',
          description: 'If true, return full list without pagination',
        },
      },
    },
  },
  {
    name: 'ha_list_addons',
    description: '[READ-ONLY] List available Home Assistant add-ons with pagination/filtering. Safe operation - only reads data. If has_next=true, request next page.',
    inputSchema: {
      type: 'object',
      properties: {
        search: {
          type: 'string',
          description: 'Optional substring search in add-on name, slug, description',
        },
        page: {
          type: 'number',
          description: 'Page number (1-based, default 1)',
        },
        page_size: {
          type: 'number',
          description: 'Add-ons per page (default 250, max 500)',
        },
        full_list: {
          type: 'boolean',
          description: 'If true, return full list without pagination',
        },
      },
    },
  },
  {
    name: 'ha_list_installed_addons',
    description: '[READ-ONLY] List only installed add-ons. Safe operation - only reads data.',
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'ha_addon_info',
    description: '[READ-ONLY] Get detailed information about a specific add-on (configuration, state, version, etc). Safe operation - only reads data.',
    inputSchema: {
      type: 'object',
      properties: {
        slug: {
          type: 'string',
          description: 'Add-on slug (e.g., "core_mosquitto", "a0d7b954_zigbee2mqtt")',
        },
      },
      required: ['slug'],
    },
  },
  {
    name: 'ha_addon_logs',
    description: '[READ-ONLY] Get add-on logs for troubleshooting. Safe operation - only reads data.',
    inputSchema: {
      type: 'object',
      properties: {
        slug: {
          type: 'string',
          description: 'Add-on slug',
        },
        lines: {
          type: 'number',
          description: 'Number of log lines to return (default: 100)',
        },
      },
      required: ['slug'],
    },
  },
  {
    name: 'ha_install_addon',
    description: '[WRITE] Install a Home Assistant add-on. MODIFIES system - requires approval. Installation can take several minutes.',
    inputSchema: {
      type: 'object',
      properties: {
        slug: {
          type: 'string',
          description: 'Add-on slug to install (e.g., "core_mosquitto" for Mosquitto MQTT, "a0d7b954_zigbee2mqtt" for Zigbee2MQTT)',
        },
      },
      required: ['slug'],
    },
  },
  {
    name: 'ha_uninstall_addon',
    description: '[WRITE] Uninstall a Home Assistant add-on. DESTRUCTIVE - requires approval! Removes add-on and its data.',
    inputSchema: {
      type: 'object',
      properties: {
        slug: {
          type: 'string',
          description: 'Add-on slug to uninstall',
        },
      },
      required: ['slug'],
    },
  },
  {
    name: 'ha_start_addon',
    description: '[WRITE] Start an add-on. MODIFIES system - requires approval.',
    inputSchema: {
      type: 'object',
      properties: {
        slug: {
          type: 'string',
          description: 'Add-on slug to start',
        },
      },
      required: ['slug'],
    },
  },
  {
    name: 'ha_stop_addon',
    description: '[WRITE] Stop a running add-on. MODIFIES system - requires approval.',
    inputSchema: {
      type: 'object',
      properties: {
        slug: {
          type: 'string',
          description: 'Add-on slug to stop',
        },
      },
      required: ['slug'],
    },
  },
  {
    name: 'ha_restart_addon',
    description: '[WRITE] Restart an add-on. MODIFIES system - requires approval.',
    inputSchema: {
      type: 'object',
      properties: {
        slug: {
          type: 'string',
          description: 'Add-on slug to restart',
        },
      },
      required: ['slug'],
    },
  },
  {
    name: 'ha_update_addon',
    description: '[WRITE] Update an add-on to latest version. MODIFIES system - requires approval. Update can take several minutes.',
    inputSchema: {
      type: 'object',
      properties: {
        slug: {
          type: 'string',
          description: 'Add-on slug to update',
        },
      },
      required: ['slug'],
    },
  },
  {
    name: 'ha_get_addon_options',
    description: '[READ-ONLY] Get add-on configuration options. Safe operation - only reads data.',
    inputSchema: {
      type: 'object',
      properties: {
        slug: {
          type: 'string',
          description: 'Add-on slug',
        },
      },
      required: ['slug'],
    },
  },
  {
    name: 'ha_set_addon_options',
    description: '[WRITE] Set add-on configuration options. MODIFIES configuration - requires approval. Add-on may need restart.',
    inputSchema: {
      type: 'object',
      properties: {
        slug: {
          type: 'string',
          description: 'Add-on slug',
        },
        options: {
          type: 'object',
          description: 'Configuration options to set (key-value pairs)',
        },
      },
      required: ['slug', 'options'],
    },
  },
  {
    name: 'ha_list_repositories',
    description: '[READ-ONLY] List all add-on repositories connected to Home Assistant. Shows which sources provide available add-ons. Safe operation - only reads data.',
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'ha_add_repository',
    description: '[WRITE] Add a custom add-on repository to Home Assistant. MODIFIES configuration - requires approval. Use to add community repositories with popular add-ons (Zigbee2MQTT, Node-RED, ESPHome, etc).',
    inputSchema: {
      type: 'object',
      properties: {
        repository_url: {
          type: 'string',
          description: 'Repository URL to add (e.g., https://github.com/hassio-addons/repository)',
        },
      },
      required: ['repository_url'],
    },
  },

  // ==================== Lovelace Dashboard ====================

  {
    name: 'ha_analyze_entities_for_dashboard',
    description: '[READ-ONLY] Get entities for AI-driven dashboard generation with pagination/filtering. Safe operation - only reads data. Use summary_only=true to reduce payload; if has_next=true, request next page.',
    inputSchema: {
      type: 'object',
      properties: {
        domains: {
          type: 'array',
          items: { type: 'string' },
          description: 'Optional domain filters (e.g., ["climate", "light"])',
        },
        summary_only: {
          type: 'boolean',
          description: 'If true, return lightweight entity summary instead of full state objects',
        },
        page: {
          type: 'number',
          description: 'Page number (1-based, default 1)',
        },
        page_size: {
          type: 'number',
          description: 'Entities per page (default 250, max 500)',
        },
        full_list: {
          type: 'boolean',
          description: 'If true, return full list without pagination',
        },
      },
    },
  },
  {
    name: 'ha_preview_dashboard',
    description: '[READ-ONLY] Preview current Lovelace dashboard configuration. Shows existing ui-lovelace.yaml if configured. Safe operation - only reads data.',
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'ha_apply_dashboard',
    description: '[WRITE] Apply generated dashboard configuration to Home Assistant. Creates file, auto-registers in configuration.yaml, and restarts HA. Creates automatic Git backup. MODIFIES configuration - requires approval! Provide a meaningful description of what the dashboard shows (e.g., "Main dashboard with climate and lights", "Overview of all sensors").',
    inputSchema: {
      type: 'object',
      properties: {
        dashboard_config: {
          type: 'object',
          description: 'Dashboard configuration object (from ha_generate_dashboard)',
        },
        create_backup: {
          type: 'boolean',
          description: 'Create Git backup before applying (default: true)',
        },
        filename: {
          type: 'string',
          description: 'Dashboard filename (default: ai-dashboard.yaml)',
        },
        register_dashboard: {
          type: 'boolean',
          description: 'Auto-register dashboard in configuration.yaml (default: true)',
        },
        description: {
          type: 'string',
          description: 'Optional: Human-readable description of what the dashboard shows and why (e.g., "Main dashboard with climate controls and lights", "Overview dashboard showing all sensors and devices"). This will be used in Git commit message.',
        },
      },
      required: ['dashboard_config'],
    },
  },
  {
    name: 'ha_delete_dashboard',
    description: '[WRITE] Delete dashboard file and remove from configuration.yaml. Restarts Home Assistant. Creates automatic Git backup. DESTRUCTIVE - requires approval!',
    inputSchema: {
      type: 'object',
      properties: {
        filename: {
          type: 'string',
          description: 'Dashboard filename to delete (e.g., ai-dashboard.yaml)',
        },
        remove_from_config: {
          type: 'boolean',
          description: 'Remove from configuration.yaml (default: true)',
        },
        create_backup: {
          type: 'boolean',
          description: 'Create Git backup before deleting (default: true)',
        },
      },
      required: ['filename'],
    },
  },

  // ==================== Service Calls ====================

  ...accessTools,
  {
    name: 'ha_call_service',
    description: '[WRITE] Call a Home Assistant service. For locks and covers use ha_lock, ha_unlock, ha_open_lock, ha_open_cover, ha_close_cover or ha_stop_cover. Never use toggle for access control. Position and tilt require a verified shade. MODIFIES system state - requires approval. Examples: number.set_value, light.turn_on, climate.set_temperature, switch.turn_on. For a service whose result is the data it returns (weather.get_forecasts, calendar.get_events, todo.get_items, or any action that requires a response), set return_response true or the result is dropped.',
    inputSchema: {
      type: 'object',
      properties: {
        domain: {
          type: 'string',
          description: 'Service domain (e.g., "number", "light", "climate", "switch", "input_number")',
        },
        service: {
          type: 'string',
          description: 'Service name (e.g., "set_value", "turn_on", "set_temperature", "turn_off")',
        },
        service_data: {
          type: 'object',
          description: 'Service data (e.g., {"entity_id": "number.alex_trv_local_temperature_offset", "value": -2.0} for number.set_value)',
        },
        target: {
          type: 'object',
          description: 'Target entity/entities (e.g., {"entity_id": "light.living_room"} or {"entity_id": ["light.room1", "light.room2"]})',
        },
        wait_for_state: {
          type: 'string',
          description: 'If set, poll target entity until it reaches this state (e.g., "on", "off", "21.0"). Eliminates race conditions.',
        },
        wait_timeout: {
          type: 'number',
          exclusiveMinimum: 0, maximum: 60,
          description: 'Max seconds to wait for one entity (default 10). Only used with wait_for_state.',
        },
        return_response: {
          type: 'boolean',
          description: 'Ask Home Assistant to return the service response. Required for weather.get_forecasts, calendar.get_events, todo.get_items, and services that refuse a caller that does not accept a response.',
        },
      },
      required: ['domain', 'service'],
    },
  },

  // ==================== History & Statistics ====================

  {
    name: 'ha_get_history',
    description: '[READ-ONLY] Get state history for an entity over a time period. Safe operation. Use to analyze trends, check when something changed, or debug automation timing.',
    inputSchema: {
      type: 'object',
      properties: {
        entity_id: {
          type: 'string',
          description: 'Entity ID to get history for (e.g., "sensor.bedroom_temperature")',
        },
        start: {
          type: 'string',
          description: 'Start time in ISO format (default: 24h ago). Example: "2026-05-01T00:00:00"',
        },
        end: {
          type: 'string',
          description: 'End time in ISO format (default: now)',
        },
        minimal_response: {
          type: 'boolean',
          description: 'If true (default), return minimal state data to save tokens',
        },
      },
      required: ['entity_id'],
    },
  },
  {
    name: 'ha_get_statistics',
    description: '[READ-ONLY] Get long-term statistics for an entity (energy consumption, temperature trends, etc.). Safe operation.',
    inputSchema: {
      type: 'object',
      properties: {
        entity_id: {
          type: 'string',
          description: 'Entity ID to get statistics for (e.g., "sensor.energy_consumption")',
        },
        period: {
          type: 'string',
          description: 'Statistics period: "5minute", "hour", "day", "week", "month" (default: "hour")',
          enum: ['5minute', 'hour', 'day', 'week', 'month'],
        },
        start: {
          type: 'string',
          description: 'Start time in ISO format (default: 7 days ago)',
        },
        end: {
          type: 'string',
          description: 'End time in ISO format (default: now)',
        },
      },
      required: ['entity_id'],
    },
  },

  // ==================== Blueprints ====================

  {
    name: 'ha_list_blueprints',
    description: '[READ-ONLY] List available automation or script blueprints. Safe operation. Use to find community-shared templates.',
    inputSchema: {
      type: 'object',
      properties: {
        domain: {
          type: 'string',
          description: 'Blueprint domain: "automation" (default) or "script"',
          enum: ['automation', 'script'],
        },
      },
    },
  },
  {
    name: 'ha_import_blueprint',
    description: '[WRITE] Import a blueprint from a URL (community forum, GitHub). MODIFIES configuration.',
    inputSchema: {
      type: 'object',
      properties: {
        url: {
          type: 'string',
          description: 'URL to import blueprint from (e.g., Home Assistant community forum URL or GitHub raw URL)',
        },
      },
      required: ['url'],
    },
  },

  // ==================== Calendar & Todo ====================

  {
    name: 'ha_list_calendars',
    description: '[READ-ONLY] List all calendar entities. Safe operation.',
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'ha_get_calendar_events',
    description: '[READ-ONLY] Get events from a calendar entity for a date range. Safe operation.',
    inputSchema: {
      type: 'object',
      properties: {
        entity_id: {
          type: 'string',
          description: 'Calendar entity ID (e.g., "calendar.personal")',
        },
        start: {
          type: 'string',
          description: 'Start time in ISO format (default: now)',
        },
        end: {
          type: 'string',
          description: 'End time in ISO format (default: 7 days from now)',
        },
      },
      required: ['entity_id'],
    },
  },
  {
    name: 'ha_list_todos',
    description: '[READ-ONLY] Get items from a todo list entity. Safe operation.',
    inputSchema: {
      type: 'object',
      properties: {
        entity_id: {
          type: 'string',
          description: 'Todo list entity ID (e.g., "todo.shopping_list")',
        },
      },
      required: ['entity_id'],
    },
  },
  {
    name: 'ha_create_todo',
    description: '[WRITE] Add an item to a todo list. MODIFIES data.',
    inputSchema: {
      type: 'object',
      properties: {
        entity_id: {
          type: 'string',
          description: 'Todo list entity ID (e.g., "todo.shopping_list")',
        },
        item: {
          type: 'string',
          description: 'Todo item text to add',
        },
      },
      required: ['entity_id', 'item'],
    },
  },

  // ==================== Zones ====================

  {
    name: 'ha_list_zones',
    description: '[READ-ONLY] List all zones configured in Home Assistant (used for presence detection). Safe operation.',
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'ha_create_zone',
    description: '[WRITE] Create a new zone for presence detection. MODIFIES configuration.',
    inputSchema: {
      type: 'object',
      properties: {
        name: {
          type: 'string',
          description: 'Zone name (e.g., "Office")',
        },
        latitude: {
          type: 'number',
          description: 'Zone center latitude',
        },
        longitude: {
          type: 'number',
          description: 'Zone center longitude',
        },
        radius: {
          type: 'number',
          description: 'Zone radius in meters (default: 100)',
        },
        icon: {
          type: 'string',
          description: 'MDI icon (e.g., "mdi:office-building")',
        },
      },
      required: ['name', 'latitude', 'longitude'],
    },
  },
  {
    name: 'ha_delete_zone',
    description: '[WRITE] Delete a zone. MODIFIES configuration.',
    inputSchema: {
      type: 'object',
      properties: {
        zone_id: {
          type: 'string',
          description: 'Zone ID to delete',
        },
      },
      required: ['zone_id'],
    },
  },

  // ==================== Themes ====================

  {
    name: 'ha_list_themes',
    description: '[READ-ONLY] List all available themes in Home Assistant. Safe operation - only reads data.',
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },

  {
    name: 'ha_get_theme',
    description: '[READ-ONLY] Get theme content and configuration. Safe operation - only reads data.',
    inputSchema: {
      type: 'object',
      properties: {
        theme_name: {
          type: 'string',
          description: 'Theme name (without .yaml extension, e.g., "nice_dark")',
        },
      },
      required: ['theme_name'],
    },
  },

  {
    name: 'ha_create_theme',
    description: '[WRITE] Create a new theme in Home Assistant. MODIFIES configuration - requires approval. After creation, call ha_reload_themes or restart HA. Provide a meaningful description of the theme (e.g., "Dark theme with blue accents", "Light theme for daytime use").',
    inputSchema: {
      type: 'object',
      properties: {
        theme_name: {
          type: 'string',
          description: 'Theme name (without .yaml extension, e.g., "nice_dark")',
        },
        theme_config: {
          type: 'object',
          description: 'Theme configuration object with CSS variables (e.g., {"primary-color": "#ffb74d", "accent-color": "#ffb74d", ...})',
        },
        description: {
          type: 'string',
          description: 'Optional: Human-readable description of the theme and why it was created (e.g., "Dark theme with blue accents for better visibility", "Light theme optimized for daytime use"). This will be used in Git commit message.',
        },
      },
      required: ['theme_name', 'theme_config'],
    },
  },

  {
    name: 'ha_update_theme',
    description: '[WRITE] Update an existing theme in Home Assistant. MODIFIES configuration - requires approval. After update, call ha_reload_themes or restart HA. Provide a meaningful description of what changed (e.g., "Change primary color to blue", "Adjust contrast for better readability").',
    inputSchema: {
      type: 'object',
      properties: {
        theme_name: {
          type: 'string',
          description: 'Theme name (without .yaml extension, e.g., "nice_dark")',
        },
        theme_config: {
          type: 'object',
          description: 'Theme configuration object with CSS variables (e.g., {"primary-color": "#ffb74d", "accent-color": "#ffb74d", ...})',
        },
        description: {
          type: 'string',
          description: 'Optional: Human-readable description of what changed and why (e.g., "Change primary color to blue for better visibility", "Adjust contrast for better readability in dark mode"). This will be used in Git commit message.',
        },
      },
      required: ['theme_name', 'theme_config'],
    },
  },

  {
    name: 'ha_delete_theme',
    description: '[WRITE] Delete a theme from Home Assistant. DESTRUCTIVE - requires approval! After deletion, call ha_reload_themes or restart HA.',
    inputSchema: {
      type: 'object',
      properties: {
        theme_name: {
          type: 'string',
          description: 'Theme name (without .yaml extension, e.g., "nice_dark")',
        },
      },
      required: ['theme_name'],
    },
  },

  {
    name: 'ha_reload_themes',
    description: '[WRITE] Reload themes in Home Assistant. MODIFIES system state - requires approval. Calls frontend.reload_themes service.',
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },

  {
    name: 'ha_check_theme_config',
    description: '[READ-ONLY] Check if themes are configured in configuration.yaml. Safe operation - only reads data.',
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
];


