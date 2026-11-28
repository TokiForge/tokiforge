import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

test('a stdio client can discover and inspect Harbor tokens', { timeout: 20000 }, async () => {
  const cli = fileURLToPath(new URL('../dist/cli.js', import.meta.url));
  const project = fileURLToPath(new URL('../../../examples/storefront/', import.meta.url));
  const transport = new StdioClientTransport({ command: process.execPath, args: [cli, 'mcp', '--project', project] });
  const client = new Client({ name: 'tokiforge-contract', version: '1.0' });
  const protocolErrors = [];
  client.onerror = error => protocolErrors.push(error.message);
  try {
    await client.connect(transport);
    assert.equal(client.getServerVersion().name, 'tokiforge');
    const { tools } = await client.listTools();
    assert.equal(tools.length, 4);
    assert.ok(tools.every(tool => tool.annotations.readOnlyHint));
    const call = async (name, args = {}) => {
      const response = await client.callTool({ name: 'tokiforge_' + name, arguments: args });
      assert.ok(!response.isError, JSON.stringify(response.content));
      assert.deepEqual(JSON.parse(response.content[0].text), response.structuredContent);
      return response.structuredContent;
    };
    const first = await call('list_tokens', { group: 'button', limit: 1 });
    assert.deepEqual(first, { items: ['button.background'], total: 2, nextOffset: 1 });
    const second = await call('list_tokens', { group: 'button', limit: 1, offset: first.nextOffset });
    assert.deepEqual(second, { items: ['button.text'], total: 2, nextOffset: null });
    assert.equal((await call('list_tokens')).total, 5);
    const button = await call('explain_token', { token: first.items[0] });
    assert.deepEqual(button.chain, ['button.background', 'color.action.primary', 'palette.brand']);
    assert.equal(button.value, '#234c87');
    assert.equal((await call('explain_token', { token: second.items[0] })).value, '#ffffff');
    const report = await call('audit_css');
    assert.equal(report.total, 2);
    assert.match(report.items[0], /checkout.css:2 .*button.background, color.action.primary, palette.brand/);
    assert.match(report.items[1], /button.text, palette.ink/);
    assert.match((await call('find_usages', { token: 'palette.brand' })).items[0], /checkout.css:3 .*indirect --hf-button-background/);
    assert.match((await call('find_usages', { token: 'button.background' })).items[0], /direct --hf-button-background/);
    const missing = await client.callTool({ name: 'tokiforge_explain_token', arguments: { token: 'missing' } });
    assert.equal(missing.isError, true);
    assert.match(missing.content[0].text, /Unknown token/);
    assert.equal((await call('list_tokens', { group: 'missing' })).total, 0);
    assert.deepEqual(protocolErrors, []);
  } finally {
    await client.close();
  }
});
