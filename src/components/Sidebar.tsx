import React from 'react';
import { BrandKit, NavSection, UserAccount } from '../types/studio';

interface SidebarProps {
  activeNav: NavSection;
  hasActiveProject: boolean;
  projectCount: number;
  characterCount: number;
  mediaCount: number;
  user: UserAccount;
  brandKit: BrandKit;
  backendOnline: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onNavigate: (nav: NavSection) => void;
  onCreateNew: () => void;
  onOpenAccountModal: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeNav,
  hasActiveProject,
  projectCount,
  characterCount,
  mediaCount,
  user,
  brandKit,
  backendOnline,
  mobileOpen,
  onCloseMobile,
  onNavigate,
  onCreateNew,
  onOpenAccountModal,
}) => {
  const handleNav = (nav: NavSection) => {
    onNavigate(nav);
    onCloseMobile();
  };

  return (
    <aside className={`sidebar ${mobileOpen ? 'mobile-open' : ''}`} aria-label="Navegação principal">
      <div className="sidebar-header-row">
        <div
          className="brand"
          role="button"
          tabIndex={0}
          onClick={() => handleNav('home')}
          onKeyDown={(e) => e.key === 'Enter' && handleNav('home')}
        >
          <div
            className="logo"
            style={{
              background: `linear-gradient(135deg, ${brandKit.primaryColor}, ${brandKit.secondaryColor})`,
            }}
          >
            {brandKit.logoText ? brandKit.logoText.slice(0, 2) : 'U'}
          </div>
          <div>
            <b>UNIVERSAL</b>
            <small>CREATOR AI STUDIO</small>
          </div>
        </div>
        <button
          type="button"
          className="mobile-close-btn"
          onClick={onCloseMobile}
          aria-label="Fechar menu"
        >
          ✕
        </button>
      </div>

      <button
        type="button"
        className="new"
        onClick={() => {
          onCreateNew();
          onCloseMobile();
        }}
      >
        ＋ &nbsp; Criar novo
      </button>

      <nav className="nav">
        <button
          type="button"
          className={activeNav === 'home' ? 'active' : ''}
          onClick={() => handleNav('home')}
        >
          <span className="ic">⌂</span> Início
        </button>

        <button
          type="button"
          className={activeNav === 'projects' ? 'active' : ''}
          onClick={() => handleNav('projects')}
        >
          <span className="ic">▤</span> Projetos
          <span className="nav-badge">{projectCount}</span>
        </button>

        <button
          type="button"
          className={activeNav === 'editor' ? 'active' : ''}
          onClick={() => {
            if (hasActiveProject) {
              handleNav('editor');
            } else {
              onCreateNew();
              onCloseMobile();
            }
          }}
        >
          <span className="ic">✧</span> Editor Estruturado
        </button>

        <button
          type="button"
          className={activeNav === 'templates' ? 'active' : ''}
          onClick={() => handleNav('templates')}
        >
          <span className="ic">▦</span> Modelos prontos
        </button>

        <div className="nav-label">Estúdios Criativos IA</div>

        <button
          type="button"
          className={activeNav === 'media' ? 'active' : ''}
          onClick={() => handleNav('media')}
        >
          <span className="ic">✺</span> Imagens IA & Mídia
          <span className="nav-badge">{mediaCount}</span>
        </button>

        <button
          type="button"
          className={activeNav === 'characters' ? 'active' : ''}
          onClick={() => handleNav('characters')}
        >
          <span className="ic">♙</span> Personagens
          <span className="nav-badge">{characterCount}</span>
        </button>

        <button
          type="button"
          className={activeNav === 'voices' ? 'active' : ''}
          onClick={() => handleNav('voices')}
        >
          <span className="ic">♬</span> Vozes & Audiobook
        </button>

        <button
          type="button"
          className={activeNav === 'brand' ? 'active' : ''}
          onClick={() => handleNav('brand')}
        >
          <span className="ic">▣</span> Kit de marca
        </button>
      </nav>

      <div className="side-card">
        <b>Estúdio Full-Stack Ativo.</b>
        <p>Gere livros, cursos, capas IA, personagens com voz e salve tudo no banco SQLite.</p>
        <button
          type="button"
          onClick={() => {
            handleNav('media');
          }}
        >
          Gerar Imagens IA →
        </button>
      </div>

      <div
        className="profile clickable-profile"
        role="button"
        tabIndex={0}
        onClick={onOpenAccountModal}
        onKeyDown={(e) => e.key === 'Enter' && onOpenAccountModal()}
        title="Gerenciar Conta e Banco de Dados SQLite"
      >
        <div className="avatar">
          {user.name
            .split(' ')
            .map((n) => n[0])
            .join('')
            .slice(0, 2)
            .toUpperCase()}
        </div>
        <div>
          <b>{user.name}</b>
          <small>
            {backendOnline ? '● Banco SQLite ativo' : '⚡ Cache local'}
          </small>
        </div>
      </div>
    </aside>
  );
};
