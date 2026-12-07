import { useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  Bot,
  CheckCircle2,
  Cpu,
  Download,
  FileJson,
  FileText,
  FolderGit2,
  KeyRound,
  Menu,
  Moon,
  Sun,
} from 'lucide-react';
import GitHubIcon from './components/GitHubIcon';
import apisData from './data/apis.json';
import mcpServersData from './data/mcp-servers.json';
import Sidebar from './components/Sidebar';
import FilterBar from './components/FilterBar';
import ApiCard from './components/ApiCard';
import McpCard from './components/McpCard';
import GithubGateModal from './components/GithubGateModal';

const PAGE_SIZE = 60;
const BOOKMARKS_KEY = 'public-apis-bookmarks';
const THEME_KEY = 'public-apis-theme';
const GH_UNLOCKED_KEY = 'public_apis_hub_gh_unlocked';
const GITHUB_PROFILE_URL = 'https://github.com/itnafi1000-del';

function loadInitialBookmarks() {
  try {
    const raw = localStorage.getItem(BOOKMARKS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadInitialTheme() {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    return saved === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

function loadInitialScriptUnlocked() {
  try {
    return localStorage.getItem(GH_UNLOCKED_KEY) === 'true';
  } catch {
    return false;
  }
}

function downloadFile(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export default function App() {
  const [activeView, setActiveView] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [authFilter, setAuthFilter] = useState('All');
  const [corsOnly, setCorsOnly] = useState(false);
  const [httpsOnly, setHttpsOnly] = useState(false);
  const [theme, setTheme] = useState(loadInitialTheme);
  const [bookmarks, setBookmarks] = useState(loadInitialBookmarks);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const [isScriptUnlocked, setIsScriptUnlocked] = useState(loadInitialScriptUnlocked);
  const [gateTarget, setGateTarget] = useState(null);
  const [unlockTrigger, setUnlockTrigger] = useState(null);
  const [toastMessage, setToastMessage] = useState('');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(bookmarks));
    } catch {
      // Ignore storage errors
    }
  }, [bookmarks]);

  const bookmarkSet = useMemo(() => new Set(bookmarks), [bookmarks]);

  const categories = useMemo(() => {
    const counts = new Map();
    for (const api of apisData) {
      counts.set(api.category, (counts.get(api.category) || 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, []);

  const keylessCount = useMemo(
    () => apisData.filter((api) => api.auth === 'No').length,
    []
  );

  const authOptions = useMemo(() => {
    const source = activeView === 'mcp' ? mcpServersData : apisData;
    const preferred = ['No', 'apiKey', 'OAuth'];
    const found = new Set(source.map((item) => item.auth).filter(Boolean));
    const ordered = preferred.filter((item) => found.has(item));
    const extras = Array.from(found)
      .filter((item) => !preferred.includes(item))
      .sort();
    return [...ordered, ...extras];
  }, [activeView]);

  const handleSelectView = (view) => {
    setActiveView(view);
    setVisibleCount(PAGE_SIZE);
    if (view === 'mcp' && authFilter !== 'All') {
      const mcpAuths = new Set(mcpServersData.map((s) => s.auth));
      if (!mcpAuths.has(authFilter)) {
        setAuthFilter('All');
      }
    }
  };

  const handleSearchChange = (value) => {
    setSearchQuery(value);
    setVisibleCount(PAGE_SIZE);
  };

  const handleAuthChange = (value) => {
    setAuthFilter(value);
    setVisibleCount(PAGE_SIZE);
  };

  const handleToggleBookmark = (id) => {
    setBookmarks((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleRequestUnlock = (api, mode = 'fetch') => {
    setGateTarget({ api, mode });
  };

  const handleUnlockSuccess = () => {
    try {
      localStorage.setItem(GH_UNLOCKED_KEY, 'true');
    } catch {
      // Ignore storage errors
    }
    setIsScriptUnlocked(true);

    if (gateTarget?.api) {
      setUnlockTrigger({
        apiId: gateTarget.api.id,
        mode: gateTarget.mode || 'fetch',
        nonce: Date.now(),
      });
      setToastMessage(`Scripts unlocked! Copied ${gateTarget.api.name} snippet.`);
      setTimeout(() => setToastMessage(''), 3200);
    }

    setGateTarget(null);
  };

  const bookmarkedApis = useMemo(
    () => apisData.filter((api) => bookmarkSet.has(api.id)),
    [bookmarkSet]
  );

  const filteredItems = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    if (activeView === 'mcp') {
      return mcpServersData.filter((server) => {
        if (authFilter !== 'All' && server.auth !== authFilter) return false;
        if (!query) return true;
        return (
          server.name.toLowerCase().includes(query) ||
          server.description.toLowerCase().includes(query) ||
          (server.transport || []).some((t) => t.toLowerCase().includes(query))
        );
      });
    }

    return apisData.filter((api) => {
      if (activeView === 'bookmarks' && !bookmarkSet.has(api.id)) return false;
      if (
        activeView !== 'all' &&
        activeView !== 'bookmarks' &&
        api.category !== activeView
      ) {
        return false;
      }
      if (authFilter !== 'All' && api.auth !== authFilter) return false;
      if (corsOnly && api.cors !== 'Yes') return false;
      if (httpsOnly && !api.https) return false;
      if (!query) return true;
      return (
        api.name.toLowerCase().includes(query) ||
        api.description.toLowerCase().includes(query) ||
        api.category.toLowerCase().includes(query)
      );
    });
  }, [activeView, searchQuery, authFilter, corsOnly, httpsOnly, bookmarkSet]);

  const visibleItems = useMemo(
    () => filteredItems.slice(0, visibleCount),
    [filteredItems, visibleCount]
  );

  const handleExportJson = () => {
    if (bookmarkedApis.length === 0) return;
    downloadFile(
      'public-apis-bookmarks.json',
      JSON.stringify(bookmarkedApis, null, 2),
      'application/json'
    );
  };

  const handleExportMarkdown = () => {
    if (bookmarkedApis.length === 0) return;
    const lines = [
      '# Saved Public APIs',
      '',
      `Exported ${bookmarkedApis.length} bookmarked API${bookmarkedApis.length === 1 ? '' : 's'}.`,
      '',
      '| Name | Category | Auth | HTTPS | CORS | Description | Docs |',
      '| --- | --- | --- | --- | --- | --- | --- |',
      ...bookmarkedApis.map(
        (api) =>
          `| ${api.name} | ${api.category} | ${api.auth} | ${api.https ? 'Yes' : 'No'} | ${api.cors} | ${api.description.replace(/\|/g, '\\|')} | [Docs](${api.url}) |`
      ),
      '',
    ];
    downloadFile(
      'public-apis-bookmarks.md',
      lines.join('\n'),
      'text/markdown;charset=utf-8'
    );
  };

  const viewTitle =
    activeView === 'all'
      ? 'All Public APIs'
      : activeView === 'bookmarks'
      ? 'Saved / Bookmarks'
      : activeView === 'mcp'
      ? 'MCP Servers'
      : activeView;

  const viewSubtitle =
    activeView === 'mcp'
      ? 'Model Context Protocol servers ready for AI agents and IDEs'
      : activeView === 'bookmarks'
      ? 'Your saved APIs stored locally in this browser'
      : 'Curated directory of free and public APIs for developers';

  const resetFilters = () => {
    setSearchQuery('');
    setAuthFilter('All');
    setCorsOnly(false);
    setHttpsOnly(false);
    setVisibleCount(PAGE_SIZE);
  };

  return (
    <div className="app-shell">
      <Sidebar
        categories={categories}
        totalApisCount={apisData.length}
        bookmarksCount={bookmarkedApis.length}
        mcpCount={mcpServersData.length}
        activeView={activeView}
        onSelectView={handleSelectView}
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
      />

      <main className="main-content">
        <header className="top-bar">
          <div className="top-bar-left">
            <button
              type="button"
              className="btn btn-secondary btn-icon mobile-menu-btn"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation"
            >
              <Menu size={18} />
            </button>
            <div className="top-bar-title-group">
              <h1 className="top-bar-title">{viewTitle}</h1>
              <p className="top-bar-subtitle">{viewSubtitle}</p>
            </div>
          </div>

          <div className="top-bar-actions">
            <div className="header-stats-pills" aria-label="Live directory stats">
              <span className="header-stat-pill">
                <strong>{apisData.length.toLocaleString()}</strong> APIs
              </span>
              <span className="header-stat-pill">
                <strong>{keylessCount.toLocaleString()}</strong> Keyless
              </span>
              <span className="header-stat-pill">
                <strong>{mcpServersData.length}</strong> MCP
              </span>
            </div>

            <a
              href="./llms.txt"
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-secondary"
              title="Machine-readable instructions & JSON endpoints for AI agents (llms.txt)"
            >
              <Bot size={14} />
              <span>AI Agents (llms.txt)</span>
            </a>

            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleExportJson}
              disabled={bookmarkedApis.length === 0}
              title={
                bookmarkedApis.length === 0
                  ? 'Bookmark APIs first to export'
                  : 'Export bookmarks as JSON'
              }
            >
              <FileJson size={14} />
              <span>Export JSON</span>
            </button>

            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleExportMarkdown}
              disabled={bookmarkedApis.length === 0}
              title={
                bookmarkedApis.length === 0
                  ? 'Bookmark APIs first to export'
                  : 'Export bookmarks as Markdown'
              }
            >
              <FileText size={14} />
              <span>Export MD</span>
            </button>

            <button
              type="button"
              className="btn btn-secondary"
              onClick={() =>
                setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))
              }
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            >
              {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
              <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
            </button>

            <a
              href={GITHUB_PROFILE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="github-badge"
              aria-label="Follow @itnafi1000-del on GitHub"
            >
              <GitHubIcon size={14} />
              <span>@itnafi1000-del</span>
            </a>
          </div>
        </header>

        <div className="main-inner">
          <section className="stats-bar" aria-label="Directory summary">
            <div className="stat-card">
              <span className="stat-label">
                <FolderGit2 size={14} style={{ color: 'var(--accent)' }} />
                Total APIs
              </span>
              <span className="stat-value">{apisData.length.toLocaleString()}</span>
            </div>

            <div className="stat-card">
              <span className="stat-label">
                <KeyRound size={14} style={{ color: 'var(--success)' }} />
                Keyless APIs
              </span>
              <span className="stat-value">{keylessCount.toLocaleString()}</span>
            </div>

            <div className="stat-card">
              <span className="stat-label">
                <Bookmark size={14} style={{ color: 'var(--warning)' }} />
                Categories
              </span>
              <span className="stat-value">{categories.length}</span>
            </div>

            <div className="stat-card">
              <span className="stat-label">
                <Cpu size={14} style={{ color: 'var(--info)' }} />
                MCP Servers
              </span>
              <span className="stat-value">{mcpServersData.length}</span>
            </div>
          </section>

          <FilterBar
            searchQuery={searchQuery}
            onSearchChange={handleSearchChange}
            authFilter={authFilter}
            onAuthChange={handleAuthChange}
            authOptions={authOptions}
            corsOnly={corsOnly}
            onCorsToggle={() => {
              setCorsOnly((prev) => !prev);
              setVisibleCount(PAGE_SIZE);
            }}
            httpsOnly={httpsOnly}
            onHttpsToggle={() => {
              setHttpsOnly((prev) => !prev);
              setVisibleCount(PAGE_SIZE);
            }}
            isMcpView={activeView === 'mcp'}
            resultCount={filteredItems.length}
          />

          {filteredItems.length === 0 ? (
            <div className="empty-state">
              {activeView === 'bookmarks' && bookmarkedApis.length === 0 ? (
                <>
                  <Bookmark size={30} style={{ color: 'var(--text-muted)' }} />
                  <h3>No saved bookmarks yet</h3>
                  <p>
                    Click the bookmark icon on any API card to save it here, then
                    export your collection as JSON or Markdown.
                  </p>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => handleSelectView('all')}
                  >
                    Browse All APIs
                  </button>
                </>
              ) : (
                <>
                  <Download size={30} style={{ color: 'var(--text-muted)' }} />
                  <h3>No matching results</h3>
                  <p>
                    Try adjusting your search query, auth filter, or CORS/HTTPS
                    toggles.
                  </p>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={resetFilters}
                  >
                    Reset Filters
                  </button>
                </>
              )}
            </div>
          ) : (
            <>
              <section className="cards-grid" aria-label="Results">
                {activeView === 'mcp'
                  ? visibleItems.map((server) => (
                      <McpCard key={server.id} server={server} />
                    ))
                  : visibleItems.map((api) => (
                      <ApiCard
                        key={api.id}
                        api={api}
                        isBookmarked={bookmarkSet.has(api.id)}
                        onToggleBookmark={handleToggleBookmark}
                        isScriptUnlocked={isScriptUnlocked}
                        onRequestUnlock={handleRequestUnlock}
                        unlockTrigger={unlockTrigger}
                      />
                    ))}
              </section>

              {filteredItems.length > visibleCount && (
                <div style={{ display: 'flex', justifyContent: 'center', paddingTop: '8px' }}>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                  >
                    Load more ({filteredItems.length - visibleCount} remaining)
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </main>

      <GithubGateModal
        isOpen={Boolean(gateTarget)}
        targetApi={gateTarget?.api}
        onClose={() => setGateTarget(null)}
        onUnlock={handleUnlockSuccess}
      />

      {toastMessage && (
        <div className="toast" role="status" aria-live="polite">
          <CheckCircle2 size={16} style={{ color: 'var(--success)' }} />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
