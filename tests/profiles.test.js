import assert from 'node:assert/strict';
import test from 'node:test';
import { selectProfile } from '../build/profiles.js';
import { tools } from '../build/tools/index.js';
import { HAClient } from '../build/ha-client.js';

test('default profile preserves full catalog, unknown names fail closed', () => {
  assert.deepEqual(selectProfile().tools, tools);
  assert.deepEqual(selectProfile('full').tools, tools);
  for (const invalid of ['all', '', 'readonly,', 'control,full', '__proto__', 'constructor']) {
    assert.throws(() => selectProfile(invalid), /HA_MCP_PROFILE/);
  }
});

for (const [profile, included, excluded] of [
  ['readonly', 'get_entity_state', 'call_service'],
  ['control', 'close_cover', 'write_file'],
  ['files', 'write_file', 'unlock'],
  ['automation', 'create_automation', 'apply_dashboard'],
  ['dashboard', 'apply_dashboard', 'call_service'],
  ['maintenance', 'restart_addon', 'unlock'],
]) {
  test(profile + ' lists only callable tools', () => {
    const { tools: available, handler } = selectProfile(profile);
    assert.ok(JSON.stringify(available).length < JSON.stringify(tools).length / 2);
    assert.equal(typeof handler('ha_' + included), 'function');
    assert.equal(handler('ha_' + excluded), undefined);
    assert.equal(handler('constructor'), undefined);
    const names = new Set(available.map(t => t.name));
    for (const t of tools) assert.equal(names.has(t.name), !!handler(t.name));
  });
}

test('combined profiles deduplicate tools and retain catalog order', () => {
  const names = selectProfile('control, readonly,control').tools.map(t => t.name);
  assert.deepEqual(names, selectProfile('readonly,control').tools.map(t => t.name));
  assert.equal(names.length, new Set(names).size);
  assert.ok(names.includes('ha_lock') && names.includes('ha_get_history'));
});

test('file revision travels through read and conditional write without legacy fallback', async () => {
  const client = new HAClient({ baseURL: 'http://example.invalid', token: 'test' });
  const { handler } = selectProfile('files');
  const revision = 'a'.repeat(64);
  const path = 'a.yaml';
  const calls = [];
  client.client.defaults.adapter = async config => {
    calls.push(config.url);
    if (config.method === 'get') return { data: { content: 'a: 1', revision }, status: 200, config };
    if (config.url.endsWith('write_if_current')) {
      assert.equal(JSON.parse(config.data).expected_revision, revision);
      throw new Error('conflict');
    }
    return { data: { data: {} }, status: 200, config };
  };
  const result = await handler('ha_read_file')(client, { path });
  assert.equal(result.content[0].text, 'a: 1');
  assert.ok(result.content[1].text.includes(revision));
  await assert.rejects(handler('ha_write_file')(client, { path, content: 'a: 2', expected_revision: revision }), /conflict/);
  assert.deepEqual(calls, ['/api/files/read', '/api/files/write_if_current']);
  await handler('ha_write_file')(client, { path, content: 'a: 2' });
  assert.equal(calls.at(-1), '/api/files/write');
});

test('stdio advertises readonly and rejects a hidden service before transport', async () => {
  const { spawnSync } = await import('node:child_process');
  const messages = [
    { id: 1, method: 'initialize', params: { protocolVersion: '2025-03-26', capabilities: {}, clientInfo: { name: 'test', version: '1' } } },
    { method: 'notifications/initialized' },
    { id: 2, method: 'tools/list', params: {} },
    { id: 3, method: 'tools/call', params: { name: 'ha_call_service', arguments: { domain: 'light', service: 'toggle' } } },
  ];
  const child = spawnSync(process.execPath, ['--input-type=module', '-e', `
    import axios from 'axios';
    axios.defaults.adapter = async config => {
      if (config.url !== '/api/health') throw new Error('Unexpected HTTP request');
      return {data:{status:'healthy'},status:200,config};
    };
    await import('./build/index.js');
  `], {
    env: { ...process.env, HA_AGENT_KEY: 'test', HA_AGENT_URL: 'http://example.invalid', HA_MCP_PROFILE: 'readonly' },
    encoding: 'utf8', timeout: 5000,
    input: messages.map(m => JSON.stringify({ jsonrpc: '2.0', ...m })).join('\n') + '\n',
  });
  assert.equal(child.status, 0, child.stderr);
  const replies = child.stdout.trim().split('\n').map(line => JSON.parse(line));
  assert.deepEqual(replies.find(r => r.id === 2).result.tools, selectProfile('readonly').tools);
  const denied = replies.find(r => r.id === 3).result;
  assert.equal(denied.isError, true);
  assert.match(denied.content[0].text, /Unknown tool/);
});
