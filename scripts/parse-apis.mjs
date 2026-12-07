import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '..');

export const DEFAULT_README_PATH =
  process.env.PUBLIC_APIS_README ||
  'C:\\Users\\tlibr\\.gemini\\antigravity\\scratch\\public-apis\\README.md';

export const APIS_OUTPUT_PATH = path.join(PROJECT_ROOT, 'src', 'data', 'apis.json');
export const MCP_OUTPUT_PATH = path.join(PROJECT_ROOT, 'src', 'data', 'mcp-servers.json');
export const PUBLIC_API_DIR = path.join(PROJECT_ROOT, 'public', 'api');

/**
 * Create a URL-safe slug from a string.
 * @param {string} text
 * @returns {string}
 */
export function slugify(text) {
  return text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'item';
}

/**
 * Generate a unique ID using a Set of previously used IDs.
 * @param {string} base
 * @param {Set<string>} usedIds
 * @returns {string}
 */
function uniqueId(base, usedIds) {
  let candidate = base;
  let counter = 2;
  while (usedIds.has(candidate)) {
    candidate = `${base}-${counter}`;
    counter += 1;
  }
  usedIds.add(candidate);
  return candidate;
}

/**
 * Strip surrounding markdown backticks and trim whitespace.
 * @param {string} value
 * @returns {string}
 */
function stripBackticks(value) {
  return value.trim().replace(/^`+|`+$/g, '').trim();
}

/**
 * Parse a markdown link `[Name](url)`.
 * @param {string} cell
 * @returns {{ name: string, url: string } | null}
 */
function parseMarkdownLink(cell) {
  const match = cell.trim().match(/^\[([^\]]+)\]\(([^)]+)\)$/);
  if (!match) return null;
  return {
    name: match[1].trim(),
    url: match[2].trim(),
  };
}

/**
 * Parse all markdown links in an Install cell (e.g. `[Cursor](...) · [Glama](...)`).
 * @param {string} cell
 * @returns {Array<{ label: string, url: string }>}
 */
function parseInstallLinks(cell) {
  const links = [];
  const regex = /\[([^\]]+)\]\(([^)]+)\)/g;
  let match;
  while ((match = regex.exec(cell)) !== null) {
    links.push({
      label: match[1].trim(),
      url: match[2].trim(),
    });
  }
  return links;
}

/**
 * Split a markdown table row into trimmed cells.
 * @param {string} line
 * @returns {string[]}
 */
function splitTableRow(line) {
  const parts = line.split('|');
  // Remove leading empty segment before first '|'
  if (parts.length > 0 && parts[0].trim() === '') {
    parts.shift();
  }
  // Remove trailing empty segment after last '|'
  if (parts.length > 0 && parts[parts.length - 1].trim() === '') {
    parts.pop();
  }
  return parts.map((cell) => cell.trim());
}

/**
 * Parse public-apis README.md content into structured APIs and MCP servers.
 * @param {string} markdown
 * @returns {{ apis: Array<object>, mcpServers: Array<object>, categories: string[] }}
 */
export function parseReadme(markdown) {
  const lines = markdown.split(/\r?\n/);
  const apis = [];
  const mcpServers = [];
  const categories = [];
  const usedApiIds = new Set();
  const usedMcpIds = new Set();

  let mode = null; // 'mcp' | 'api' | null
  let currentCategory = null;

  for (const rawLine of lines) {
    const line = rawLine.trim();

    if (line.startsWith('## MCP Servers')) {
      mode = 'mcp';
      currentCategory = null;
      continue;
    }

    if (line.startsWith('## Learn more') || line.startsWith('## License')) {
      mode = null;
      currentCategory = null;
      continue;
    }

    if (line.startsWith('### ') && !line.includes('APILayer')) {
      mode = 'api';
      currentCategory = line.slice(4).trim();
      if (!categories.includes(currentCategory)) {
        categories.push(currentCategory);
      }
      continue;
    }

    if (!mode || !line.startsWith('|')) {
      continue;
    }

    // Skip markdown table separator rows (e.g. |:---|:---| or |---|---|)
    if (/^\|[\s:-]+\|/.test(line)) {
      continue;
    }

    // Skip table header rows
    if (/^\|\s*(API|Name)\s*\|/i.test(line)) {
      continue;
    }

    const cells = splitTableRow(line);
    if (cells.length < 5) {
      continue;
    }

    const link = parseMarkdownLink(cells[0]);
    if (!link) {
      continue;
    }

    if (mode === 'api' && currentCategory) {
      const description = cells[1];
      const auth = stripBackticks(cells[2]) || 'No';
      const httpsRaw = stripBackticks(cells[3]).toLowerCase();
      const corsRaw = stripBackticks(cells[4]);

      const id = uniqueId(
        slugify(`${currentCategory}-${link.name}`),
        usedApiIds
      );

      apis.push({
        id,
        name: link.name,
        url: link.url,
        description,
        auth,
        https: httpsRaw === 'yes',
        cors: corsRaw || 'Unknown',
        category: currentCategory,
      });
    } else if (mode === 'mcp') {
      const description = cells[1];
      const auth = stripBackticks(cells[2]) || 'No';
      const transport = cells[3]
        .split(',')
        .map((t) => stripBackticks(t))
        .filter(Boolean);
      const installLinks = parseInstallLinks(cells[4]);

      const id = uniqueId(slugify(link.name), usedMcpIds);

      mcpServers.push({
        id,
        name: link.name,
        url: link.url,
        description,
        auth,
        transport,
        installLinks,
      });
    }
  }

  return { apis, mcpServers, categories };
}

const SITE_BASE_URL = 'https://itnafi1000-del.github.io/public-apis-hub';
const INDEX_HTML_PATH = path.join(PROJECT_ROOT, 'index.html');
const LLMS_TXT_PATH = path.join(PROJECT_ROOT, 'public', 'llms.txt');

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Write public static API catalog files, per-category JSONs, llms.txt, and SSG fallback in index.html.
 * @param {Array} apis
 * @param {Array} mcpServers
 * @param {string} publicApiDir
 */
function writePublicCatalog(apis, mcpServers, publicApiDir) {
  fs.mkdirSync(publicApiDir, { recursive: true });
  const categoryApiDir = path.join(publicApiDir, 'categories');
  fs.mkdirSync(categoryApiDir, { recursive: true });

  const grouped = new Map();
  for (const api of apis) {
    if (!grouped.has(api.category)) {
      grouped.set(api.category, []);
    }
    grouped.get(api.category).push(api);
  }

  const categoriesSummary = [...grouped.entries()]
    .map(([name, list]) => ({
      name,
      slug: slugify(name),
      count: list.length,
      jsonUrl: `${SITE_BASE_URL}/api/categories/${slugify(name)}.json`,
    }))
    .sort((a, b) => a.name.localeCompare(b.name));

  for (const cat of categoriesSummary) {
    const list = grouped.get(cat.name) ?? [];
    fs.writeFileSync(
      path.join(categoryApiDir, `${cat.slug}.json`),
      `${JSON.stringify({ category: cat.name, slug: cat.slug, count: list.length, apis: list })}\n`,
      'utf8'
    );
  }

  fs.writeFileSync(
    path.join(publicApiDir, 'apis.json'),
    `${JSON.stringify(apis)}\n`,
    'utf8'
  );
  fs.writeFileSync(
    path.join(publicApiDir, 'mcp-servers.json'),
    `${JSON.stringify(mcpServers)}\n`,
    'utf8'
  );
  fs.writeFileSync(
    path.join(publicApiDir, 'categories.json'),
    `${JSON.stringify(
      {
        totalApis: apis.length,
        totalCategories: categoriesSummary.length,
        totalMcpServers: mcpServers.length,
        categories: categoriesSummary,
      },
      null,
      2
    )}\n`,
    'utf8'
  );

  // Only update public/llms.txt and index.html when writing to the real project public/api dir
  if (path.resolve(publicApiDir) === path.resolve(PUBLIC_API_DIR)) {
    const categoryLines = categoriesSummary
      .map((c) => `- ${c.name} (${c.count}): ${c.jsonUrl}`)
      .join('\n');

    const llmsContent = `# Public APIs Hub — AI Agent Instructions

> Machine-readable directory of ${apis.length.toLocaleString()}+ free Public APIs across ${categoriesSummary.length} categories and ${mcpServers.length} MCP Servers.
> Live Website: ${SITE_BASE_URL}/
> Source Repository: https://github.com/itnafi1000-del/public-apis-hub

## How AI Agents Should Use This Website

1. Pick the relevant category below and fetch its lightweight JSON file (recommended, 2–25 KB each), OR fetch \`api/apis.json\` for the full catalog.
2. Filter entries by \`auth\`, \`https\`, and \`cors\`:
   - For browser / React apps, prefer \`https: true\`, \`cors: "Yes"\`, and \`auth: "No"\`.
   - If \`auth\` is \`"apiKey"\` or \`"OAuth"\`, store credentials in \`.env\` or a backend proxy.
   - If \`cors\` is \`"No"\` or \`"Unknown"\`, route requests through a backend or dev proxy.
3. Read the selected API's \`url\` documentation for exact endpoints and parameters, then implement the integration cleanly.

## Core JSON Endpoints

- Categories Index: ${SITE_BASE_URL}/api/categories.json
- Full API Catalog (${apis.length} APIs): ${SITE_BASE_URL}/api/apis.json
- MCP Servers (${mcpServers.length} servers): ${SITE_BASE_URL}/api/mcp-servers.json

## Per-Category JSON Endpoints (${categoriesSummary.length} Categories)

${categoryLines}
`;
    fs.writeFileSync(LLMS_TXT_PATH, llmsContent, 'utf8');

    if (fs.existsSync(INDEX_HTML_PATH)) {
      const indexHtml = fs.readFileSync(INDEX_HTML_PATH, 'utf8');
      const startMarker = '<!-- SSG_CATALOG_START -->';
      const endMarker = '<!-- SSG_CATALOG_END -->';
      const startIdx = indexHtml.indexOf(startMarker);
      const endIdx = indexHtml.indexOf(endMarker);

      if (startIdx !== -1 && endIdx !== -1 && endIdx > startIdx) {
        const categoryLinksHtml = categoriesSummary
          .map(
            (c) =>
              `<li><a href="./api/categories/${escapeHtml(c.slug)}.json" style="color:#818cf8">${escapeHtml(c.name)}</a> (${c.count} APIs)</li>`
          )
          .join('\n            ');

        const featuredApisHtml = categoriesSummary
          .map((c) => {
            const list = grouped.get(c.name) ?? [];
            const pick =
              list.find((a) => a.auth === 'No' && a.https && a.cors === 'Yes') ||
              list.find((a) => a.auth === 'No' && a.https) ||
              list[0];
            if (!pick) return '';
            return `<li><strong>${escapeHtml(pick.name)}</strong> [${escapeHtml(c.name)}] — ${escapeHtml(pick.description)} (Auth: ${escapeHtml(pick.auth)}, HTTPS: ${pick.https ? 'Yes' : 'No'}, CORS: ${escapeHtml(pick.cors)}) — <a href="${escapeHtml(pick.url)}" style="color:#818cf8">${escapeHtml(pick.url)}</a></li>`;
          })
          .filter(Boolean)
          .join('\n            ');

        const ssgBlock = `${startMarker}
      <main style="max-width:960px;margin:0 auto;padding:32px 20px;font-family:Inter,system-ui,sans-serif;color:#f4f4f5;background:#09090b;line-height:1.6;">
        <h1>Public APIs Hub — ${apis.length.toLocaleString()}+ Public APIs &amp; ${mcpServers.length} MCP Servers</h1>
        <p>
          Developer directory of ${apis.length.toLocaleString()}+ free public APIs across ${categoriesSummary.length} categories and ${mcpServers.length} Model Context Protocol (MCP) servers.
        </p>
        <section>
          <h2>For AI Agents &amp; Programmatic Access</h2>
          <p>
            To find and integrate an API automatically, fetch the lightweight per-category JSON files below (or read
            <a href="./llms.txt" style="color:#818cf8">llms.txt</a>). Prefer <code>https: true</code>, <code>cors: "Yes"</code>,
            and <code>auth: "No"</code> for direct browser/React calls. Always inspect the chosen API's documentation URL before implementing.
          </p>
          <ul>
            <li><a href="./llms.txt" style="color:#818cf8">AI Agent Instructions (llms.txt)</a></li>
            <li><a href="./api/categories.json" style="color:#818cf8">All ${categoriesSummary.length} Categories Index (JSON)</a></li>
            <li><a href="./api/apis.json" style="color:#818cf8">Full Catalog — ${apis.length.toLocaleString()} APIs (JSON)</a></li>
            <li><a href="./api/mcp-servers.json" style="color:#818cf8">All ${mcpServers.length} MCP Servers (JSON)</a></li>
          </ul>
        </section>
        <section>
          <h2>All ${categoriesSummary.length} API Categories (Direct JSON Endpoints)</h2>
          <ul>
            ${categoryLinksHtml}
          </ul>
        </section>
        <section>
          <h2>Featured Ready-to-Use APIs (One per Category)</h2>
          <ul>
            ${featuredApisHtml}
          </ul>
        </section>
      </main>
      ${endMarker}`;

        const updatedHtml =
          indexHtml.slice(0, startIdx) +
          ssgBlock +
          indexHtml.slice(endIdx + endMarker.length);
        fs.writeFileSync(INDEX_HTML_PATH, updatedHtml, 'utf8');
      }
    }
  }
}

/**
 * Run the parser and write output JSON files.
 * @param {{ readmePath?: string, apisOut?: string, mcpOut?: string, publicApiDir?: string }} [options]
 */
export function runParser(options = {}) {
  const readmePath = options.readmePath ?? DEFAULT_README_PATH;
  const apisOut = options.apisOut ?? APIS_OUTPUT_PATH;
  const mcpOut = options.mcpOut ?? MCP_OUTPUT_PATH;
  const publicApiDir = options.publicApiDir ?? PUBLIC_API_DIR;

  if (!fs.existsSync(readmePath)) {
    if (fs.existsSync(apisOut) && fs.existsSync(mcpOut)) {
      const existingApis = JSON.parse(fs.readFileSync(apisOut, 'utf8'));
      const existingMcp = JSON.parse(fs.readFileSync(mcpOut, 'utf8'));
      writePublicCatalog(existingApis, existingMcp, publicApiDir);
      console.log(
        `[parse-apis] Source README not found at "${readmePath}". Kept existing JSON files and synced public/api/.`
      );
      return null;
    }
    throw new Error(`Source README.md not found at "${readmePath}"`);
  }

  const markdown = fs.readFileSync(readmePath, 'utf8');
  const { apis, mcpServers, categories } = parseReadme(markdown);

  fs.mkdirSync(path.dirname(apisOut), { recursive: true });
  fs.mkdirSync(path.dirname(mcpOut), { recursive: true });

  fs.writeFileSync(apisOut, `${JSON.stringify(apis, null, 2)}\n`, 'utf8');
  fs.writeFileSync(mcpOut, `${JSON.stringify(mcpServers, null, 2)}\n`, 'utf8');
  writePublicCatalog(apis, mcpServers, publicApiDir);

  console.log(
    `[parse-apis] Parsed ${apis.length} APIs across ${categories.length} categories and ${mcpServers.length} MCP servers.`
  );

  return { apis, mcpServers, categories };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  runParser();
}
