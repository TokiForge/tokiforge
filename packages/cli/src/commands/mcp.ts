import fs from 'node:fs';
import path from 'node:path';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { TokenParser, indexTokenPaths } from '@tokiforge/core/node';
import { cssFindings } from './css-inspection.js';
import { describeToken, projectInput } from './explain.js';

const annotations = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };
const pagination = {
  offset: z.number().int().min(0).default(0),
  limit: z.number().int().min(1).max(100).default(30),
};
const token = z.string().min(1).describe('Dot-separated token path, for example button.background');

function result(data: Record<string, unknown>) {
  return { structuredContent: data, content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }] };
}

function page<T>(items: T[], offset: number, limit: number) {
  const end = offset + limit;
  return result({ items: items.slice(offset, end), total: items.length, nextOffset: end < items.length ? end : null });
}

export async function serveMcp(project: string, version: string) {
  const root = fs.realpathSync(project);
  process.chdir(root);
  function input() {
    const file = fs.realpathSync(projectInput());
    const relative = path.relative(root, file);
    if (relative.startsWith('..' + path.sep) || relative === '..' || path.isAbsolute(relative)) {
      throw new Error('Configure a token input inside the selected project directory.');
    }
    return file;
  }
  const server = new McpServer({ name: 'tokiforge', version });
  server.registerTool('tokiforge_list_tokens', {
    description: 'Discover token paths in the current project. Filter by group and paginate with nextOffset.',
    inputSchema: { group: z.string().optional(), ...pagination }, annotations,
  }, ({ group, offset, limit }) => {
    const names = [...indexTokenPaths(TokenParser.parse(input(), { expandReferences: false })).keys()].sort();
    return page(group ? names.filter(name => name === group || name.startsWith(group + '.')) : names, offset, limit);
  });
  server.registerTool('tokiforge_explain_token', {
    description: 'Return the source file, alias chain and resolved value of a token.',
    inputSchema: { token }, annotations,
  }, args => result(describeToken(args.token, input())));

  server.registerTool('tokiforge_audit_css', {
    description: 'Find hard-coded values and matching design tokens in project CSS. Returns paginated file and line findings.',
    inputSchema: pagination, annotations,
  }, ({ offset, limit }) => page(cssFindings([root], { input: input() }), offset, limit));
  server.registerTool('tokiforge_find_usages', {
    description: 'Find direct and possible indirect CSS variable references to a token in project stylesheets.',
    inputSchema: { token, ...pagination }, annotations,
  }, ({ token: name, offset, limit }) => page(cssFindings([root], { input: input() }, name), offset, limit));

  await server.connect(new StdioServerTransport());
}
