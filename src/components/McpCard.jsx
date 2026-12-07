import { Cpu, ExternalLink } from 'lucide-react';

function getAuthBadge(auth) {
  if (auth === 'No') {
    return { className: 'badge badge-auth-none', label: 'No Auth' };
  }
  if (auth === 'OAuth') {
    return { className: 'badge badge-auth-oauth', label: 'OAuth' };
  }
  return { className: 'badge badge-auth-key', label: auth || 'Auth' };
}

export default function McpCard({ server }) {
  const authBadge = getAuthBadge(server.auth);

  return (
    <article className="card mcp-card">
      <div className="card-header">
        <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Cpu size={15} style={{ color: 'var(--info)', flexShrink: 0 }} />
          <span>{server.name}</span>
        </h3>
        <span className={authBadge.className}>{authBadge.label}</span>
      </div>

      <p className="card-desc">{server.description}</p>

      <div className="card-badges">
        {(server.transport || []).map((t) => (
          <span key={t} className="badge badge-transport">
            {t}
          </span>
        ))}
      </div>

      <div className="card-actions">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
          {(server.installLinks || []).map((link) => (
            <a
              key={`${link.label}-${link.url}`}
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-secondary"
              style={{ padding: '5px 10px', fontSize: '12px' }}
            >
              <span>{link.label}</span>
              <ExternalLink size={12} />
            </a>
          ))}
        </div>

        <a
          href={server.url}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-primary"
        >
          <span>Docs</span>
          <ExternalLink size={13} />
        </a>
      </div>
    </article>
  );
}
