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

/**
 * Write public static API catalog files for AI agents and external consumers.
 * @param {Array} apis
 * @param {Array} mcpServers
 * @param {string} publicApiDir
 */
function writePublicCatalog(apis, mcpServers, publicApiDir) {
  fs.mkdirSync(publicApiDir, { recursive: true });
  const categoryCounts = new Map();
  for (const api of apis) {
    categoryCounts.set(api.category, (categoryCounts.get(api.category) ?? 0) + 1);
  }
  const categoriesSummary = [...categoryCounts.entries()]
    .map(([name, count]) => ({ name, slug: slugify(name), count }))
    .sort((a, b) => a.name.localeCompare(b.name));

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
