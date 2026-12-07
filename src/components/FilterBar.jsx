import { useEffect, useRef } from 'react';
import { Lock, Search, ShieldCheck, X } from 'lucide-react';

const AUTH_LABELS = {
  All: 'All',
  No: 'No Auth',
  apiKey: 'apiKey',
  OAuth: 'OAuth',
};

export default function FilterBar({
  searchQuery,
  onSearchChange,
  authFilter,
  onAuthChange,
  authOptions,
  corsOnly,
  onCorsToggle,
  httpsOnly,
  onHttpsToggle,
  isMcpView,
  resultCount,
}) {
  const inputRef = useRef(null);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey) {
        return;
      }
      const tag = document.activeElement?.tagName?.toLowerCase();
      const isEditable =
        tag === 'input' ||
        tag === 'textarea' ||
        tag === 'select' ||
        document.activeElement?.isContentEditable;
      if (!isEditable) {
        event.preventDefault();
        inputRef.current?.focus();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const pills = ['All', ...authOptions];

  return (
    <section className="filter-bar" aria-label="Filters">
      <div className="filter-row">
        <div className="search-input-wrap">
          <Search size={15} className="search-icon" />
          <input
            ref={inputRef}
            type="search"
            className="search-input"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={
              isMcpView
                ? 'Search MCP servers by name, description, or transport...'
                : 'Search APIs by name, description, or category...'
            }
            aria-label="Search"
          />
          {searchQuery ? (
            <button
              type="button"
              className="btn btn-ghost btn-icon"
              style={{ position: 'absolute', right: 6, padding: 4 }}
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
            >
              <X size={14} />
            </button>
          ) : (
            <span className="kbd-hint" aria-hidden="true">
              /
            </span>
          )}
        </div>

        {!isMcpView && (
          <div className="filter-pills">
            <button
              type="button"
              className={`toggle-chip${corsOnly ? ' active' : ''}`}
              onClick={onCorsToggle}
              aria-pressed={corsOnly}
            >
              <ShieldCheck size={14} />
              <span>CORS: Yes Only</span>
            </button>

            <button
              type="button"
              className={`toggle-chip${httpsOnly ? ' active' : ''}`}
              onClick={onHttpsToggle}
              aria-pressed={httpsOnly}
            >
              <Lock size={14} />
              <span>HTTPS Only</span>
            </button>
          </div>
        )}
      </div>

      <div className="filter-row filter-row-bottom">
        <div className="filter-pills" role="group" aria-label="Auth filter">
          {pills.map((auth) => (
            <button
              key={auth}
              type="button"
              className={`pill${authFilter === auth ? ' active' : ''}`}
              onClick={() => onAuthChange(auth)}
              aria-pressed={authFilter === auth}
            >
              {AUTH_LABELS[auth] || auth}
            </button>
          ))}
        </div>

        <span className="result-count">
          {resultCount.toLocaleString()} {resultCount === 1 ? 'result' : 'results'}
        </span>
      </div>
    </section>
  );
}
