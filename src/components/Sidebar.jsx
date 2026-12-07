import { Bookmark, Cpu, Globe, Layers, X } from 'lucide-react';
import GitHubIcon from './GitHubIcon';

export default function Sidebar({
  categories,
  totalApisCount,
  bookmarksCount,
  mcpCount,
  activeView,
  onSelectView,
  isOpen,
  onClose,
}) {
  const handleSelect = (view) => {
    onSelectView(view);
    onClose?.();
  };

  return (
    <>
      <div
        className={`sidebar-backdrop${isOpen ? ' open' : ''}`}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className={`sidebar${isOpen ? ' open' : ''}`} aria-label="Navigation">
        <div className="sidebar-header">
          <div className="sidebar-brand">
            <span className="brand-mark" aria-hidden="true">
              <Globe size={15} />
            </span>
            <span>Public APIs Hub</span>
          </div>
          {isOpen && (
            <button
              type="button"
              className="btn btn-ghost btn-icon mobile-menu-btn"
              onClick={onClose}
              aria-label="Close navigation"
            >
              <X size={18} />
            </button>
          )}
        </div>

        <nav className="sidebar-nav">
          <div className="sidebar-section-label">Explore</div>

          <button
            type="button"
            className={`sidebar-item${activeView === 'all' ? ' active' : ''}`}
            onClick={() => handleSelect('all')}
          >
            <span className="sidebar-item-label">
              <Layers size={15} />
              <span>All APIs</span>
            </span>
            <span className="badge-count">{totalApisCount}</span>
          </button>

          <button
            type="button"
            className={`sidebar-item${activeView === 'bookmarks' ? ' active' : ''}`}
            onClick={() => handleSelect('bookmarks')}
          >
            <span className="sidebar-item-label">
              <Bookmark size={15} />
              <span>Saved / Bookmarks</span>
            </span>
            <span className="badge-count">{bookmarksCount}</span>
          </button>

          <button
            type="button"
            className={`sidebar-item${activeView === 'mcp' ? ' active' : ''}`}
            onClick={() => handleSelect('mcp')}
          >
            <span className="sidebar-item-label">
              <Cpu size={15} />
              <span>MCP Servers</span>
            </span>
            <span className="badge-count">{mcpCount}</span>
          </button>

          <div className="sidebar-section-label">
            Categories ({categories.length})
          </div>

          {categories.map(({ name, count }) => (
            <button
              key={name}
              type="button"
              className={`sidebar-item${activeView === name ? ' active' : ''}`}
              onClick={() => handleSelect(name)}
            >
              <span className="sidebar-item-label">
                <span>{name}</span>
              </span>
              <span className="badge-count">{count}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <span>Built by</span>
          <a
            href="https://github.com/itnafi1000-del"
            target="_blank"
            rel="noopener noreferrer"
          >
            <GitHubIcon size={13} />
            <span>@itnafi1000-del</span>
          </a>
        </div>
      </aside>
    </>
  );
}
