import type { Tool } from '@modelcontextprotocol/sdk/types.js';

export const accessActions = [
  ['lock', 'lock', 'Lock one lock.'],
  ['unlock', 'lock', 'Unlock one lock only on explicit request.'],
  ['open_lock', 'lock', 'Unlatch one lock only on explicit request. Dispatch only.'],
  ['open_cover', 'cover', 'Open one cover or garage door only on explicit request.'],
  ['close_cover', 'cover', 'Close one cover or garage door.'],
  ['stop_cover', 'cover', 'Stop one moving cover. Dispatch only.'],
] as const;

export type AccessAction = typeof accessActions[number][0];

export const accessTools: Tool[] = accessActions.map(([action, domain, description]) => ({
  name: 'ha_' + action,
  description: '[WRITE] ' + description + ' Confirm the exact target and direction. Never retry automatically or substitute toggle. Only verified=true confirms the expected HA state.',
  annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: false },
  inputSchema: {
    type: 'object',
    additionalProperties: false,
    properties: {
      entity_id: { type: 'string', pattern: '^' + domain + '\\.[a-z0-9_]+$' },
      wait_timeout: { type: 'number', exclusiveMinimum: 0, maximum: 60, default: 15, description: 'State check deadline in seconds where supported.' },
    },
    required: ['entity_id'],
  },
}));
