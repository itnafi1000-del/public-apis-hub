import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  APIS_OUTPUT_PATH,
  MCP_OUTPUT_PATH,
  parseReadme,
} from './parse-apis.mjs';

const VALID_CORS = new Set(['Yes', 'No', 'Unknown']);

describe('parse-apis.mjs output data', () => {
  const apis = JSON.parse(fs.readFileSync(APIS_OUTPUT_PATH, 'utf8'));
  const mcpServers = JSON.parse(fs.readFileSync(MCP_OUTPUT_PATH, 'utf8'));

  it('parses all 51 API categories', () => {
    const categories = new Set(apis.map((api) => api.category));
    assert.equal(categories.size, 51, `Expected 51 categories, got ${categories.size}`);
  });

  it('produces valid, unique API entries', () => {
    assert.ok(Array.isArray(apis) && apis.length > 2000, 'Expected >2000 APIs');
    const seenIds = new Set();

    for (const api of apis) {
      assert.equal(typeof api.id, 'string');
      assert.ok(api.id.length > 0, 'API id must be non-empty');
      assert.ok(!seenIds.has(api.id), `Duplicate API id: ${api.id}`);
      seenIds.add(api.id);

      assert.equal(typeof api.name, 'string');
      assert.ok(api.name.length > 0, `Empty name for ${api.id}`);

      assert.equal(typeof api.url, 'string');
      assert.match(api.url, /^https?:\/\//i, `Invalid URL for ${api.id}: ${api.url}`);

      assert.equal(typeof api.description, 'string');
      assert.ok(api.description.length > 0, `Empty description for ${api.id}`);

      assert.equal(typeof api.auth, 'string');
      assert.ok(api.auth.length > 0, `Empty auth for ${api.id}`);
      assert.ok(!api.auth.includes('`'), `Backtick in auth for ${api.id}: ${api.auth}`);

      assert.equal(typeof api.https, 'boolean', `https must be boolean for ${api.id}`);

      assert.ok(
        VALID_CORS.has(api.cors),
        `Invalid cors value for ${api.id}: ${api.cors}`
      );

      assert.equal(typeof api.category, 'string');
      assert.ok(api.category.length > 0, `Empty category for ${api.id}`);
    }
  });

  it('produces non-empty, valid MCP server entries', () => {
    assert.ok(Array.isArray(mcpServers) && mcpServers.length > 0, 'Expected non-empty mcp-servers.json');
    const seenIds = new Set();

    for (const server of mcpServers) {
      assert.equal(typeof server.id, 'string');
      assert.ok(server.id.length > 0, 'MCP id must be non-empty');
      assert.ok(!seenIds.has(server.id), `Duplicate MCP id: ${server.id}`);
      seenIds.add(server.id);

      assert.equal(typeof server.name, 'string');
      assert.ok(server.name.length > 0, `Empty MCP name for ${server.id}`);

      assert.equal(typeof server.url, 'string');
      assert.match(server.url, /^https?:\/\//i, `Invalid MCP URL for ${server.id}: ${server.url}`);

      assert.equal(typeof server.description, 'string');
      assert.ok(server.description.length > 0, `Empty MCP description for ${server.id}`);

      assert.equal(typeof server.auth, 'string');
      assert.ok(server.auth.length > 0, `Empty MCP auth for ${server.id}`);
      assert.ok(!server.auth.includes('`'), `Backtick in MCP auth for ${server.id}`);

      assert.ok(
        Array.isArray(server.transport) && server.transport.length > 0,
        `transport must be non-empty array for ${server.id}`
      );
      for (const t of server.transport) {
        assert.equal(typeof t, 'string');
        assert.ok(t.length > 0 && !t.includes('`'));
      }

      assert.ok(Array.isArray(server.installLinks), `installLinks must be array for ${server.id}`);
      for (const link of server.installLinks) {
        assert.equal(typeof link.label, 'string');
        assert.ok(link.label.length > 0);
        assert.equal(typeof link.url, 'string');
        assert.match(link.url, /^https?:\/\//i);
      }
    }
  });
});

describe('parseReadme unit tests', () => {
  it('handles 6-column API tables, backticks, duplicate names, and MCP dash install links', () => {
    const sample = `
## MCP Servers
| Name | Description | Auth | Transport | Install |
|:---|:---|:---|:---|:---|
| [Git](https://example.com/git) | Git tools | No | \`stdio\`, \`HTTP\` | – |
| [Glama Server](https://example.com/glama) | Glama tools | \`apiKey\` | \`HTTP\` | [Glama](https://glama.ai/x) · [npm](https://npmjs.com/x) |

## Learn more about Public APIs

### Animals
| API | Description | Auth | HTTPS | CORS | Call this API |
|:---|:---|:---|:---|:---|:---|
| [Cat Facts](https://catfact.ninja/) | Random cat facts | \`No\` | \`Yes\` | \`Unknown\` | |
| [Cat Facts](https://alexwohlbruck.github.io/cat-facts/) | Daily cat facts | No | No | Yes | |
`;
    const { apis, mcpServers, categories } = parseReadme(sample);

    assert.deepEqual(categories, ['Animals']);
    assert.equal(apis.length, 2);
    assert.equal(apis[0].id, 'animals-cat-facts');
    assert.equal(apis[0].auth, 'No');
    assert.equal(apis[0].https, true);
    assert.equal(apis[0].cors, 'Unknown');
    assert.equal(apis[1].id, 'animals-cat-facts-2');
    assert.equal(apis[1].https, false);
    assert.equal(apis[1].cors, 'Yes');

    assert.equal(mcpServers.length, 2);
    assert.deepEqual(mcpServers[0].transport, ['stdio', 'HTTP']);
    assert.deepEqual(mcpServers[0].installLinks, []);
    assert.equal(mcpServers[1].auth, 'apiKey');
    assert.equal(mcpServers[1].installLinks.length, 2);
  });
});
