import { useEffect, useState } from 'react';
import { Bookmark, Check, Code2, Copy, ExternalLink, Lock } from 'lucide-react';

function getAuthBadge(auth) {
  if (auth === 'No') {
    return { className: 'badge badge-auth-none', label: 'No Auth' };
  }
  if (auth === 'OAuth') {
    return { className: 'badge badge-auth-oauth', label: 'OAuth' };
  }
  return { className: 'badge badge-auth-key', label: auth || 'Auth' };
}

function getCorsBadge(cors) {
  if (cors === 'Yes') {
    return { className: 'badge badge-cors', label: 'CORS: Yes' };
  }
  if (cors === 'No') {
    return { className: 'badge badge-cors-no', label: 'CORS: No' };
  }
  return { className: 'badge badge-category', label: `CORS: ${cors || 'Unknown'}` };
}

function buildSnippets(api) {
  const safeUrl = api.url;
  const fetchHeaders =
    api.auth === 'apiKey'
      ? `,\n  {\n    headers: {\n      'Authorization': 'Bearer YOUR_API_KEY'\n    }\n  }`
      : '';

  const fetchSnippet = `const res = await fetch('${safeUrl}'${fetchHeaders});\nconst data = await res.json();\nconsole.log(data);`;

  const curlHeader =
    api.auth === 'apiKey' ? ` \\\n  -H "Authorization: Bearer YOUR_API_KEY"` : '';
  const curlSnippet = `curl -sS "${safeUrl}"${curlHeader}`;

  return { fetch: fetchSnippet, curl: curlSnippet };
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      return true;
    } catch {
      return false;
    }
  }
}

export default function ApiCard({
  api,
  isBookmarked,
  onToggleBookmark,
  isScriptUnlocked,
  onRequestUnlock,
  unlockTrigger,
}) {
  const [showSnippet, setShowSnippet] = useState(false);
  const [snippetMode, setSnippetMode] = useState('fetch');
  const [copied, setCopied] = useState(false);

  const authBadge = getAuthBadge(api.auth);
  const corsBadge = getCorsBadge(api.cors);
  const snippets = buildSnippets(api);
  const activeCode = snippets[snippetMode];

  useEffect(() => {
    if (!unlockTrigger || unlockTrigger.apiId !== api.id) return;
    const mode = unlockTrigger.mode || 'fetch';
    setSnippetMode(mode);
    setShowSnippet(true);
    copyText(snippets[mode]).then((ok) => {
      if (ok) {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    });
  }, [unlockTrigger, api.id]);

  const handleCopy = async () => {
    if (!isScriptUnlocked) {
      onRequestUnlock(api, snippetMode);
      return;
    }
    const ok = await copyText(activeCode);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  const handleToggleSnippet = () => {
    if (!isScriptUnlocked) {
      onRequestUnlock(api, snippetMode);
      return;
    }
    setShowSnippet((prev) => !prev);
  };

  return (
    <article className="card api-card">
      <div className="card-header">
        <h3 className="card-title">{api.name}</h3>
        <button
          type="button"
          className={`btn btn-icon${isBookmarked ? ' bookmarked' : ''}`}
          onClick={() => onToggleBookmark(api.id)}
          aria-label={isBookmarked ? `Remove ${api.name} bookmark` : `Bookmark ${api.name}`}
          title={isBookmarked ? 'Remove bookmark' : 'Save bookmark'}
        >
          <Bookmark size={15} fill={isBookmarked ? 'currentColor' : 'none'} />
        </button>
      </div>

      <p className="card-desc">{api.description}</p>

      <div className="card-badges">
        <span className="badge badge-category">{api.category}</span>
        <span className={authBadge.className}>{authBadge.label}</span>
        <span className={api.https ? 'badge badge-https' : 'badge badge-cors-no'}>
          {api.https ? 'HTTPS' : 'HTTP'}
        </span>
        <span className={corsBadge.className}>{corsBadge.label}</span>
      </div>

      {isScriptUnlocked && showSnippet && (
        <div className="snippet-box">
          <div className="snippet-header">
            <div className="snippet-tabs">
              <button
                type="button"
                className={`snippet-tab${snippetMode === 'fetch' ? ' active' : ''}`}
                onClick={() => setSnippetMode('fetch')}
              >
                fetch()
              </button>
              <button
                type="button"
                className={`snippet-tab${snippetMode === 'curl' ? ' active' : ''}`}
                onClick={() => setSnippetMode('curl')}
              >
                curl
              </button>
            </div>
            <button
              type="button"
              className="btn btn-secondary"
              style={{ padding: '4px 10px', fontSize: '11.5px' }}
              onClick={handleCopy}
            >
              {copied ? <Check size={12} /> : <Copy size={12} />}
              <span>{copied ? 'Copied!' : 'Copy'}</span>
            </button>
          </div>
          <pre className="code-block">
            <code>{activeCode}</code>
          </pre>
        </div>
      )}

      <div className="card-actions">
        <button
          type="button"
          className="btn btn-secondary"
          onClick={handleToggleSnippet}
        >
          {isScriptUnlocked ? <Code2 size={14} /> : <Lock size={14} />}
          <span>
            {!isScriptUnlocked
              ? 'Get Script'
              : showSnippet
              ? 'Hide Snippet'
              : 'Copy Snippet'}
          </span>
        </button>

        <a
          href={api.url}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-primary"
        >
          <span>Visit Docs</span>
          <ExternalLink size={13} />
        </a>
      </div>
    </article>
  );
}
