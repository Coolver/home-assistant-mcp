import test from 'node:test';
import assert from 'node:assert/strict';
import { HAClient } from '../build/ha-client.js';
import { toolHandlers } from '../build/handlers.js';
import { tools } from '../build/tools/index.js';
import { normalizeToolArgs } from '../build/arg-normalizer.js';

const entity_id = 'climate.test_trv';
const cases = [
  ['ha_zha_device_diagnostics', 'device', { entity_id, include_clusters: true }],
  ['ha_zha_read_attribute', 'attribute', { entity_id, cluster_id: '0xFC11', attribute: '0x6013' }],
  ['ha_zha_read_attribute', 'attribute', {
    entity_id, endpoint_id: 2, cluster_id: 25, cluster_type: 'out', attribute: 2, manufacturer: 0,
  }],
  ['ha_zha_verify_setpoint', 'verify_setpoint', { entity_id, expected_c: 21.5, endpoint_id: 1 }],
];

for (const [name, path, params] of cases) {
  test(`${name} sends a single authenticated GET to ${path} with ${Object.keys(params).length} arguments`, async () => {
    const matches = tools.filter(t => t.name === name);
    assert.equal(matches.length, 1);
    const [tool] = matches;
    assert.equal(tool.annotations.readOnlyHint, true);
    assert.equal(tool.inputSchema.additionalProperties, false);
    assert.ok(tool.inputSchema.required.every(key => key in params));
    assert.ok(Object.keys(params).every(key => key in tool.inputSchema.properties));
    assert.match(entity_id, new RegExp(tool.inputSchema.properties.entity_id.pattern));

    const client = new HAClient({ baseURL: 'http://example.invalid', token: 'test' });
    let calls = 0;
    const response = { success: true, matches: false, value_int: 0, lqi: null };
    client.client.defaults.adapter = async config => {
      calls++;
      const url = new URL(client.client.getUri(config));
      assert.equal(config.headers.Authorization, 'Bearer test');
      assert.equal(config.method, 'get');
      assert.equal(url.pathname, '/api/zha/' + path);
      assert.deepEqual(Object.fromEntries(url.searchParams),
        Object.fromEntries(Object.entries(params).map(([k, v]) => [k, String(v)])));
      assert.equal(config.data, undefined);
      return { data: response, status: 200, headers: {}, config };
    };
    const args = normalizeToolArgs(name, { ...params, type: 'call_service', value: 'ignored' });
    const result = await toolHandlers[name](client, args);
    assert.deepEqual(JSON.parse(result.content[0].text), response);
    assert.equal(calls, 1);
  });
}
