import React, { useEffect, useMemo, useState } from 'react';
import { Layers, Lock, ShieldAlert, WifiOff } from 'lucide-react';
import { AdminCrmView } from './components/AdminCrmView';
import { SimulatorView } from './components/SimulatorView';
import {
  deleteLeadById,
  dispatchLeadWebhook,
  loadAgencySettings,
  loadLeads,
  saveAgencySettings,
  saveLead,
  updateLeadStage,
} from './leadStorage';
import { AgencySettings, BrandNicheId, CapturedLead, LeadStage } from './types';

const VALID_NICHES: BrandNicheId[] = ['cosmeticos', 'suplementos', 'moda', 'alimentos'];

export const App: React.FC = () => {
  const [view, setView] = useState<'simulator' | 'admin'>('simulator');
  const [isAdminUnlocked, setIsAdminUnlocked] = useState(false);
  const [pinAttempt, setPinAttempt] = useState('');
  const [pinError, setPinError] = useState(false);
  const [isOffline, setIsOffline] = useState(!navigator.onLine);

  const [leads, setLeads] = useState<CapturedLead[]>(() => loadLeads());
  const [settings, setSettings] = useState<AgencySettings>(() => loadAgencySettings());

  useEffect(() => {
    const onOnline = () => setIsOffline(false);
    const onOffline = () => setIsOffline(true);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const urlPrefill = useMemo(() => {
    const params = new URLSearchParams(window.location.search);
    const rawNiche = params.get('niche') as BrandNicheId | null;
    return {
      brand: params.get('brand') || '',
      niche: rawNiche && VALID_NICHES.includes(rawNiche) ? rawNiche : 'cosmeticos',
      utmSource: params.get('utm_source') || undefined,
    };
  }, []);

  const handleLeadCaptured = (lead: CapturedLead) => {
    const updated = saveLead(lead);
    setLeads(updated);
    if (settings.webhookUrl) {
      void dispatchLeadWebhook(lead, settings.webhookUrl);
    }
  };

  const handleUpdateStage = (id: string, stage: LeadStage) => {
    setLeads(updateLeadStage(id, stage));
  };

  const handleDeleteLead = (id: string) => {
    setLeads(deleteLeadById(id));
  };

  const handleSaveSettings = (newSettings: AgencySettings) => {
    saveAgencySettings(newSettings);
    setSettings(newSettings);
  };

  const handleUnlockAdmin = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinAttempt === settings.adminPin) {
      setIsAdminUnlocked(true);
      setPinError(false);
      setPinAttempt('');
    } else {
      setPinError(true);
    }
  };

  return (
    <div className="app-shell">
      {isOffline && (
        <div className="offline-banner no-print" role="status">
          <WifiOff size={15} />
          <span>
            Modo Offline ativo — O simulador continua funcionando localmente e salvando os dados no
            dispositivo.
          </span>
        </div>
      )}

      <header className="top-navbar no-print">
        <div className="brand-logo" onClick={() => setView('simulator')} role="button" tabIndex={0}>
          <div className="logo-mark">
            <Layers size={20} />
          </div>
          <div>
            <strong>{settings.agencyName}</strong>
            <span>Plataforma Inteligente de Marca Própria</span>
          </div>
        </div>

        <nav className="nav-switch">
          <button
            type="button"
            className={view === 'simulator' ? 'active' : ''}
            onClick={() => setView('simulator')}
          >
            Simulador do Cliente
          </button>
          <button
            type="button"
            className={view === 'admin' ? 'active' : ''}
            onClick={() => setView('admin')}
          >
            <Lock size={14} /> CRM &amp; Outbound ({leads.length})
          </button>
        </nav>
      </header>

      <main className="main-container">
        {view === 'simulator' && (
          <SimulatorView
            settings={settings}
            onLeadCaptured={handleLeadCaptured}
            prefilledBrandName={urlPrefill.brand}
            prefilledNiche={urlPrefill.niche}
            utmSource={urlPrefill.utmSource}
          />
        )}

        {view === 'admin' && !isAdminUnlocked && (
          <div className="pin-gate-card glass-panel no-print">
            <Lock size={28} />
            <h3>Acesso Restrito ao Consultor / CRM</h3>
            <p>
              Digite o PIN administrativo para acessar seus leads qualificados e o gerador de links
              outbound. <br />
              <small>(PIN padrão inicial: 2026)</small>
            </p>
            <form onSubmit={handleUnlockAdmin} className="pin-form">
              <input
                type="password"
                placeholder="Digite o PIN"
                value={pinAttempt}
                onChange={(e) => setPinAttempt(e.target.value)}
                autoFocus
              />
              <button type="submit" className="btn-primary">
                Entrar no CRM
              </button>
            </form>
            {pinError && (
              <p className="pin-error">
                <ShieldAlert size={15} /> PIN incorreto. Tente novamente.
              </p>
            )}
          </div>
        )}

        {view === 'admin' && isAdminUnlocked && (
          <AdminCrmView
            leads={leads}
            settings={settings}
            onUpdateStage={handleUpdateStage}
            onDeleteLead={handleDeleteLead}
            onSaveSettings={handleSaveSettings}
          />
        )}
      </main>

      <footer className="app-footer no-print">
        <p>
          © {new Date().getFullYear()} {settings.agencyName} • Tecnologia de Diagnóstico &amp;
          Viabilidade Industrial Private Label
        </p>
      </footer>
    </div>
  );
};

export default App;
