export type BrandNicheId = 'cosmeticos' | 'suplementos' | 'moda' | 'alimentos';

export type AudienceProfileId =
  | 'clinica_profissional'
  | 'lojista_multimarca'
  | 'influenciador_criador'
  | 'empreendedor_novo';

export type BudgetTierId =
  | 'ate_5k'
  | 'de_5k_a_15k'
  | 'de_15k_a_30k'
  | 'acima_30k';

export type LaunchUrgencyId =
  | 'imediato_30d'
  | 'curto_60_90d'
  | 'pesquisando';

export type BrandStyleId =
  | 'clinical_clean'
  | 'luxury_gold'
  | 'organic_botanical'
  | 'bold_performance';

export type LeadTemperature = 'HOT_VIP' | 'WARM_QUALIFIED' | 'NURTURE_STARTER';

export type LeadStage = 'novo' | 'contatado' | 'reuniao_agendada' | 'proposta' | 'fechado';

export interface ProductTemplate {
  id: string;
  name: string;
  niche: BrandNicheId;
  unitCostEstimate: number; // Custo unitário médio fábrica Private Label (R$)
  suggestedRetailPrice: number; // Preço sugerido de venda final (R$)
  resaleAverageMarginPct: number; // Margem típica quando só revende terceiros (%)
  minOrderQty: number; // Lote mínimo típico (unidades)
  packagingCostInitial: number; // Design/rótulo/clichê/registro inicial (R$)
  regulatoryNote: string; // Ex: Notificação ANVISA Grau 1/2, Registro INPI, etc.
  containerShape: 'dropper' | 'jar' | 'tshirt' | 'pouch';
}

export interface SimulationInput {
  niche: BrandNicheId;
  productId: string;
  profile: AudienceProfileId;
  monthlyReach: number; // Clientes ativos / audiência engajada por mês
  expectedConversionPct: number; // % da base que comprará por mês (ex: 6%)
  budgetTier: BudgetTierId;
  urgency: LaunchUrgencyId;
  desiredBrandName: string;
  brandStyle: BrandStyleId;
}

export interface BrandConcept {
  brandName: string;
  tagline: string;
  heroProductTitle: string;
  heroClaims: string[];
  targetPositioning: string;
  primaryColorHsl: string;
  accentColorHsl: string;
  labelBgHsl: string;
  inpiClassHint: string;
  suggestedHandle: string;
  launchRoadmap: string[];
}

export interface ViabilityResult {
  estimatedMonthlyUnits: number;
  recommendedBatchUnits: number;
  initialInvestmentEstimate: number;
  unitCost: number;
  retailPrice: number;
  unitGrossProfit: number;
  ownBrandMarginPct: number;
  monthlyGrossRevenue: number;
  monthlyNetProfitOwnBrand: number;
  monthlyProfitIfReseller: number;
  monthlyExtraGainVsResale: number;
  annualNetProfitOwnBrand: number;
  breakEvenUnits: number;
  paybackMonths: number;
  roi12MonthsPct: number;
  leadScore: number; // 0 a 100
  temperature: LeadTemperature;
  qualificationReasons: string[];
  recommendedOfferTitle: string;
  recommendedNextAction: string;
}

export interface CapturedLead {
  id: string;
  createdAt: string;
  name: string;
  whatsapp: string;
  email: string;
  instagramOrSite: string;
  cityState: string;
  notes?: string;
  utmSource?: string;
  stage: LeadStage;
  input: SimulationInput;
  concept: BrandConcept;
  result: ViabilityResult;
}

export interface AgencySettings {
  agencyName: string;
  consultantName: string;
  consultantWhatsapp: string;
  calendarUrl: string;
  starterGuideUrl: string;
  webhookUrl: string;
  adminPin: string;
}
