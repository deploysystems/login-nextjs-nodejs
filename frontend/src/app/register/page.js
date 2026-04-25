'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { api } from '../../lib/api';

function getPasswordStrength(password) {
  let score = 0;
  if (password.length >= 8)          score++;
  if (password.length >= 12)         score++;
  if (/[A-Z]/.test(password))       score++;
  if (/[0-9]/.test(password))       score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;
  return score; // 0–5
}

const strengthLabels = ['', 'Muito fraca', 'Fraca', 'Razoável', 'Boa', 'Forte'];
const strengthColors = ['', '#ff4d6d', '#ff6b6b', '#ffd166', '#43d9ad', '#4cc9f0'];

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm]   = useState({ name: '', email: '', password: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [apiError, setApiError]   = useState('');
  const [success, setSuccess]     = useState('');
  const [loading, setLoading]     = useState(false);
  const [showPass, setShowPass]   = useState(false);

  const strength = getPasswordStrength(form.password);

  const validate = () => {
    const e = {};
    if (!form.name.trim())                       e.name = 'Nome é obrigatório';
    if (!form.email || !/\S+@\S+\.\S+/.test(form.email)) e.email = 'E-mail inválido';
    if (form.password.length < 8)                e.password = 'Mínimo 8 caracteres';
    else if (!/[A-Z]/.test(form.password))       e.password = 'Precisa de uma letra maiúscula';
    else if (!/[0-9]/.test(form.password))       e.password = 'Precisa de um número';
    else if (!/[^A-Za-z0-9]/.test(form.password)) e.password = 'Precisa de um caractere especial';
    if (form.confirm !== form.password)          e.confirm = 'As senhas não coincidem';
    return e;
  };

  const handleChange = (e) => {
    setApiError('');
    setErrors(ev => ({ ...ev, [e.target.name]: '' }));
    setForm(f => ({ ...f, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setLoading(true);
    try {
      await api.register(form.name, form.email, form.password);
      setSuccess('Conta criada com sucesso! Redirecionando...');
      setTimeout(() => router.push('/login'), 2000);
    } catch (err) {
      setApiError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h1 className="auth-logo">Criar <span>Conta</span></h1>
        <p className="auth-subtitle">Preencha os dados para se cadastrar</p>

        {apiError && (
          <div className="alert alert-error">
            <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            {apiError}
          </div>
        )}

        {success && (
          <div className="alert alert-success">
            <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
            {success}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label htmlFor="name">Nome completo</label>
            <input id="name" name="name" type="text" placeholder="João Silva"
              autoComplete="name" value={form.name} onChange={handleChange}
              className={errors.name ? 'error' : ''} autoFocus />
            {errors.name && <p className="field-error">{errors.name}</p>}
          </div>

          <div className="form-group">
            <label htmlFor="email">E-mail</label>
            <input id="email" name="email" type="email" placeholder="seu@email.com"
              autoComplete="email" value={form.email} onChange={handleChange}
              className={errors.email ? 'error' : ''} />
            {errors.email && <p className="field-error">{errors.email}</p>}
          </div>

          <div className="form-group">
            <label htmlFor="password">Senha</label>
            <div style={{ position: 'relative' }}>
              <input id="password" name="password" type={showPass ? 'text' : 'password'}
                placeholder="••••••••" autoComplete="new-password"
                value={form.password} onChange={handleChange}
                className={errors.password ? 'error' : ''}
                style={{ paddingRight: '3rem' }} />
              <button type="button" onClick={() => setShowPass(v => !v)}
                style={{ position: 'absolute', right: '0.75rem', top: '50%',
                  transform: 'translateY(-50%)', background: 'none', border: 'none',
                  cursor: 'pointer', color: 'var(--muted)', padding: '0.25rem' }}
                aria-label="Alternar visibilidade">
                {showPass
                  ? <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" /></svg>
                  : <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                }
              </button>
            </div>
            {form.password && (
              <>
                <div className="password-strength">
                  <div className="password-strength-bar"
                    style={{ width: `${(strength / 5) * 100}%`, background: strengthColors[strength] }} />
                </div>
                <p style={{ fontSize: '0.78rem', color: strengthColors[strength], marginTop: '0.3rem' }}>
                  {strengthLabels[strength]}
                </p>
              </>
            )}
            {errors.password && <p className="field-error">{errors.password}</p>}
          </div>

          <div className="form-group">
            <label htmlFor="confirm">Confirmar senha</label>
            <input id="confirm" name="confirm" type={showPass ? 'text' : 'password'}
              placeholder="••••••••" autoComplete="new-password"
              value={form.confirm} onChange={handleChange}
              className={errors.confirm ? 'error' : ''} />
            {errors.confirm && <p className="field-error">{errors.confirm}</p>}
          </div>

          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? <><span className="spinner" />Criando conta...</> : 'Criar conta'}
          </button>
        </form>

        <div className="divider">ou</div>

        <p className="auth-link-row">
          Já tem conta?{' '}
          <Link href="/login" className="auth-link">Fazer login</Link>
        </p>
      </div>
    </div>
  );
}
