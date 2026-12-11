import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Download,
  Lock,
  MessageCircle,
  Sparkles,
  TrendingUp,
  ShieldCheck,
  Printer,
  Calendar,
} from 'lucide-react';
import {
  BUDGET_LABELS,
  calculateViabilityAndScore,
  formatCurrencyBRL,
  generateBrandConcept,
  getProductsByNiche,
  NICHE_CATALOG,
  PRODUCT_TEMPLATES,
  PROFILE_LABELS,
  STYLE_PALETTES,
  URGENCY_LABELS,
} from '../brandEngine';
import {
  AgencySettings,
  AudienceProfileId,
  BrandNicheId,
  BrandStyleId,
  BudgetTierId,
  CapturedLead,
  LaunchUrgencyId,
  SimulationInput,
} from '../types';
import { BrandMockupPreview } from './BrandMockupPreview';

interface SimulatorViewProps {
  settings: AgencySettings;
  onLeadCaptured: (lead: CapturedLead) => void;
  prefilledBrandName?: string;
  prefilledNiche?: BrandNicheId;
  utmSource?: string;
}

export const SimulatorView: React.FC<SimulatorViewProps> = ({
  settings,
  onLeadCaptured,
  prefilledBrandName = '',
  prefilledNiche = 'cosmeticos',
  utmSource,
}) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [input, setInput] = useState<SimulationInput>({
    niche: prefilledNiche,
    productId: getProductsByNiche(prefilledNiche)[0].id,
    profile: 'clinica_profissional',
    monthlyReach: 500,
    expectedConversionPct: 10,
    budgetTier: 'de_5k_a_15k',
    urgency: 'imediato_30d',
    desiredBrandName: prefilledBrandName,
    brandStyle: 'luxury_gold',
  });

  const [leadForm, setLeadForm] = useState({
    name: '',
    whatsapp: '',
    email: '',
    instagramOrSite: '',
    cityState: '',
  });

  const [unlockedLead, setUnlockedLead] = useState<CapturedLead | null>(null);
  const [formError, setFormError] = useState<string>('');

  const availableProducts = useMemo(() => getProductsByNiche(input.niche), [input.niche]);
  const currentProduct = useMemo(
    () => PRODUCT_TEMPLATES.find((p) => p.id === input.productId) || availableProducts[0],
    [input.productId, availableProducts]
  );

  const concept = useMemo(() => generateBrandConcept(input), [input]);
  const result = useMemo(() => calculateViabilityAndScore(input), [input]);

  const handleNicheChange = (niche: BrandNicheId) => {
    const firstProd = getProductsByNiche(niche)[0];
    setInput((prev) => ({
      ...prev,
      niche,
      productId: firstProd.id,
    }));
  };

  const handleSuggestName = () => {
    const suggestions = NICHE_CATALOG[input.niche].defaultNames;
    const next =
      suggestions[(suggestions.indexOf(input.desiredBrandName) + 1) % suggestions.length];
    setInput((prev) => ({ ...prev, desiredBrandName: next }));
  };

  const handleUnlockReport = (e: React.FormEvent) => {
    e.preventDefault();
    if (leadForm.name.trim().length < 2) {
      setFormError('Por favor, informe seu nome completo.');
      return;
    }
    const digits = leadForm.whatsapp.replace(/\D/g, '');
    if (digits.length < 10) {
      setFormError('Informe um WhatsApp válido com DDD para receber seu Dossiê.');
      return;
    }
    if (!leadForm.email.includes('@')) {
      setFormError('Informe um e-mail válido.');
      return;
    }

    setFormError('');
    const newLead: CapturedLead = {
      id: `lead-${Date.now()}`,
      createdAt: new Date().toISOString(),
      name: leadForm.name.trim(),
      whatsapp: leadForm.whatsapp.trim(),
      email: leadForm.email.trim(),
      instagramOrSite: leadForm.instagramOrSite.trim(),
      cityState: leadForm.cityState.trim(),
      utmSource: utmSource || 'simulador_organico',
      stage: 'novo',
      input,
      concept,
      result,
    };

    onLeadCaptured(newLead);
    setUnlockedLead(newLead);
  };

  const buildConsultantWhatsAppUrl = () => {
    const rawDigits = settings.consultantWhatsapp.replace(/\D/g, '');
    const cleanPhone = rawDigits.length <= 11 && !rawDigits.startsWith('55') ? `55${rawDigits}` : rawDigits;
    const text = encodeURIComponent(
      `Olá! Acabei de gerar o Dossiê da minha marca própria *${concept.brandName}* (${NICHE_CATALOG[input.niche].label}).\n` +
        `• Produto: ${concept.heroProductTitle}\n` +
        `• Lucro mensal projetado: ${formatCurrencyBRL(result.monthlyNetProfitOwnBrand)}\n` +
        `• Faixa de investimento: ${BUDGET_LABELS[input.budgetTier].title}\n` +
        `Quero agendar minha análise de viabilidade!`
    );
    return `https://wa.me/${cleanPhone}?text=${text}`;
  };

  return (
    <div className="simulator-wrapper">
      {/* HERO HEADER */}
      <section className="hero-banner no-print">
        <div className="hero-pill">
          <Sparkles size={15} />
          <span>SIMULADOR OFICIAL DE VIABILIDADE &amp; CONCEITO DE MARCA PRÓPRIA</span>
        </div>
        <h1>
          Descubra em 60 segundos quanto você lucraria tendo a{' '}
          <span className="gradient-text">Sua Própria Marca</span>
        </h1>
        <p className="hero-subtitle">
          Pare de construir a marca de terceiros com margens baixas. Simule o lote mínimo, compare o
          lucro real, visualize sua embalagem e receba o roteiro industrial completo.
        </p>

        <div className="trust-metrics">
          <div>
            <strong>65% a 78%</strong>
            <span>Margem média em Marca Própria</span>
          </div>
          <div>
            <strong>100% Homologado</strong>
            <span>Fábricas certificadas ANVISA / ABNT</span>
          </div>
          <div>
            <strong>Lote Piloto Acessível</strong>
            <span>Valide sem precisar montar fábrica</span>
          </div>
        </div>
      </section>

      {/* MAIN GRID: LEFT WIZARD / RIGHT LIVE MOCKUP */}
      <div className="simulator-grid no-print">
        <div className="glass-panel wizard-card">
          <div className="step-tabs">
            <button
              type="button"
              className={step === 1 ? 'active' : ''}
              onClick={() => setStep(1)}
            >
              <span>1</span> Nicho &amp; Identidade
            </button>
            <button
              type="button"
              className={step === 2 ? 'active' : ''}
              onClick={() => setStep(2)}
            >
              <span>2</span> Público &amp; Investimento
            </button>
            <button
              type="button"
              className={step === 3 ? 'active' : ''}
              onClick={() => setStep(3)}
            >
              <span>3</span> Dossiê &amp; Lucro
            </button>
          </div>

          {step === 1 && (
            <div className="wizard-step-body">
              <h3>1. Qual linha de Marca Própria você deseja lançar?</h3>
              <div className="niche-grid">
                {(Object.keys(NICHE_CATALOG) as BrandNicheId[]).map((nicheKey) => {
                  const item = NICHE_CATALOG[nicheKey];
                  return (
                    <button
                      key={nicheKey}
                      type="button"
                      className={`choice-card ${input.niche === nicheKey ? 'selected' : ''}`}
                      onClick={() => handleNicheChange(nicheKey)}
                    >
                      <strong>{item.label}</strong>
                      <small>{item.subtitle}</small>
                    </button>
                  );
                })}
              </div>

              <div className="field-group">
                <label htmlFor="product-select">Produto Carro-Chefe para o 1º Lote</label>
                <select
                  id="product-select"
                  value={input.productId}
                  onChange={(e) => setInput((p) => ({ ...p, productId: e.target.value }))}
                >
                  {availableProducts.map((prod) => (
                    <option key={prod.id} value={prod.id}>
                      {prod.name} — Venda sugerida: R$ {prod.suggestedRetailPrice}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field-row">
                <div className="field-group flex-1">
                  <label htmlFor="brand-name-input">
                    Nome da sua futura marca (ou seu nome/clínica)
                  </label>
                  <div className="input-with-btn">
                    <input
                      id="brand-name-input"
                      type="text"
                      placeholder="Ex: Lumière Skin, Dra. Ana Derm..."
                      value={input.desiredBrandName}
                      onChange={(e) =>
                        setInput((p) => ({ ...p, desiredBrandName: e.target.value }))
                      }
                    />
                    <button type="button" className="btn-ghost" onClick={handleSuggestName}>
                      <Sparkles size={15} /> Sugerir com IA
                    </button>
                  </div>
                </div>
              </div>

              <div className="field-group">
                <label>Estilo Visual da Embalagem</label>
                <div className="style-chips">
                  {(Object.keys(STYLE_PALETTES) as BrandStyleId[]).map((st) => (
                    <button
                      key={st}
                      type="button"
                      className={`style-chip ${input.brandStyle === st ? 'selected' : ''}`}
                      onClick={() => setInput((p) => ({ ...p, brandStyle: st }))}
                    >
                      <span
                        className="color-dot"
                        style={{ background: STYLE_PALETTES[st].primaryHsl }}
                      />
                      {STYLE_PALETTES[st].label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="wizard-footer">
                <button type="button" className="btn-primary" onClick={() => setStep(2)}>
                  Avançar para Potencial de Vendas <ArrowRight size={18} />
                </button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="wizard-step-body">
              <h3>2. Seu Perfil Atual &amp; Capacidade de Lançamento</h3>

              <div className="field-group">
                <label>Qual opção melhor descreve seu momento atual?</label>
                <div className="stack-choices">
                  {(Object.keys(PROFILE_LABELS) as AudienceProfileId[]).map((profKey) => (
                    <button
                      key={profKey}
                      type="button"
                      className={`choice-row ${input.profile === profKey ? 'selected' : ''}`}
                      onClick={() => setInput((p) => ({ ...p, profile: profKey }))}
                    >
                      <span>{PROFILE_LABELS[profKey].title}</span>
                      <em className="mini-tag">{PROFILE_LABELS[profKey].badge}</em>
                    </button>
                  ))}
                </div>
              </div>

              <div className="slider-box">
                <div className="slider-header">
                  <label htmlFor="reach-slider">
                    Clientes atendidos ou seguidores engajados por mês:
                  </label>
                  <strong>{input.monthlyReach.toLocaleString('pt-BR')} pessoas/mês</strong>
                </div>
                <input
                  id="reach-slider"
                  type="range"
                  min={100}
                  max={5000}
                  step={50}
                  value={input.monthlyReach}
                  onChange={(e) =>
                    setInput((p) => ({ ...p, monthlyReach: Number(e.target.value) }))
                  }
                />
                <div className="slider-hint">
                  Estimando conversão conservadora de{' '}
                  <strong>{input.expectedConversionPct}%</strong> ={' '}
                  <strong>{result.estimatedMonthlyUnits} unidades vendidas/mês</strong>.
                </div>
              </div>

              <div className="field-group">
                <label>Capital disponível para investir no 1º lote da sua marca:</label>
                <div className="niche-grid">
                  {(Object.keys(BUDGET_LABELS) as BudgetTierId[]).map((bKey) => (
                    <button
                      key={bKey}
                      type="button"
                      className={`choice-card ${input.budgetTier === bKey ? 'selected' : ''}`}
                      onClick={() => setInput((p) => ({ ...p, budgetTier: bKey }))}
                    >
                      <strong>{BUDGET_LABELS[bKey].title}</strong>
                      <small>{BUDGET_LABELS[bKey].subtitle}</small>
                    </button>
                  ))}
                </div>
              </div>

              <div className="field-group">
                <label htmlFor="urgency-select">Prazo desejado para colocar a marca na rua:</label>
                <select
                  id="urgency-select"
                  value={input.urgency}
                  onChange={(e) =>
                    setInput((p) => ({ ...p, urgency: e.target.value as LaunchUrgencyId }))
                  }
                >
                  {(Object.keys(URGENCY_LABELS) as LaunchUrgencyId[]).map((uKey) => (
                    <option key={uKey} value={uKey}>
                      {URGENCY_LABELS[uKey].title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="wizard-footer split">
                <button type="button" className="btn-ghost" onClick={() => setStep(1)}>
                  Voltar
                </button>
                <button type="button" className="btn-primary" onClick={() => setStep(3)}>
                  Calcular Meu Lucro &amp; Gerar Dossiê <TrendingUp size={18} />
                </button>
              </div>
            </div>
          )}

          {step === 3 && !unlockedLead && (
            <div className="wizard-step-body">
              <div className="teaser-alert">
                <Sparkles size={20} />
                <div>
                  <strong>Simulação Concluída para {concept.brandName}!</strong>
                  <p>
                    Você está deixando cerca de{' '}
                    <strong>{formatCurrencyBRL(result.monthlyExtraGainVsResale)}/mês</strong> na
                    mesa ao não ter sua própria linha.
                  </p>
                </div>
              </div>

              <div className="kpi-teaser-row">
                <div className="kpi-mini">
                  <span>Faturamento Mensal Est.</span>
                  <strong>{formatCurrencyBRL(result.monthlyGrossRevenue)}</strong>
                </div>
                <div className="kpi-mini highlight">
                  <span>Lucro Líquido Marca Própria</span>
                  <strong>{formatCurrencyBRL(result.monthlyNetProfitOwnBrand)}/mês</strong>
                </div>
                <div className="kpi-mini locked">
                  <span>Custo Unitário Fábrica &amp; Lote</span>
                  <strong>
                    <Lock size={14} /> Desbloquear Dossiê
                  </strong>
                </div>
              </div>

              <form className="lead-capture-form" onSubmit={handleUnlockReport}>
                <h4>
                  <Lock size={17} /> Para onde enviamos seu Dossiê Completo de Viabilidade + PDF da
                  Marca?
                </h4>
                <p className="form-sub">
                  Desbloqueie gratuitamente: custo exato de fabricação, lote mínimo industrial,
                  classe no INPI/ANVISA e cronograma de 8 semanas.
                </p>

                {formError && <div className="form-error">{formError}</div>}

                <div className="field-row">
                  <div className="field-group flex-1">
                    <label htmlFor="lead-name">Seu Nome *</label>
                    <input
                      id="lead-name"
                      type="text"
                      required
                      placeholder="Ex: Dra. Juliana Costa"
                      value={leadForm.name}
                      onChange={(e) => setLeadForm((p) => ({ ...p, name: e.target.value }))}
                    />
                  </div>
                  <div className="field-group flex-1">
                    <label htmlFor="lead-whatsapp">WhatsApp com DDD *</label>
                    <input
                      id="lead-whatsapp"
                      type="tel"
                      required
                      placeholder="(11) 99999-9999"
                      value={leadForm.whatsapp}
                      onChange={(e) => setLeadForm((p) => ({ ...p, whatsapp: e.target.value }))}
                    />
                  </div>
                </div>

                <div className="field-row">
                  <div className="field-group flex-1">
                    <label htmlFor="lead-email">Seu Melhor E-mail *</label>
                    <input
                      id="lead-email"
                      type="email"
                      required
                      placeholder="voce@empresa.com.br"
                      value={leadForm.email}
                      onChange={(e) => setLeadForm((p) => ({ ...p, email: e.target.value }))}
                    />
                  </div>
                  <div className="field-group flex-1">
                    <label htmlFor="lead-insta">Instagram ou Site Profissional</label>
                    <input
                      id="lead-insta"
                      type="text"
                      placeholder="@seuinstagram"
                      value={leadForm.instagramOrSite}
                      onChange={(e) =>
                        setLeadForm((p) => ({ ...p, instagramOrSite: e.target.value }))
                      }
                    />
                  </div>
                </div>

                <div className="field-group">
                  <label htmlFor="lead-city">Cidade / UF</label>
                  <input
                    id="lead-city"
                    type="text"
                    placeholder="Ex: Curitiba - PR"
                    value={leadForm.cityState}
                    onChange={(e) => setLeadForm((p) => ({ ...p, cityState: e.target.value }))}
                  />
                </div>

                <button type="submit" className="btn-primary full-width pulse-cta">
                  Liberar Dossiê Completo + Prévia da Minha Marca <ArrowRight size={18} />
                </button>
                <small className="lgpd-note">
                  <ShieldCheck size={14} /> Seus dados estão protegidos e a ideia da sua marca é
                  100% confidencial.
                </small>
              </form>
            </div>
          )}

          {step === 3 && unlockedLead && (
            <div className="wizard-step-body unlocked-dossier">
              <div className="unlocked-header">
                <CheckCircle2 size={24} className="success-icon" />
                <div>
                  <h3>Dossiê Oficial Desbloqueado: {concept.brandName}</h3>
                  <span>
                    Índice de Viabilidade do Projeto: <strong>{result.leadScore}/100</strong> •{' '}
                    {concept.inpiClassHint}
                  </span>
                </div>
              </div>

              <div className="financial-comparison-grid">
                <div className="fin-box muted">
                  <span>Revendendo Terceiros</span>
                  <strong>{formatCurrencyBRL(result.monthlyProfitIfReseller)}/mês</strong>
                  <small>Margem comprimida (~{currentProduct.resaleAverageMarginPct}%)</small>
                </div>
                <div className="fin-box winner">
                  <span>Com a Marca {concept.brandName}</span>
                  <strong>{formatCurrencyBRL(result.monthlyNetProfitOwnBrand)}/mês</strong>
                  <small>
                    Margem líquida est. {result.ownBrandMarginPct}% (+
                    {formatCurrencyBRL(result.annualNetProfitOwnBrand)}/ano)
                  </small>
                </div>
              </div>

              <div className="unit-economics-bar">
                <div>
                  <span>Custo Fábrica Est.</span>
                  <strong>R$ {result.unitCost.toFixed(2)}/un</strong>
                </div>
                <div>
                  <span>Venda Sugerida</span>
                  <strong>R$ {result.retailPrice.toFixed(2)}/un</strong>
                </div>
                <div>
                  <span>1º Lote Recomendado</span>
                  <strong>{result.recommendedBatchUnits} unidades</strong>
                </div>
                <div>
                  <span>Ponto de Equilíbrio</span>
                  <strong>Apenas {result.breakEvenUnits} un. vendidas</strong>
                </div>
              </div>

              <div className="regulatory-box">
                <strong>Rota Regulatória &amp; Industrial:</strong> {currentProduct.regulatoryNote}
              </div>

              <div className="roadmap-list">
                <h4>Cronograma Prático de Lançamento (8 Semanas)</h4>
                {concept.launchRoadmap.map((item) => (
                  <div key={item} className="roadmap-item">
                    <Award size={16} />
                    <span>{item}</span>
                  </div>
                ))}
              </div>

              {/* DYNAMIC CTA BASED ON LEAD SCORE (SEPARATES VIP >= 5K FROM STARTERS < 5K) */}
              {result.temperature !== 'NURTURE_STARTER' ? (
                <div className="vip-next-step-card">
                  <span className="vip-pill">PROJETO PRÉ-APROVADO PARA ASSESSORIA</span>
                  <h4>{result.recommendedOfferTitle}</h4>
                  <p>
                    Seu perfil e faixa de investimento ({BUDGET_LABELS[input.budgetTier].title})
                    qualificam sua marca <strong>{concept.brandName}</strong> para homologação
                    direta com nossas indústrias parceiras certificadas.
                  </p>
                  <div className="cta-row">
                    <a
                      href={buildConsultantWhatsAppUrl()}
                      target="_blank"
                      rel="noreferrer"
                      className="btn-whatsapp"
                    >
                      <MessageCircle size={18} /> Falar com Especialista &amp; Cotar 1º Lote
                    </a>
                    {settings.calendarUrl && (
                      <a
                        href={settings.calendarUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="btn-secondary"
                      >
                        <Calendar size={17} /> Agendar Reunião Online
                      </a>
                    )}
                    <button
                      type="button"
                      className="btn-ghost"
                      onClick={() => window.print()}
                    >
                      <Printer size={17} /> Baixar Dossiê em PDF
                    </button>
                  </div>
                </div>
              ) : (
                <div className="starter-next-step-card">
                  <span className="starter-pill">PLANO DE PREPARAÇÃO INICIAL</span>
                  <h4>Como Viabilizar Seu 1º Lote com Segurança</h4>
                  <p>
                    Para lançar com estrutura industrial completa e registro seguro, o lote piloto
                    ideal parte de <strong>{formatCurrencyBRL(result.initialInvestmentEstimate)}</strong>.
                    Baixe seu Dossiê em PDF para planejar sua pré-venda ou fale conosco para conhecer
                    as opções de lote compartilhado/entrada.
                  </p>
                  <div className="cta-row">
                    <button
                      type="button"
                      className="btn-primary"
                      onClick={() => window.print()}
                    >
                      <Download size={17} /> Salvar Meu Dossiê Completo (PDF)
                    </button>
                    <a
                      href={buildConsultantWhatsAppUrl()}
                      target="_blank"
                      rel="noreferrer"
                      className="btn-ghost"
                    >
                      <MessageCircle size={17} /> Tirar Dúvidas no WhatsApp
                    </a>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* LIVE MOCKUP STICKY PANEL */}
        <aside className="glass-panel preview-sidebar">
          <BrandMockupPreview
            concept={concept}
            product={currentProduct}
            styleId={input.brandStyle}
          />
          <div className="preview-metrics-strip">
            <div>
              <span>Margem Própria</span>
              <strong>{result.ownBrandMarginPct}%</strong>
            </div>
            <div>
              <span>Payback Est.</span>
              <strong>{result.paybackMonths} meses</strong>
            </div>
            <div>
              <span>Ganho Anual Est.</span>
              <strong>{formatCurrencyBRL(result.annualNetProfitOwnBrand)}</strong>
            </div>
          </div>
        </aside>
      </div>

      {/* PRINTABLE PDF DOSSIER (ONLY SHOWN ON PRINT / SAVE AS PDF) */}
      {unlockedLead && (
        <section className="print-dossier-only">
          <div className="print-header">
            <h1>DOSSIÊ DE VIABILIDADE DE MARCA PRÓPRIA — {concept.brandName.toUpperCase()}</h1>
            <p>
              Preparado para: <strong>{unlockedLead.name}</strong> • Data:{' '}
              {new Date(unlockedLead.createdAt).toLocaleDateString('pt-BR')} • Emitido por{' '}
              {settings.agencyName}
            </p>
          </div>

          <div className="print-section">
            <h2>1. Posicionamento &amp; Produto Carro-Chefe</h2>
            <p>
              <strong>Marca:</strong> {concept.brandName} ({concept.suggestedHandle})
            </p>
            <p>
              <strong>Slogan Sugerido:</strong> “{concept.tagline}”
            </p>
            <p>
              <strong>Produto Inicial:</strong> {currentProduct.name}
            </p>
            <p>
              <strong>Enquadramento &amp; Registro:</strong> {concept.inpiClassHint} |{' '}
              {currentProduct.regulatoryNote}
            </p>
          </div>

          <div className="print-section">
            <h2>2. Projeção Financeira &amp; Retorno sobre Investimento (ROI)</h2>
            <ul>
              <li>
                <strong>Demanda Estimada na Base Atual:</strong> {result.estimatedMonthlyUnits}{' '}
                unidades/mês
              </li>
              <li>
                <strong>Custo Unitário Industrial Estimado:</strong> R$ {result.unitCost.toFixed(2)}{' '}
                | <strong>Preço de Venda Sugerido:</strong> R$ {result.retailPrice.toFixed(2)}
              </li>
              <li>
                <strong>1º Lote Recomendado:</strong> {result.recommendedBatchUnits} unidades
                (Investimento inicial estimado: {formatCurrencyBRL(result.initialInvestmentEstimate)}{' '}
                incluindo embalagem/setup)
              </li>
              <li>
                <strong>Ponto de Equilíbrio:</strong> Apenas {result.breakEvenUnits} unidades
                vendidas pagam todo o investimento inicial.
              </li>
              <li>
                <strong>Lucro Líquido Mensal Projetado:</strong>{' '}
                {formatCurrencyBRL(result.monthlyNetProfitOwnBrand)}/mês (
                {formatCurrencyBRL(result.annualNetProfitOwnBrand)} em 12 meses)
              </li>
            </ul>
          </div>

          <div className="print-section">
            <h2>3. Roteiro de Execução em 8 Semanas</h2>
            <ol>
              {concept.launchRoadmap.map((stepItem) => (
                <li key={stepItem}>{stepItem}</li>
              ))}
            </ol>
          </div>

          <div className="print-footer">
            <p>
              Próximo passo: Entre em contato com {settings.agencyName} pelo WhatsApp{' '}
              {settings.consultantWhatsapp} para cotação industrial oficial e amostras físicas.
            </p>
          </div>
        </section>
      )}
    </div>
  );
};
