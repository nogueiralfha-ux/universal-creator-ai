import {
  AudienceProfileId,
  BrandConcept,
  BrandNicheId,
  BrandStyleId,
  BudgetTierId,
  LaunchUrgencyId,
  ProductTemplate,
  SimulationInput,
  ViabilityResult,
} from './types';

export const NICHE_CATALOG: Record<
  BrandNicheId,
  {
    label: string;
    subtitle: string;
    inpiClass: string;
    defaultNames: string[];
    taglines: Record<BrandStyleId, string>;
    claimsPool: string[];
  }
> = {
  cosmeticos: {
    label: 'Cosméticos & Estética',
    subtitle: 'Skincare, Capilar Profissional, Barbearia e Home-Care para Clínicas',
    inpiClass: 'Classe 03 (INPI) — Cosméticos, perfumaria e dermocosméticos',
    defaultNames: ['Aurea Derm', 'Lumière Skin', 'VittaGlow Lab', 'Nobre Fio Pro'],
    taglines: {
      clinical_clean: 'Ciência dermatológica de alta precisão para resultados visíveis.',
      luxury_gold: 'Alta performance sensorial e sofisticação em cada gota.',
      organic_botanical: 'Ativos botânicos puros em equilíbrio com a sua pele.',
      bold_performance: 'Tratamento intensivo profissional no seu ritual diário.',
    },
    claimsPool: ['Ativos Nanoencapsulados', 'Dermatologicamente Testado', 'Fórmula Clean Beauty'],
  },
  suplementos: {
    label: 'Suplementos & Saúde',
    subtitle: 'Vitaminas, Whey/Performance, Colágeno, Longevidade e Nutracêuticos',
    inpiClass: 'Classe 05 (INPI) — Suplementos alimentares e preparações nutracêuticas',
    defaultNames: ['BioVitta Pure', 'Kinetix Lab', 'Essentia Nutri', 'PrimeCore'],
    taglines: {
      clinical_clean: 'Biodisponibilidade máxima prescrita por quem entende de saúde.',
      luxury_gold: 'Nutrição celular premium para longevidade e alta performance.',
      organic_botanical: 'Nutrientes limpos, zero artificiais e absorção inteligente.',
      bold_performance: 'Energia, foco e recuperação no limite máximo do seu corpo.',
    },
    claimsPool: ['Alta Biodisponibilidade', 'Zero Açúcar & Glúten', 'Matéria-Prima Importada'],
  },
  moda: {
    label: 'Moda & Vestuário',
    subtitle: 'Fitness/Athleisure, Streetwear, Alfaiataria Básica e Jalecos/Uniformes Premium',
    inpiClass: 'Classe 25 (INPI) — Vestuário, calçados e chapelaria',
    defaultNames: ['Vértice Wear', 'Kora Studio', 'Monolith Co.', 'Aura Athleisure'],
    taglines: {
      clinical_clean: 'Design minimalista, corte preciso e tecnologia têxtil.',
      luxury_gold: 'Peças atemporais com acabamento de alta alfaiataria.',
      organic_botanical: 'Fibras sustentáveis e conforto natural para o dia a dia.',
      bold_performance: 'Modelagem anatômica criada para movimento e presença.',
    },
    claimsPool: ['Tecido Tecnológico UV50+', 'Modelagem Autoral', 'Alta Durabilidade'],
  },
  alimentos: {
    label: 'Alimentos & Bebidas',
    subtitle: 'Cafés Especiais, Chocolates Funcionais, Chás/Shots, Molhos e Snacks Saudáveis',
    inpiClass: 'Classes 29/30/32 (INPI) — Cafés especiais, alimentos funcionais e bebidas',
    defaultNames: ['Origem Reserva', 'Alquimia Café', 'PuroGrão Co.', 'Néctar Vivo'],
    taglines: {
      clinical_clean: 'Ingredientes selecionados com rastreabilidade e pureza.',
      luxury_gold: 'Torra e blend exclusivos para paladares exigentes.',
      organic_botanical: 'Da origem artesanal direto para o seu melhor momento.',
      bold_performance: 'Sabor marcante com energia funcional de verdade.',
    },
    claimsPool: ['Lote Selecionado 85+ Pts', '100% Ingredientes Naturais', 'Torra / Produção Artesanal'],
  },
};

export const PRODUCT_TEMPLATES: ProductTemplate[] = [
  // Cosméticos
  {
    id: 'serum_facial',
    name: 'Sérum Facial Dermocosmético 30ml (Vitamina C / Ácido Hialurônico)',
    niche: 'cosmeticos',
    unitCostEstimate: 19.5,
    suggestedRetailPrice: 119.0,
    resaleAverageMarginPct: 28,
    minOrderQty: 150,
    packagingCostInitial: 1850,
    regulatoryNote: 'ANVISA Grau 1/2 simplificado via fábrica terceirizada homologada',
    containerShape: 'dropper',
  },
  {
    id: 'kit_capilar_pro',
    name: 'Linha Capilar Home-Care Salão/Clínica (Shampoo + Máscara 300ml)',
    niche: 'cosmeticos',
    unitCostEstimate: 28.0,
    suggestedRetailPrice: 149.0,
    resaleAverageMarginPct: 30,
    minOrderQty: 150,
    packagingCostInitial: 2100,
    regulatoryNote: 'Fórmula base homologada ANVISA com personalização de fragrância e rótulo',
    containerShape: 'dropper',
  },
  // Suplementos
  {
    id: 'colageno_vitamina',
    name: 'Nutracêutico em Cápsulas / Colágeno Verisol (60 doses)',
    niche: 'suplementos',
    unitCostEstimate: 24.0,
    suggestedRetailPrice: 129.0,
    resaleAverageMarginPct: 25,
    minOrderQty: 200,
    packagingCostInitial: 1900,
    regulatoryNote: 'Dispensado de registro RDC 240/2018 ANVISA com laudo da indústria',
    containerShape: 'jar',
  },
  {
    id: 'creatina_whey_blend',
    name: 'Creatina Pura / Pré-Treino Performance (Pote 300g)',
    niche: 'suplementos',
    unitCostEstimate: 31.0,
    suggestedRetailPrice: 139.0,
    resaleAverageMarginPct: 22,
    minOrderQty: 200,
    packagingCostInitial: 2200,
    regulatoryNote: 'Produção em planta GMP com rotulagem nutricional IN 75/2020',
    containerShape: 'jar',
  },
  // Moda
  {
    id: 'moda_fitness_set',
    name: 'Conjunto Fitness / Athleisure Premium ( Poliamida Tecnológica )',
    niche: 'moda',
    unitCostEstimate: 54.0,
    suggestedRetailPrice: 219.0,
    resaleAverageMarginPct: 35,
    minOrderQty: 100,
    packagingCostInitial: 1500,
    regulatoryNote: 'Etiqueta interna CNPJ/Marca própria + Tag personalizada e registro Classe 25',
    containerShape: 'tshirt',
  },
  {
    id: 'camisetas_oversized',
    name: 'Linha T-Shirt / Streetwear Algodão Pima ou Egípcio',
    niche: 'moda',
    unitCostEstimate: 39.0,
    suggestedRetailPrice: 159.0,
    resaleAverageMarginPct: 35,
    minOrderQty: 120,
    packagingCostInitial: 1350,
    regulatoryNote: 'Private Label têxtil com etiqueta bordada, estampa autoral e embalagem zip',
    containerShape: 'tshirt',
  },
  // Alimentos
  {
    id: 'cafe_especial_250g',
    name: 'Café Especial Microlote Torrado (Embalagem Valvulada 250g)',
    niche: 'alimentos',
    unitCostEstimate: 17.5,
    suggestedRetailPrice: 64.0,
    resaleAverageMarginPct: 26,
    minOrderQty: 200,
    packagingCostInitial: 1600,
    regulatoryNote: 'Torrefação homologada MAPA/Vigilância com embalagem stand-up pouch',
    containerShape: 'pouch',
  },
  {
    id: 'shot_matinal_funcional',
    name: 'Blend Funcional / Chá Solúvel & Superfoods (Lata/Pouch 200g)',
    niche: 'alimentos',
    unitCostEstimate: 22.0,
    suggestedRetailPrice: 97.0,
    resaleAverageMarginPct: 28,
    minOrderQty: 180,
    packagingCostInitial: 1800,
    regulatoryNote: 'Indústria alimentícia com tabela nutricional pronta para marca própria',
    containerShape: 'pouch',
  },
];

export const PROFILE_LABELS: Record<AudienceProfileId, { title: string; badge: string; scoreBonus: number }> = {
  clinica_profissional: {
    title: 'Profissional da Área / Clínica / Salão / Consultório',
    badge: 'Alta Autoridade Prescritora',
    scoreBonus: 24,
  },
  lojista_multimarca: {
    title: 'Lojista / E-commerce / Distribuidor Multimarca',
    badge: 'Canal de Venda Ativo',
    scoreBonus: 22,
  },
  influenciador_criador: {
    title: 'Influenciador / Especialista com Audiência Digital',
    badge: 'Audiência Própria',
    scoreBonus: 20,
  },
  empreendedor_novo: {
    title: 'Empreendedor / Investidor criando marca do zero',
    badge: 'Novo Negócio',
    scoreBonus: 12,
  },
};

export const BUDGET_LABELS: Record<
  BudgetTierId,
  { title: string; subtitle: string; maxBudgetValue: number; scorePoints: number }
> = {
  ate_5k: {
    title: 'Até R$ 5.000',
    subtitle: 'Fase inicial / validação enxuta',
    maxBudgetValue: 4500,
    scorePoints: 10,
  },
  de_5k_a_15k: {
    title: 'De R$ 5.000 a R$ 15.000',
    subtitle: 'Lote piloto completo com identidade profissional',
    maxBudgetValue: 15000,
    scorePoints: 36, // Qualifica dentro da faixa mínima ideal definida pelo usuário!
  },
  de_15k_a_30k: {
    title: 'De R$ 15.000 a R$ 30.000',
    subtitle: 'Mix de produtos + lançamento estruturado',
    maxBudgetValue: 30000,
    scorePoints: 45,
  },
  acima_30k: {
    title: 'Acima de R$ 30.000',
    subtitle: 'Linha completa exclusiva e escala acelerada',
    maxBudgetValue: 60000,
    scorePoints: 50,
  },
};

export const URGENCY_LABELS: Record<LaunchUrgencyId, { title: string; scorePoints: number }> = {
  imediato_30d: {
    title: 'Quero iniciar nos próximos 30 dias',
    scorePoints: 20,
  },
  curto_60_90d: {
    title: 'Planejando para 60 a 90 dias',
    scorePoints: 14,
  },
  pesquisando: {
    title: 'Apenas pesquisando possibilidades',
    scorePoints: 4,
  },
};

export const STYLE_PALETTES: Record<
  BrandStyleId,
  {
    label: string;
    primaryHsl: string;
    accentHsl: string;
    labelBgHsl: string;
  }
> = {
  clinical_clean: {
    label: 'Clinical Clean',
    primaryHsl: 'hsl(205, 85%, 45%)',
    accentHsl: 'hsl(188, 90%, 48%)',
    labelBgHsl: 'hsl(210, 30%, 97%)',
  },
  luxury_gold: {
    label: 'Luxury Obsidian & Gold',
    primaryHsl: 'hsl(42, 78%, 55%)',
    accentHsl: 'hsl(36, 85%, 64%)',
    labelBgHsl: 'hsl(225, 18%, 13%)',
  },
  organic_botanical: {
    label: 'Botanical Natural',
    primaryHsl: 'hsl(152, 55%, 38%)',
    accentHsl: 'hsl(88, 50%, 52%)',
    labelBgHsl: 'hsl(46, 38%, 94%)',
  },
  bold_performance: {
    label: 'Bold Performance',
    primaryHsl: 'hsl(265, 85%, 60%)',
    accentHsl: 'hsl(335, 85%, 58%)',
    labelBgHsl: 'hsl(230, 22%, 14%)',
  },
};

export function getProductsByNiche(niche: BrandNicheId): ProductTemplate[] {
  return PRODUCT_TEMPLATES.filter((p) => p.niche === niche);
}

export function generateBrandConcept(input: SimulationInput): BrandConcept {
  const catalog = NICHE_CATALOG[input.niche];
  const product =
    PRODUCT_TEMPLATES.find((p) => p.id === input.productId) || getProductsByNiche(input.niche)[0];
  const palette = STYLE_PALETTES[input.brandStyle];

  const cleanName =
    input.desiredBrandName.trim().length >= 2
      ? input.desiredBrandName.trim()
      : catalog.defaultNames[0];

  const slug = cleanName
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '');

  return {
    brandName: cleanName,
    tagline: catalog.taglines[input.brandStyle],
    heroProductTitle: product.name.split('(')[0].trim(),
    heroClaims: catalog.claimsPool,
    targetPositioning: `${catalog.label} • Posicionamento ${palette.label}`,
    primaryColorHsl: palette.primaryHsl,
    accentColorHsl: palette.accentHsl,
    labelBgHsl: palette.labelBgHsl,
    inpiClassHint: catalog.inpiClass,
    suggestedHandle: `@use${slug || 'suamarca'}`,
    launchRoadmap: [
      `Semana 1-2: Seleção de fórmula/modelagem homologada + Registro ${catalog.inpiClass.split('—')[0].trim()}`,
      `Semana 3-4: Identidade visual ${cleanName}, aprovação de rótulo/embalagem e amostra física`,
      `Semana 5-7: Produção industrial do 1º lote piloto (${product.minOrderQty}+ un.) com controle de qualidade`,
      `Semana 8: Pré-venda VIP para sua base atual recuperando até 100% do lote no lançamento`,
    ],
  };
}

export function calculateViabilityAndScore(input: SimulationInput): ViabilityResult {
  const product =
    PRODUCT_TEMPLATES.find((p) => p.id === input.productId) || getProductsByNiche(input.niche)[0];

  const rawDemandUnits = Math.max(
    15,
    Math.round((input.monthlyReach * input.expectedConversionPct) / 100)
  );

  // Lote inicial recomendado: entre o MOQ da fábrica e ~2 meses de giro saudável
  const recommendedBatchUnits = Math.max(
    product.minOrderQty,
    Math.min(product.minOrderQty * 4, Math.ceil(rawDemandUnits / 50) * 50)
  );

  const unitCost = product.unitCostEstimate;
  const retailPrice = product.suggestedRetailPrice;
  const operationalTaxesAndFees = retailPrice * 0.11; // ~11% impostos simples/meio pagamento médio
  const unitGrossProfit = Math.max(8, retailPrice - unitCost - operationalTaxesAndFees);
  const ownBrandMarginPct = Math.round((unitGrossProfit / retailPrice) * 100);

  const initialInvestmentEstimate = Math.round(
    recommendedBatchUnits * unitCost + product.packagingCostInitial
  );

  const monthlyGrossRevenue = Math.round(rawDemandUnits * retailPrice);
  const monthlyNetProfitOwnBrand = Math.round(rawDemandUnits * unitGrossProfit);

  // Comparativo: quanto ganharia se apenas revendesse marca de terceiros
  const monthlyProfitIfReseller = Math.round(
    monthlyGrossRevenue * (product.resaleAverageMarginPct / 100) * 0.89
  );
  const monthlyExtraGainVsResale = Math.max(0, monthlyNetProfitOwnBrand - monthlyProfitIfReseller);
  const annualNetProfitOwnBrand = monthlyNetProfitOwnBrand * 12;

  const breakEvenUnits = Math.ceil(initialInvestmentEstimate / unitGrossProfit);
  const paybackMonths = Number(
    Math.max(0.5, initialInvestmentEstimate / Math.max(1, monthlyNetProfitOwnBrand)).toFixed(1)
  );

  const roi12MonthsPct = Math.round(
    ((annualNetProfitOwnBrand - initialInvestmentEstimate) / initialInvestmentEstimate) * 100
  );

  // --- LEAD SCORING INTELIGENTE (0 a 100) ---
  // Calibrado para o corte recomendado: R$ 5.000 a R$ 15.000+ separa curiosos de clientes prontos
  let score = 0;
  const reasons: string[] = [];

  const budgetInfo = BUDGET_LABELS[input.budgetTier];
  score += budgetInfo.scorePoints;
  if (input.budgetTier === 'de_5k_a_15k' || input.budgetTier === 'de_15k_a_30k' || input.budgetTier === 'acima_30k') {
    reasons.push(`Orçamento qualificado (${budgetInfo.title}) compatível com lote piloto real`);
  } else {
    reasons.push('Orçamento abaixo de R$ 5.000 — requer nutrição ou produto de entrada');
  }

  const profileInfo = PROFILE_LABELS[input.profile];
  score += profileInfo.scoreBonus;
  if (input.profile !== 'empreendedor_novo') {
    reasons.push(`Canal de distribuição já ativo (${profileInfo.badge})`);
  }

  const urgencyInfo = URGENCY_LABELS[input.urgency];
  score += urgencyInfo.scorePoints;
  if (input.urgency === 'imediato_30d') {
    reasons.push('Alta urgência: deseja iniciar nos próximos 30 dias');
  }

  if (input.monthlyReach >= 500) {
    score += 10;
    reasons.push(`Base/audiência sólida (${input.monthlyReach.toLocaleString('pt-BR')} pessoas/mês)`);
  } else if (input.monthlyReach >= 200) {
    score += 6;
  }

  const leadScore = Math.min(100, Math.max(12, score));

  const isBudgetQualified = input.budgetTier !== 'ate_5k';
  let temperature: ViabilityResult['temperature'] = 'NURTURE_STARTER';
  let recommendedOfferTitle = 'Guia Estratégico + Planejamento Financeiro para 1º Lote';
  let recommendedNextAction =
    'Enviar trilha educativa / Workshop de Preparação de Marca Própria (Lead ainda capitalizando)';

  if (isBudgetQualified && leadScore >= 72) {
    temperature = 'HOT_VIP';
    recommendedOfferTitle = 'Sessão Estratégica VIP de Criação de Marca Própria (1-a-1)';
    recommendedNextAction =
      'Abordar no WhatsApp em até 15 min e agendar Reunião de Diagnóstico & Homologação de Fábrica';
  } else if (isBudgetQualified || leadScore >= 56) {
    temperature = 'WARM_QUALIFIED';
    recommendedOfferTitle = 'Consultoria de Viabilidade & Seleção do Produto Carro-Chefe';
    recommendedNextAction =
      'Qualificar dúvida principal no WhatsApp e apresentar estudo de lote mínimo (R$ 5k–15k)';
  }

  return {
    estimatedMonthlyUnits: rawDemandUnits,
    recommendedBatchUnits,
    initialInvestmentEstimate,
    unitCost,
    retailPrice,
    unitGrossProfit: Math.round(unitGrossProfit),
    ownBrandMarginPct,
    monthlyGrossRevenue,
    monthlyNetProfitOwnBrand,
    monthlyProfitIfReseller,
    monthlyExtraGainVsResale,
    annualNetProfitOwnBrand,
    breakEvenUnits,
    paybackMonths,
    roi12MonthsPct,
    leadScore,
    temperature,
    qualificationReasons: reasons,
    recommendedOfferTitle,
    recommendedNextAction,
  };
}

export function formatCurrencyBRL(value: number): string {
  return value.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    maximumFractionDigits: 0,
  });
}
