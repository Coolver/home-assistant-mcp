import test from 'node:test';
import assert from 'node:assert/strict';
import { HAClient } from '../build/ha-client.js';
import { toolHandlers } from '../build/handlers.js';
import { tools } from '../build/tools/index.js';

function mockClient(success = true) {
  const client = new HAClient({ baseURL: 'http://example.invalid', token: 'test' });
  const calls = [];
  client.client.defaults.adapter = async config => {
    assert.equal(config.headers.Authorization, 'Bearer test');
    assert.equal(config.method, 'post');
    calls.push([config.url, JSON.parse(config.data)]);
    return { data: { success }, status: 200, config };
  };
  return { calls, client };
}

for (const action of ['lock', 'unlock', 'open_lock', 'open_cover', 'close_cover', 'stop_cover']) {
  test('fixed direction ' + action, async () => {
    const name = 'ha_' + action;
    const matches = tools.filter(t => t.name === name);
    assert.equal(matches.length, 1);
    const { inputSchema, annotations } = matches[0];
    assert.equal(annotations.destructiveHint, true);
    assert.equal(inputSchema.additionalProperties, false);
    const entity_id = action.endsWith('cover') ? 'cover.garage' : 'lock.front';
    assert.match(entity_id, new RegExp(inputSchema.properties.entity_id.pattern));
    const { client, calls } = mockClient();
    const args = { entity_id, wait_timeout: 10 };
    const result = await toolHandlers[name](client, args);
    assert.equal(result.isError, false);
    assert.deepEqual(calls, [['/api/entities/access/' + action, args]]);
  });
}

test('invalid or ambiguous targets never leave MCP', async () => {
  const { client, calls } = mockClient();
  for (const override of [{ entity_id: 'cover.a' }, { entity_id: 'lock.a,lock.b' },
    { entity_id: ['lock.a'] }, { action: 'unlock' }, { target: {} }, { wait_timeout: 61 }]) {
    await assert.rejects(toolHandlers.ha_lock(client, { entity_id: 'lock.a', ...override }));
  }
  assert.deepEqual(calls, []);
});

test('unconfirmed state is an MCP error and never retried', async () => {
  const { client, calls } = mockClient(false);
  const result = await toolHandlers.ha_lock(client, { entity_id: 'lock.front' });
  assert.equal(result.isError, true);
  assert.equal(calls.length, 1);
});

test('sensitive generic services require an agent with policy support', async () => {
  const { client, calls } = mockClient();
  for (const [domain, service] of [['lock', 'unlock'], ['cover', 'toggle'],
    ['homeassistant', 'turn_on'], ['homeassistant', 'toggle'], ['homeassistant', 'turn_off']]) {
    await toolHandlers.ha_call_service(client, { domain, service });
    assert.equal(calls.at(-1)[0], '/api/entities/guarded_service');
  }
  await toolHandlers.ha_call_service(client, { domain: 'light', service: 'toggle' });
  assert.equal(calls.at(-1)[0], '/api/entities/call_service');
  await assert.rejects(toolHandlers.ha_call_service(client, { domain: 'LOCK', service: 'unlock' }));
  assert.equal(calls.length, 6);
});

test('every exposed tool has one handler and a unique name', () => {
  assert.deepEqual(tools.map(tool => tool.name).sort(), Object.keys(toolHandlers).sort());
});
