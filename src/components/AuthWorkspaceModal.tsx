import React, { useState } from 'react';
import { UserAccount } from '../types/studio';

interface AuthWorkspaceModalProps {
  isOpen: boolean;
  user: UserAccount;
  backendOnline: boolean;
  onClose: () => void;
  onLogin: (email: string, password: string) => Promise<string | null>;
  onRegister: (name: string, email: string, password: string) => Promise<string | null>;
  onLogout: () => Promise<void>;
}

export const AuthWorkspaceModal: React.FC<AuthWorkspaceModalProps> = ({
  isOpen,
  user,
  backendOnline,
  onClose,
  onLogin,
  onRegister,
  onLogout,
}) => {
  const [tab, setTab] = useState<'status' | 'login' | 'register'>('status');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (!isOpen) return null;

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    const err = await onLogin(email, password);
    setBusy(false);
    if (err) setError(err);
    else onClose();
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    const err = await onRegister(name, email, password);
    setBusy(false);
    if (err) setError(err);
    else onClose();
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal-card">
        <div className="modal-header">
          <div>
            <span className="modal-kicker">☁ WORKSPACE & BANCO DE DADOS SQLITE</span>
            <h2>Gerenciar Conta & Sincronização</h2>
          </div>
          <button type="button" className="icon-close" onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="editor-tabs" style={{ marginBottom: 14 }}>
          <button
            type="button"
            className={tab === 'status' ? 'active' : ''}
            onClick={() => {
              setTab('status');
              setError('');
            }}
          >
            Workspace Atual
          </button>
          <button
            type="button"
            className={tab === 'login' ? 'active' : ''}
            onClick={() => {
              setTab('login');
              setError('');
            }}
          >
            Entrar em Conta
          </button>
          <button
            type="button"
            className={tab === 'register' ? 'active' : ''}
            onClick={() => {
              setTab('register');
              setError('');
            }}
          >
            Criar Nova Conta
          </button>
        </div>

        {error && <div className="auth-error-box">{error}</div>}

        {tab === 'status' && (
          <div className="wizard-body">
            <div className="security-notice">
              <b>
                {backendOnline
                  ? '● Banco de Dados SQLite Conectado (Modo WAL)'
                  : '⚡ Operando em Cache Local (Backend Offline)'}
              </b>
              <p style={{ margin: '6px 0 0' }}>
                Projetos, Personagens, Kit de Marca, Biblioteca de Mídia e Chaves de API são salvos com segurança no servidor local{' '}
                <code>server/data/studio.db</code> com sessão <code>HttpOnly</code>.
              </p>
            </div>

            <div className="account-summary-box">
              <div>
                <b>{user.name}</b>
                <small>{user.email}</small>
                <span className="ready" style={{ display: 'inline-block', marginTop: 6 }}>
                  {user.plan} · {user.credits} créditos
                </span>
              </div>
              {user.email !== 'workspace@universalcreator.ai' && (
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={async () => {
                    await onLogout();
                    onClose();
                  }}
                >
                  Sair para Workspace Padrão
                </button>
              )}
            </div>
          </div>
        )}

        {tab === 'login' && (
          <form onSubmit={handleLogin} className="wizard-body">
            <label className="field-label">
              E-mail do Workspace
              <input
                type="email"
                className="field-input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </label>
            <label className="field-label">
              Senha
              <input
                type="password"
                className="field-input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </label>
            <div className="modal-footer">
              <button type="submit" className="generate" disabled={busy}>
                {busy ? 'Autenticando...' : 'Entrar no Workspace'}
              </button>
            </div>
          </form>
        )}

        {tab === 'register' && (
          <form onSubmit={handleRegister} className="wizard-body">
            <label className="field-label">
              Nome ou Organização
              <input
                type="text"
                className="field-input"
                placeholder="Ex.: Estúdio Criativo Aurora"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </label>
            <label className="field-label">
              E-mail
              <input
                type="email"
                className="field-input"
                placeholder="nome@exemplo.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </label>
            <label className="field-label">
              Senha Segura (mín. 6 caracteres, criptografada com scrypt)
              <input
                type="password"
                className="field-input"
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </label>
            <div className="modal-footer">
              <button type="submit" className="generate" disabled={busy}>
                {busy ? 'Criando workspace...' : '✦ Criar Conta & Banco Isolado'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
