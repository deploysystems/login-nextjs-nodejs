'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '../../lib/api';

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser]     = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.me()
      .then(data => setUser(data.user))
      .catch(() => {
        // Try refresh
        api.refresh()
          .then(() => api.me())
          .then(data => setUser(data.user))
          .catch(() => router.replace('/login'));
      })
      .finally(() => setLoading(false));
  }, [router]);

  const handleLogout = async () => {
    await api.logout().catch(() => {});
    router.replace('/login');
  };

  if (loading) {
    return (
      <div className="auth-container">
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
          <div className="spinner" style={{ width: 32, height: 32, borderWidth: 3 }} />
          <p style={{ color: 'var(--muted)' }}>Carregando...</p>
        </div>
      </div>
    );
  }

  if (!user) return null;

  const createdAt = user.created_at
    ? new Date(user.created_at * 1000).toLocaleDateString('pt-BR', {
        day: '2-digit', month: 'long', year: 'numeric',
      })
    : '—';

  return (
    <div className="auth-container" style={{ alignItems: 'flex-start', justifyContent: 'flex-start', display: 'block', padding: '2rem' }}>
      <div className="dashboard-container">
        <header className="dashboard-header">
          <div>
            <p style={{ color: 'var(--muted)', fontSize: '0.85rem', marginBottom: '0.25rem' }}>Bem-vindo de volta,</p>
            <h1 className="dashboard-greeting">{user.name}</h1>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <span className="user-badge">{user.role}</span>
            <button className="btn-logout" onClick={handleLogout}>Sair</button>
          </div>
        </header>

        <div className="info-grid">
          <div className="info-card">
            <p className="info-card-label">Nome</p>
            <p className="info-card-value">{user.name}</p>
          </div>
          <div className="info-card">
            <p className="info-card-label">E-mail</p>
            <p className="info-card-value">{user.email}</p>
          </div>
          <div className="info-card">
            <p className="info-card-label">ID do usuário</p>
            <p className="info-card-value" style={{ fontSize: '0.8rem', color: 'var(--muted)', fontFamily: 'monospace' }}>{user.id}</p>
          </div>
          <div className="info-card">
            <p className="info-card-label">Conta criada em</p>
            <p className="info-card-value">{createdAt}</p>
          </div>
          <div className="info-card">
            <p className="info-card-label">Perfil de acesso</p>
            <p className="info-card-value" style={{ color: user.role === 'admin' ? 'var(--accent)' : 'var(--success)' }}>
              {user.role === 'admin' ? '⚡ Administrador' : '✅ Usuário padrão'}
            </p>
          </div>
        </div>

        <div className="info-card" style={{ marginTop: '0.5rem' }}>
          <p className="info-card-label" style={{ marginBottom: '1rem' }}>Segurança da sessão</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
            {[
              { icon: '🔐', label: 'JWT com HS256' },
              { icon: '🔄', label: 'Token de refresh rotativo' },
              { icon: '🍪', label: 'HttpOnly cookies' },
              { icon: '🛡️', label: 'Rate limiting ativo' },
              { icon: '🔒', label: 'Senha com bcrypt (12 rounds)' },
              { icon: '🚫', label: 'Headers CORS restritos' },
            ].map(item => (
              <div key={item.label} style={{
                background: 'var(--bg)', border: '1px solid var(--border)',
                borderRadius: '8px', padding: '0.5rem 0.85rem',
                fontSize: '0.82rem', color: 'var(--muted)',
                display: 'flex', alignItems: 'center', gap: '0.4rem',
              }}>
                {item.icon} {item.label}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
