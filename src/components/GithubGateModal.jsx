import { useEffect } from 'react';
import { Code2, ExternalLink, Sparkles, X } from 'lucide-react';
import GitHubIcon from './GitHubIcon';

const GITHUB_PROFILE_URL = 'https://github.com/itnafi1000-del';

export default function GithubGateModal({ isOpen, targetApi, onClose, onUnlock }) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleFollowAndUnlock = () => {
    window.open(GITHUB_PROFILE_URL, '_blank', 'noopener,noreferrer');
    onUnlock();
  };

  return (
    <div
      className="modal-backdrop"
      onClick={onClose}
      role="presentation"
    >
      <div
        className="modal-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="gh-gate-title"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          className="btn btn-ghost btn-icon modal-close-btn"
          onClick={onClose}
          aria-label="Close modal"
        >
          <X size={16} />
        </button>

        <div className="modal-badge-row">
          <div className="modal-icon-wrap">
            <GitHubIcon size={20} />
          </div>
          <a
            href={GITHUB_PROFILE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="modal-handle-pill"
          >
            <span>@itnafi1000-del</span>
            <ExternalLink size={12} />
          </a>
        </div>

        <div>
          <h2 id="gh-gate-title" className="modal-title">
            Unlock All API Scripts
          </h2>
          <p className="modal-desc" style={{ marginTop: '6px' }}>
            Follow <strong>@itnafi1000-del</strong> on GitHub to support Public APIs Hub and
            instantly unlock copy-ready <code>fetch()</code> and <code>curl</code> snippets across
            every API in the directory.
          </p>
        </div>

        {targetApi && (
          <div className="modal-target-preview">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <Code2 size={14} style={{ color: 'var(--accent)' }} />
              <span>Ready to copy:</span>
            </span>
            <strong>{targetApi.name}</strong>
          </div>
        )}

        <div className="modal-actions">
          <button
            type="button"
            className="btn btn-primary modal-cta-primary"
            onClick={handleFollowAndUnlock}
          >
            <GitHubIcon size={16} />
            <span>Follow on GitHub &amp; Unlock Script</span>
            <ExternalLink size={14} />
          </button>

          <button
            type="button"
            className="btn btn-secondary modal-cta-secondary"
            onClick={onUnlock}
          >
            <Sparkles size={14} />
            <span>Continue &amp; Unlock</span>
          </button>
        </div>
      </div>
    </div>
  );
}
