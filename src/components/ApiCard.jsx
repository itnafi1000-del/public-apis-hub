import { useEffect, useState } from 'react';
import { Bookmark, Check, Code2, Copy, ExternalLink, Lock, Sparkles } from 'lucide-react';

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

function buildAgentPrompt(api) {
  const authInstruction =
    api.auth === 'No'
      ? 'No authentication required (keyless public access).'
      : api.auth === 'OAuth'
      ? 'Requires OAuth authentication — implement an OAuth token flow and never hardcode client secrets in React.'
      : api.auth === 'User-Agent'
      ? 'Requires a custom User-Agent header — send requests through a server/proxy since browsers restrict setting User-Agent in fetch().'
      : `Requires ${api.auth} — store the key in an environment variable (e.g. VITE_API_KEY) or keep it on a backend proxy so it is not exposed in client bundles.`;

  const corsInstruction =
    api.cors === 'Yes'
      ? 'CORS is enabled (Yes), so direct browser fetch() calls from React work out of the box.'
      : `CORS is "${api.cors || 'Unknown'}" — route requests through a backend endpoint, serverless function, or Vite dev proxy to prevent browser CORS errors.`;

  return [
    `Integrate the "${api.name}" API into my React application.`,
    ``,
    `API Details:`,
    `- Name: ${api.name}`,
    `- Category: ${api.category}`,
    `- Description: ${api.description}`,
    `- Documentation / Base URL: ${api.url}`,
    `- Protocol: ${api.https ? 'HTTPS' : 'HTTP'}`,
    `- Auth: ${api.auth || 'No'}`,
    `- CORS: ${api.cors || 'Unknown'}`,
    ``,
    `Integration Rules:`,
    `1. Read the official docs at ${api.url} to confirm exact endpoint paths, query parameters, and response JSON shape.`,
    `2. Auth handling: ${authInstruction}`,
    `3. CORS handling: ${corsInstruction}`,
    `4. Create a clean, reusable React custom hook or service module using async/await fetch() with AbortController cleanup, loading state, error handling, and empty-state fallback.`,
    `5. Render the fetched data in a responsive React component with proper TypeScript/JSDoc types and user-friendly error messages.`,
  ].join('\n');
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

  const promptSnippet = buildAgentPrompt(api);

  return { fetch: fetchSnippet, curl: curlSnippet, prompt: promptSnippet };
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

  const handleCopyPrompt = async () => {
    if (!isScriptUnlocked) {
      onRequestUnlock(api, 'prompt');
      return;
    }
    setSnippetMode('prompt');
    setShowSnippet(true);
    const ok = await copyText(snippets.prompt);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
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
              <button
                type="button"
                className={`snippet-tab${snippetMode === 'prompt' ? ' active' : ''}`}
                onClick={() => setSnippetMode('prompt')}
              >
                AI Prompt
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
          <pre className={`code-block${snippetMode === 'prompt' ? ' code-block-prompt' : ''}`}>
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

        <button
          type="button"
          className="btn btn-secondary"
          onClick={handleCopyPrompt}
          title="Copy ready-to-use React integration prompt for AI agents"
        >
          {copied && snippetMode === 'prompt' ? <Check size={14} /> : <Sparkles size={14} />}
          <span>{copied && snippetMode === 'prompt' ? 'Prompt Copied' : 'AI Prompt'}</span>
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
