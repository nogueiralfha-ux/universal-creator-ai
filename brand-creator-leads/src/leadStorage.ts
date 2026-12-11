import { AgencySettings, CapturedLead, LeadStage } from './types';

const LEADS_STORAGE_KEY = 'brandlab_captured_leads_v1';
const SETTINGS_STORAGE_KEY = 'brandlab_agency_settings_v1';

export const DEFAULT_AGENCY_SETTINGS: AgencySettings = {
  agencyName: import.meta.env.VITE_BRAND_AGENCY_NAME || 'BrandCreator Pro — Assessoria de Marca Própria',
  consultantName: 'Especialista em Marca Própria',
  consultantWhatsapp: import.meta.env.VITE_CONSULTANT_WHATSAPP || '5516997327255',
  calendarUrl: '',
  starterGuideUrl: '',
  webhookUrl: import.meta.env.VITE_LEAD_WEBHOOK_URL || '',
  adminPin: '2026',
};

const SEED_DEMO_LEADS: CapturedLead[] = [
  {
    id: 'demo-lead-1',
    createdAt: new Date(Date.now() - 1000 * 60 * 42).toISOString(),
    name: 'Dra. Camila Nogueira',
    whatsapp: '(11) 99812-4410',
    email: 'contato@clinicanogueiraderm.com.br',
    instagramOrSite: '@dracamilanogueira',
    cityState: 'São Paulo - SP',
    utmSource: 'instagram_ads_estetica',
    stage: 'novo',
    input: {
      niche: 'cosmeticos',
      productId: 'serum_facial',
      profile: 'clinica_profissional',
      monthlyReach: 650,
      expectedConversionPct: 12,
      budgetTier: 'de_15k_a_30k',
      urgency: 'imediato_30d',
      desiredBrandName: 'Nogueira Derm Lab',
      brandStyle: 'luxury_gold',
    },
    concept: {
      brandName: 'Nogueira Derm Lab',
      tagline: 'Alta performance sensorial e sofisticação em cada gota.',
      heroProductTitle: 'Sérum Facial Dermocosmético 30ml',
      heroClaims: ['Ativos Nanoencapsulados', 'Dermatologicamente Testado', 'Fórmula Clean Beauty'],
      targetPositioning: 'Cosméticos & Estética • Posicionamento Luxury Obsidian & Gold',
      primaryColorHsl: 'hsl(42, 78%, 55%)',
      accentColorHsl: 'hsl(36, 85%, 64%)',
      labelBgHsl: 'hsl(225, 18%, 13%)',
      inpiClassHint: 'Classe 03 (INPI) — Cosméticos, perfumaria e dermocosméticos',
      suggestedHandle: '@usenogueiradermlab',
      launchRoadmap: [
        'Semana 1-2: Seleção de fórmula homologada + Registro Classe 03 (INPI)',
        'Semana 3-4: Identidade visual Nogueira Derm Lab e amostra física',
        'Semana 5-7: Produção industrial do 1º lote piloto (150+ un.)',
        'Semana 8: Pré-venda VIP para pacientes da clínica',
      ],
    },
    result: {
      estimatedMonthlyUnits: 78,
      recommendedBatchUnits: 150,
      initialInvestmentEstimate: 4775,
      unitCost: 19.5,
      retailPrice: 119,
      unitGrossProfit: 86,
      ownBrandMarginPct: 73,
      monthlyGrossRevenue: 9282,
      monthlyNetProfitOwnBrand: 6740,
      monthlyProfitIfReseller: 2313,
      monthlyExtraGainVsResale: 4427,
      annualNetProfitOwnBrand: 80880,
      breakEvenUnits: 56,
      paybackMonths: 0.7,
      roi12MonthsPct: 1594,
      leadScore: 99,
      temperature: 'HOT_VIP',
      qualificationReasons: [
        'Orçamento qualificado (De R$ 15.000 a R$ 30.000) compatível com lote piloto real',
        'Canal de distribuição já ativo (Alta Autoridade Prescritora)',
        'Alta urgência: deseja iniciar nos próximos 30 dias',
        'Base/audiência sólida (650 pessoas/mês)',
      ],
      recommendedOfferTitle: 'Sessão Estratégica VIP de Criação de Marca Própria (1-a-1)',
      recommendedNextAction:
        'Abordar no WhatsApp em até 15 min e agendar Reunião de Diagnóstico & Homologação de Fábrica',
    },
  },
  {
    id: 'demo-lead-2',
    createdAt: new Date(Date.now() - 1000 * 60 * 195).toISOString(),
    name: 'Rafael Mendes (Nutri Performance)',
    whatsapp: '(31) 99450-8821',
    email: 'rafael@mendesnutri.com.br',
    instagramOrSite: '@rafaelmendes.nutri',
    cityState: 'Belo Horizonte - MG',
    utmSource: 'outbound_google_maps',
    stage: 'reuniao_agendada',
    input: {
      niche: 'suplementos',
      productId: 'creatina_whey_blend',
      profile: 'influenciador_criador',
      monthlyReach: 1400,
      expectedConversionPct: 7,
      budgetTier: 'de_5k_a_15k',
      urgency: 'curto_60_90d',
      desiredBrandName: 'Kinetix Pro',
      brandStyle: 'bold_performance',
    },
    concept: {
      brandName: 'Kinetix Pro',
      tagline: 'Energia, foco e recuperação no limite máximo do seu corpo.',
      heroProductTitle: 'Creatina Pura / Pré-Treino Performance',
      heroClaims: ['Alta Biodisponibilidade', 'Zero Açúcar & Glúten', 'Matéria-Prima Importada'],
      targetPositioning: 'Suplementos & Saúde • Posicionamento Bold Performance',
      primaryColorHsl: 'hsl(265, 85%, 60%)',
      accentColorHsl: 'hsl(335, 85%, 58%)',
      labelBgHsl: 'hsl(230, 22%, 14%)',
      inpiClassHint: 'Classe 05 (INPI) — Suplementos alimentares e preparações nutracêuticas',
      suggestedHandle: '@usekinetixpro',
      launchRoadmap: [
        'Semana 1-2: Seleção de fórmula GMP + Registro Classe 05 (INPI)',
        'Semana 3-4: Rótulo nutricional IN 75/2020 e identidade Kinetix Pro',
        'Semana 5-7: Produção industrial (200 un.)',
        'Semana 8: Lançamento VIP para pacientes e seguidores',
      ],
    },
    result: {
      estimatedMonthlyUnits: 98,
      recommendedBatchUnits: 200,
      initialInvestmentEstimate: 8400,
      unitCost: 31,
      retailPrice: 139,
      unitGrossProfit: 93,
      ownBrandMarginPct: 67,
      monthlyGrossRevenue: 13622,
      monthlyNetProfitOwnBrand: 9086,
      monthlyProfitIfReseller: 2667,
      monthlyExtraGainVsResale: 6419,
      annualNetProfitOwnBrand: 109032,
      breakEvenUnits: 91,
      paybackMonths: 0.9,
      roi12MonthsPct: 1198,
      leadScore: 80,
      temperature: 'HOT_VIP',
      qualificationReasons: [
        'Orçamento qualificado (De R$ 5.000 a R$ 15.000) compatível com lote piloto real',
        'Canal de distribuição já ativo (Audiência Própria)',
        'Base/audiência sólida (1.400 pessoas/mês)',
      ],
      recommendedOfferTitle: 'Sessão Estratégica VIP de Criação de Marca Própria (1-a-1)',
      recommendedNextAction:
        'Abordar no WhatsApp em até 15 min e agendar Reunião de Diagnóstico & Homologação de Fábrica',
    },
  },
];

export function loadLeads(): CapturedLead[] {
  try {
    const raw = localStorage.getItem(LEADS_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(LEADS_STORAGE_KEY, JSON.stringify(SEED_DEMO_LEADS));
      return SEED_DEMO_LEADS;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : SEED_DEMO_LEADS;
  } catch {
    return SEED_DEMO_LEADS;
  }
}

export function saveLead(lead: CapturedLead): CapturedLead[] {
  const current = loadLeads();
  const updated = [lead, ...current];
  localStorage.setItem(LEADS_STORAGE_KEY, JSON.stringify(updated));
  return updated;
}

export function updateLeadStage(id: string, stage: LeadStage): CapturedLead[] {
  const current = loadLeads().map((item) => (item.id === id ? { ...item, stage } : item));
  localStorage.setItem(LEADS_STORAGE_KEY, JSON.stringify(current));
  return current;
}

export function deleteLeadById(id: string): CapturedLead[] {
  const current = loadLeads().filter((item) => item.id !== id);
  localStorage.setItem(LEADS_STORAGE_KEY, JSON.stringify(current));
  return current;
}

export function loadAgencySettings(): AgencySettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_AGENCY_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AgencySettings>;
    if (
      !parsed.consultantWhatsapp ||
      parsed.consultantWhatsapp === '5511999999999' ||
      parsed.consultantWhatsapp === '16667327255'
    ) {
      parsed.consultantWhatsapp = DEFAULT_AGENCY_SETTINGS.consultantWhatsapp;
    }
    return { ...DEFAULT_AGENCY_SETTINGS, ...parsed };
  } catch {
    return DEFAULT_AGENCY_SETTINGS;
  }
}

export function saveAgencySettings(settings: AgencySettings): void {
  localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
}

export async function dispatchLeadWebhook(lead: CapturedLead, webhookUrl: string): Promise<boolean> {
  if (!webhookUrl || !webhookUrl.startsWith('https://')) return false;
  try {
    await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        event: 'new_private_label_lead',
        timestamp: lead.createdAt,
        lead,
      }),
    });
    return true;
  } catch {
    return false;
  }
}

export function exportLeadsToCsv(leads: CapturedLead[]): void {
  const headers = [
    'Data',
    'Nome',
    'WhatsApp',
    'Email',
    'Instagram_Site',
    'Cidade',
    'Marca_Desejada',
    'Nicho',
    'Orcamento',
    'Score_0_100',
    'Classificacao',
    'Lucro_Mensal_Projetado_BRL',
    'Status_CRM',
    'Origem_UTM',
  ];

  const escapeCsv = (val: string | number) => `"${String(val ?? '').replace(/"/g, '""')}"`;

  const rows = leads.map((l) => [
    new Date(l.createdAt).toLocaleString('pt-BR'),
    l.name,
    l.whatsapp,
    l.email,
    l.instagramOrSite,
    l.cityState,
    l.concept.brandName,
    l.input.niche,
    l.input.budgetTier,
    l.result.leadScore,
    l.result.temperature,
    l.result.monthlyNetProfitOwnBrand,
    l.stage,
    l.utmSource || 'direto',
  ]);

  const csvContent =
    '\uFEFF' + [headers.map(escapeCsv).join(';'), ...rows.map((r) => r.map(escapeCsv).join(';'))].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `leads-marca-propria-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}
