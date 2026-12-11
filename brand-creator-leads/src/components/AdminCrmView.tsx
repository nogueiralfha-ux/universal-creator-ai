import React, { useMemo, useState } from 'react';
import {
  Copy,
  Check,
  Download,
  Flame,
  MessageCircle,
  Send,
  Settings,
  Trash2,
  Users,
  Link2,
  Filter,
} from 'lucide-react';
import { BUDGET_LABELS, formatCurrencyBRL, NICHE_CATALOG } from '../brandEngine';
import { exportLeadsToCsv } from '../leadStorage';
import {
  AgencySettings,
  BrandNicheId,
  CapturedLead,
  LeadStage,
  LeadTemperature,
} from '../types';

interface AdminCrmViewProps {
  leads: CapturedLead[];
  settings: AgencySettings;
  onUpdateStage: (id: string, stage: LeadStage) => void;
  onDeleteLead: (id: string) => void;
  onSaveSettings: (newSettings: AgencySettings) => void;
}

const STAGE_LABELS: Record<LeadStage, string> = {
  novo: 'Novo Lead',
  contatado: 'Contatado',
  reuniao_agendada: 'Reunião Agendada',
  proposta: 'Proposta Enviada',
  fechado: 'Cliente Fechado',
};

const TEMP_BADGES: Record<LeadTemperature, { label: string; className: string }> = {
  HOT_VIP: { label: '🔥 QUENTE VIP (R$ 5k+)', className: 'badge-hot' },
  WARM_QUALIFIED: { label: '⚡ QUALIFICADO', className: 'badge-warm' },
  NURTURE_STARTER: { label: '🌱 NUTRIÇÃO (< R$ 5k)', className: 'badge-starter' },
};

export const AdminCrmView: React.FC<AdminCrmViewProps> = ({
  leads,
  settings,
  onUpdateStage,
  onDeleteLead,
  onSaveSettings,
}) => {
  const [activeTab, setActiveTab] = useState<'crm' | 'outbound' | 'settings'>('crm');
  const [filterTemp, setFilterTemp] = useState<'ALL' | LeadTemperature>('ALL');
  const [copiedId, setCopiedId] = useState<string>('');

  // Outbound Personalized Link Generator State
  const [prospectName, setProspectName] = useState('Dra. Mariana Silva');
  const [prospectBrand, setProspectBrand] = useState('Mariana Silva Derm');
  const [prospectNiche, setProspectNiche] = useState<BrandNicheId>('cosmeticos');
  const [prospectChannel, setProspectChannel] = useState('outbound_maps');

  // Settings form state
  const [draftSettings, setDraftSettings] = useState<AgencySettings>(settings);
  const [savedToast, setSavedToast] = useState(false);

  const filteredLeads = useMemo(() => {
    if (filterTemp === 'ALL') return leads;
    return leads.filter((l) => l.result.temperature === filterTemp);
  }, [leads, filterTemp]);

  const stats = useMemo(() => {
    const hotCount = leads.filter((l) => l.result.temperature === 'HOT_VIP').length;
    const qualifiedPipeline = leads
      .filter((l) => l.result.temperature !== 'NURTURE_STARTER')
      .reduce((acc, item) => acc + item.result.initialInvestmentEstimate, 0);
    return {
      total: leads.length,
      hotCount,
      qualifiedPipeline,
    };
  }, [leads]);

  const copyText = (key: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(key);
    setTimeout(() => setCopiedId(''), 2200);
  };

  const buildLeadWhatsAppFollowUp = (lead: CapturedLead) => {
    const phone = lead.whatsapp.replace(/\D/g, '');
    const fullPhone = phone.startsWith('55') ? phone : `55${phone}`;
    const msg =
      `Olá ${lead.name.split(' ')[0]}, tudo bem? Vi que você acabou de simular o projeto da sua marca própria *${lead.concept.brandName}* (${NICHE_CATALOG[lead.input.niche].label}) em nosso Simulador Oficial!\n\n` +
      `Seu projeto atingiu *${lead.result.leadScore}/100 de índice de viabilidade*, com lucro líquido estimado em *${formatCurrencyBRL(lead.result.monthlyNetProfitOwnBrand)}/mês*.\n\n` +
      `Posso te enviar os detalhes de fornecedores homologados e lote mínimo para tirarmos a *${lead.concept.brandName}* do papel?`;
    return `https://wa.me/${fullPhone}?text=${encodeURIComponent(msg)}`;
  };

  const personalizedSimUrl = useMemo(() => {
    const base = window.location.origin + window.location.pathname;
    const params = new URLSearchParams({
      brand: prospectBrand,
      niche: prospectNiche,
      utm_source: prospectChannel,
    });
    return `${base}?${params.toString()}`;
  }, [prospectBrand, prospectNiche, prospectChannel]);

  const outboundScript = useMemo(() => {
    return (
      `Olá, ${prospectName}! Tudo bem?\n\n` +
      `Acompanho o excelente posicionamento de vocês em ${NICHE_CATALOG[prospectNiche].label} e montei uma prévia rápida mostrando quanto vocês lucrariam tendo uma linha própria assinada (*${prospectBrand}*) em vez de depender só de marcas de terceiros.\n\n` +
      `Já deixei a embalagem e o cálculo do lote piloto pré-preenchidos aqui para você ver em 30 segundos:\n👉 ${personalizedSimUrl}\n\n` +
      `Se fizer sentido para o momento de vocês, te explico como funciona a fabricação 100% homologada sem precisar ter fábrica!`
    );
  }, [prospectName, prospectBrand, prospectNiche, personalizedSimUrl]);

  const handleSaveSettingsSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveSettings(draftSettings);
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2500);
  };

  return (
    <div className="admin-wrapper no-print">
      <div className="admin-top-bar glass-panel">
        <div>
          <h2>Central de Captação &amp; Qualificação — Marca Própria</h2>
          <p>
            Leads filtrados automaticamente por capacidade de investimento (Corte VIP: R$ 5.000 a R$
            15.000+)
          </p>
        </div>

        <div className="admin-kpis">
          <div className="admin-kpi">
            <span>Total de Leads</span>
            <strong>{stats.total}</strong>
          </div>
          <div className="admin-kpi hot">
            <span>Leads Quentes VIP</span>
            <strong>
              <Flame size={16} /> {stats.hotCount}
            </strong>
          </div>
          <div className="admin-kpi">
            <span>Volume em Lotes Qualificados</span>
            <strong>{formatCurrencyBRL(stats.qualifiedPipeline)}</strong>
          </div>
        </div>
      </div>

      <div className="admin-nav-tabs">
        <button
          type="button"
          className={activeTab === 'crm' ? 'active' : ''}
          onClick={() => setActiveTab('crm')}
        >
          <Users size={17} /> Pipeline CRM de Leads ({leads.length})
        </button>
        <button
          type="button"
          className={activeTab === 'outbound' ? 'active' : ''}
          onClick={() => setActiveTab('outbound')}
        >
          <Send size={17} /> Máquina Outbound (Gerador de Link Personalizado)
        </button>
        <button
          type="button"
          className={activeTab === 'settings' ? 'active' : ''}
          onClick={() => setActiveTab('settings')}
        >
          <Settings size={17} /> Configurar WhatsApp &amp; Webhook
        </button>
      </div>

      {activeTab === 'crm' && (
        <div className="glass-panel admin-section">
          <div className="crm-toolbar">
            <div className="filter-group">
              <Filter size={16} />
              <button
                type="button"
                className={filterTemp === 'ALL' ? 'active' : ''}
                onClick={() => setFilterTemp('ALL')}
              >
                Todos ({leads.length})
              </button>
              <button
                type="button"
                className={filterTemp === 'HOT_VIP' ? 'active' : ''}
                onClick={() => setFilterTemp('HOT_VIP')}
              >
                🔥 Quentes VIP
              </button>
              <button
                type="button"
                className={filterTemp === 'WARM_QUALIFIED' ? 'active' : ''}
                onClick={() => setFilterTemp('WARM_QUALIFIED')}
              >
                ⚡ Qualificados
              </button>
              <button
                type="button"
                className={filterTemp === 'NURTURE_STARTER' ? 'active' : ''}
                onClick={() => setFilterTemp('NURTURE_STARTER')}
              >
                🌱 Nutrição (&lt; R$ 5k)
              </button>
            </div>

            <button
              type="button"
              className="btn-ghost"
              onClick={() => exportLeadsToCsv(filteredLeads)}
            >
              <Download size={16} /> Exportar Planilha CSV
            </button>
          </div>

          <div className="leads-cards-list">
            {filteredLeads.map((lead) => {
              const badge = TEMP_BADGES[lead.result.temperature];
              return (
                <article key={lead.id} className="lead-crm-card">
                  <div className="lead-card-header">
                    <div>
                      <span className={`temp-badge ${badge.className}`}>{badge.label}</span>
                      <span className="score-pill">Score {lead.result.leadScore}/100</span>
                      <span className="utm-pill">Origem: {lead.utmSource || 'direto'}</span>
                    </div>
                    <div className="lead-stage-controls">
                      <select
                        aria-label="Etapa do Funil"
                        value={lead.stage}
                        onChange={(e) => onUpdateStage(lead.id, e.target.value as LeadStage)}
                      >
                        {(Object.keys(STAGE_LABELS) as LeadStage[]).map((st) => (
                          <option key={st} value={st}>
                            {STAGE_LABELS[st]}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        className="icon-danger"
                        title="Remover lead"
                        onClick={() => onDeleteLead(lead.id)}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>

                  <div className="lead-card-grid">
                    <div>
                      <h4>{lead.name}</h4>
                      <p className="lead-meta">
                        {lead.whatsapp} • {lead.email}
                      </p>
                      <p className="lead-meta">
                        {lead.instagramOrSite || 'Sem @ informado'} •{' '}
                        {lead.cityState || 'Brasil'}
                      </p>
                    </div>

                    <div>
                      <strong>Marca Simulada: {lead.concept.brandName}</strong>
                      <p className="lead-meta">
                        {NICHE_CATALOG[lead.input.niche].label} — {lead.concept.heroProductTitle}
                      </p>
                      <p className="lead-meta">
                        Verba declarada: <strong>{BUDGET_LABELS[lead.input.budgetTier].title}</strong>{' '}
                        • Audiência: {lead.input.monthlyReach}/mês
                      </p>
                    </div>

                    <div className="lead-fin-highlight">
                      <span>Lucro Projetado p/ o Lead</span>
                      <strong>
                        {formatCurrencyBRL(lead.result.monthlyNetProfitOwnBrand)}/mês
                      </strong>
                      <small>
                        Lote inicial est.: {formatCurrencyBRL(lead.result.initialInvestmentEstimate)}
                      </small>
                    </div>
                  </div>

                  <div className="lead-card-footer">
                    <span className="playbook-tip">
                      <strong>Ação recomendada:</strong> {lead.result.recommendedNextAction}
                    </span>
                    <a
                      href={buildLeadWhatsAppFollowUp(lead)}
                      target="_blank"
                      rel="noreferrer"
                      className="btn-whatsapp small"
                    >
                      <MessageCircle size={16} /> Abordar no WhatsApp com Script Pronto
                    </a>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {activeTab === 'outbound' && (
        <div className="glass-panel admin-section">
          <h3>Prospecção Ativa Irresistível (Google Maps &amp; Instagram)</h3>
          <p className="section-desc">
            Em vez de mandar mensagem fria tentando vender, gere um{' '}
            <strong>Link do Simulador já com o nome da Clínica/Profissional na embalagem</strong>. A
            taxa de resposta triplica porque a pessoa vê a própria marca pronta na tela!
          </p>

          <div className="outbound-builder-grid">
            <div className="outbound-inputs">
              <div className="field-group">
                <label htmlFor="prospect-name">Nome do Profissional / Decisor</label>
                <input
                  id="prospect-name"
                  type="text"
                  value={prospectName}
                  onChange={(e) => setProspectName(e.target.value)}
                />
              </div>

              <div className="field-group">
                <label htmlFor="prospect-brand">
                  Nome Sugerido para a Marca Própria dele(a)
                </label>
                <input
                  id="prospect-brand"
                  type="text"
                  value={prospectBrand}
                  onChange={(e) => setProspectBrand(e.target.value)}
                />
              </div>

              <div className="field-group">
                <label htmlFor="prospect-niche">Segmento do Prospect</label>
                <select
                  id="prospect-niche"
                  value={prospectNiche}
                  onChange={(e) => setProspectNiche(e.target.value as BrandNicheId)}
                >
                  {(Object.keys(NICHE_CATALOG) as BrandNicheId[]).map((k) => (
                    <option key={k} value={k}>
                      {NICHE_CATALOG[k].label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field-group">
                <label htmlFor="prospect-utm">Tag de Rastreamento (UTM Source)</label>
                <input
                  id="prospect-utm"
                  type="text"
                  value={prospectChannel}
                  onChange={(e) => setProspectChannel(e.target.value)}
                />
              </div>
            </div>

            <div className="outbound-preview-box">
              <div className="url-copy-bar">
                <Link2 size={16} />
                <input type="text" readOnly value={personalizedSimUrl} />
                <button
                  type="button"
                  className="btn-ghost"
                  onClick={() => copyText('url', personalizedSimUrl)}
                >
                  {copiedId === 'url' ? <Check size={15} /> : <Copy size={15} />}
                  {copiedId === 'url' ? 'Copiado!' : 'Copiar Link'}
                </button>
              </div>

              <label>Mensagem Pronta de Alta Conversão (WhatsApp / Direct):</label>
              <textarea rows={9} readOnly value={outboundScript} />

              <button
                type="button"
                className="btn-primary full-width"
                onClick={() => copyText('script', outboundScript)}
              >
                {copiedId === 'script' ? <Check size={17} /> : <Copy size={17} />}
                {copiedId === 'script'
                  ? 'Mensagem Copiada para Área de Transferência!'
                  : 'Copiar Mensagem Completa de Abordagem'}
              </button>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'settings' && (
        <form className="glass-panel admin-section settings-form" onSubmit={handleSaveSettingsSubmit}>
          <h3>Configurações da Sua Operação Comercial</h3>
          <p className="section-desc">
            Personalize o nome da sua empresa, seu WhatsApp de recebimento dos leads VIP e conecte um
            Webhook opcional (Make, Zapier, n8n ou Google Sheets) para automação em tempo real.
          </p>

          <div className="field-row">
            <div className="field-group flex-1">
              <label htmlFor="cfg-agency">Nome da Sua Empresa / Assessoria</label>
              <input
                id="cfg-agency"
                type="text"
                value={draftSettings.agencyName}
                onChange={(e) =>
                  setDraftSettings((p) => ({ ...p, agencyName: e.target.value }))
                }
              />
            </div>
            <div className="field-group flex-1">
              <label htmlFor="cfg-wa">Seu WhatsApp Comercial (com 55 + DDD)</label>
              <input
                id="cfg-wa"
                type="text"
                placeholder="5511999999999"
                value={draftSettings.consultantWhatsapp}
                onChange={(e) =>
                  setDraftSettings((p) => ({ ...p, consultantWhatsapp: e.target.value }))
                }
              />
            </div>
          </div>

          <div className="field-row">
            <div className="field-group flex-1">
              <label htmlFor="cfg-cal">Link de Agendamento (Calendly / Cal.com — Opcional)</label>
              <input
                id="cfg-cal"
                type="url"
                placeholder="https://calendly.com/sua-empresa/diagnostico"
                value={draftSettings.calendarUrl}
                onChange={(e) =>
                  setDraftSettings((p) => ({ ...p, calendarUrl: e.target.value }))
                }
              />
            </div>
            <div className="field-group flex-1">
              <label htmlFor="cfg-webhook">
                Webhook HTTPS (n8n / Make / Zapier / CRM — Opcional)
              </label>
              <input
                id="cfg-webhook"
                type="url"
                placeholder="https://hook.us1.make.com/..."
                value={draftSettings.webhookUrl}
                onChange={(e) =>
                  setDraftSettings((p) => ({ ...p, webhookUrl: e.target.value }))
                }
              />
            </div>
          </div>

          <div className="field-group" style={{ maxWidth: 280 }}>
            <label htmlFor="cfg-pin">PIN de Acesso ao Painel Admin</label>
            <input
              id="cfg-pin"
              type="password"
              value={draftSettings.adminPin}
              onChange={(e) => setDraftSettings((p) => ({ ...p, adminPin: e.target.value }))}
            />
          </div>

          <div className="wizard-footer">
            <button type="submit" className="btn-primary">
              Salvar Configurações
            </button>
            {savedToast && <span className="saved-pill">✓ Configurações salvas com sucesso!</span>}
          </div>
        </form>
      )}
    </div>
  );
};
