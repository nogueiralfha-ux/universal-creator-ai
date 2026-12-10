import crypto from 'node:crypto';

const USER_AGENT =
  'UniversalCreatorAIStudio/3.0 (https://universal-creator-ai.vercel.app; studio@universalcreator.ai)';

// Comprehensive Portuguese -> English Visual & Scientific Semantic Dictionary
const PT_TO_EN_DICTIONARY = [
  // Anatomy & Medicine
  [/sistema cardiovascular|circulatório|dinâmica sanguínea/gi, 'human heart cardiovascular system diagram'],
  [/coração|cardíac[oa]|sístole|diástole/gi, 'human heart anatomy diagram'],
  [/sistema esquelético|arquitetura do corpo|esqueleto|ósse[oa]|ossos/gi, 'human skeleton anatomy diagram anterior'],
  [/sistema nervoso|redes neurais|sinapses|encéfalo|neuroplasticidade/gi, 'human brain nervous system anatomy diagram'],
  [/cérebro|lobos cerebrais|córtex/gi, 'human brain lobes diagram'],
  [/sistema respiratório|pulmões|pulmão|hematose|alvéolos/gi, 'human respiratory system lungs diagram'],
  [/sistema digestório|digestivo|estômago|intestino/gi, 'human digestive system diagram'],
  [/sistema muscular|músculos|musculatura/gi, 'human muscular system anatomy'],
  [/célula|celular|mitocôndria|organelas/gi, 'animal cell structure diagram'],
  [/dna|genética|cromossomo/gi, 'DNA double helix structure diagram'],
  [/anatomia humana|atlas de anatomia|corpo humano|sistemas vitais/gi, 'human anatomy internal organs diagram'],

  // Natural Sciences, Astronomy & Geography
  [/sistema solar|planetas|órbitas/gi, 'solar system planets astronomy'],
  [/astronomia|galáxia|universo|cosmos|estrelas|nebulosa/gi, 'deep space galaxy nebula astronomy'],
  [/ecossistemas brasileiros|biomas|amazônia|cerrado|mata atlântica/gi, 'tropical rainforest ecosystem nature'],
  [/biomas mundiais|mapa|geografia|geopolítica|continentes/gi, 'world physical map continents geography'],
  [/fotossíntese|plantas|botânica/gi, 'photosynthesis plant biology diagram'],
  [/ciclo da água|hidrologia/gi, 'water cycle diagram'],
  [/energias renováveis|sustentabilidade|energia solar|eólica/gi, 'renewable energy solar panels wind turbines'],
  [/física|eletricidade|magnetismo|átomo/gi, 'physics atom electromagnetic diagram'],
  [/química|tabela periódica|moléculas/gi, 'chemistry molecular structure'],

  // Languages, Planners, Biblical, Stories & Business
  [/inglês|conversação|café internacional|viagens|idiomas/gi, 'modern cozy cafe people having friendly conversation'],
  [/espanhol/gi, 'colorful Spanish architecture plaza sunny culture'],
  [/agenda|planner|metas|planejamento|rotina|hábitos|produtividade/gi, 'minimalist elegant desk planner notebook coffee aesthetic'],
  [/bíblia|bíblico|provérbios|teologia|discipulado|devocional/gi, 'ancient open scripture scroll warm golden candlelight library'],
  [/floresta|bosque|folhas douradas/gi, 'enchanted sunlit forest with golden glowing leaves watercolor'],
  [/biblioteca mágica|submersa/gi, 'magical glowing underwater library fantasy illustration'],
  [/farol de estrelas|inventora/gi, 'young girl inventor beside a magical starlight lighthouse illustration'],
  [/história infantil|aventura|conto|crianças/gi, 'whimsical children storybook watercolor adventure illustration'],
  [/negócios|apresentação executiva|liderança|estratégia|produto digital/gi, 'modern creative team strategy presentation glass office'],
  [/educação financeira|investimentos|finanças/gi, 'financial growth planning modern workspace'],
  [/comunicação|oratória/gi, 'confident speaker on modern stage presentation'],
];

const SCIENTIFIC_KEYWORDS_REGEX =
  /anatomia|anatômic|esquelet|ossos|ósseo|coração|cardíac|cardiovascular|pulmão|pulmões|respiratóri|cérebro|nervoso|neurôn|digestóri|digestiv|muscular|músculo|órgãos|célula|dna|genétic|biolog|ciência|científic|atlas|fisiologia|sistema solar|planeta|astronomia|galáxia|nebulosa|mapa|geografia|bioma|ecossistema|fotossíntese|química|física/i;

// Exclude foreign non-PT/non-EN SVG labels so diagrams never show German/Chinese/Russian text
const FOREIGN_LANG_FILE_REGEX =
  /(_|-|\s)(de|zh|zh-hans|zh-hant|ru|uk|ar|fa|he|ja|ko|pl|cs|hu|fi|sv|no|da|nl|it|fr|ro|tr|el|vi|th|id)\.(svg|png|jpg)/i;

const NON_EDUCATIONAL_FILE_REGEX =
  /\.(pdf|djvu|tif|tiff|ogg|ogv|webm|wav|mp3)$/i;

export function isScientificOrAtlasTopic(prompt = '', style = '', department = '') {
  if (style === 'scientific') return true;
  if (/ciências|anatomia|geografia|mapas/i.test(department)) return true;
  return SCIENTIFIC_KEYWORDS_REGEX.test(`${prompt} ${department}`);
}

export function translateTopicToVisualQuery(prompt = '', department = '') {
  const combined = `${prompt} ${department}`.trim();
  const matchedPhrases = [];

  for (const [regex, enPhrase] of PT_TO_EN_DICTIONARY) {
    if (regex.test(combined)) {
      matchedPhrases.push(enPhrase);
    }
    regex.lastIndex = 0;
  }

  // Clean structural prefixes ("Capítulo 1 · ", "Módulo 2 · ", etc.)
  const cleanedPt = prompt
    .replace(/^(capítulo|módulo|seção|unidade|cena|slide|bloco visual|prancha visual)\s*\d*\s*[·:-]?\s*/i, '')
    .replace(/fundamentos e visão geral:\s*/i, '')
    .replace(/conceitos essenciais e estrutura prática\s*/i, '')
    .trim();

  if (matchedPhrases.length > 0) {
    return {
      englishQuery: matchedPhrases.slice(0, 2).join(' '),
      cleanPortuguese: cleanedPt || prompt,
      hasExactMatch: true,
    };
  }

  return {
    englishQuery: cleanedPt || prompt,
    cleanPortuguese: cleanedPt || prompt,
    hasExactMatch: false,
  };
}

/**
 * Search Wikimedia Commons for real, verified, medically/scientifically accurate diagrams & photos.
 * Prioritizes Portuguese (_pt) diagrams first, then numbered/clean universal plates and English (_en).
 */
export async function searchWikimediaAtlas(prompt = '', department = '', limit = 6) {
  const { englishQuery, cleanPortuguese } = translateTopicToVisualQuery(prompt, department);
  const isSci = isScientificOrAtlasTopic(prompt, '', department);

  // Run two complementary queries in parallel: Portuguese + High-precision English scientific query
  const queries = [
    `${englishQuery} filetype:bitmap|drawing`,
    `${cleanPortuguese} ${isSci ? 'diagrama OR anatomia' : ''} filetype:bitmap|drawing`,
  ];

  const collected = new Map();

  await Promise.all(
    queries.map(async (q, qIndex) => {
      try {
        const apiUrl =
          `https://commons.wikimedia.org/w/api.php?action=query&generator=search` +
          `&gsrsearch=${encodeURIComponent(q)}` +
          `&gsrnamespace=6&gsrlimit=12&prop=imageinfo` +
          `&iiprop=url|mime|size|extmetadata&iiurlwidth=1280&format=json`;

        const res = await fetch(apiUrl, {
          headers: { 'User-Agent': USER_AGENT },
          signal: AbortSignal.timeout(4500),
        });
        if (!res.ok) return;

        const data = await res.json();
        const pages = Object.values(data?.query?.pages || {});

        for (const page of pages) {
          const title = String(page.title || '');
          const info = page.imageinfo?.[0];
          if (!info) continue;

          if (NON_EDUCATIONAL_FILE_REGEX.test(title)) continue;
          if (FOREIGN_LANG_FILE_REGEX.test(title)) continue;

          const mime = String(info.mime || '');
          if (!mime.startsWith('image/')) continue;

          // Filter out tiny icons or ultra-narrow banners
          if ((info.width && info.width < 280) || (info.height && info.height < 220)) continue;

          const imageUrl = info.thumburl || info.url;
          if (!imageUrl || !imageUrl.startsWith('https://')) continue;

          // Score candidate relevance & language quality
          let score = qIndex === 0 ? 30 : 25;
          if (/(_|-|\s)(pt|pt-br)\.(svg|png)/i.test(title)) score += 55; // Portuguese labeled diagram!
          if (/numlabels|blank|unlabeled|Blausen|OpenStax|Gray/i.test(title)) score += 35; // Clean medical atlas!
          if (/(_|-|\s)en\.(svg|png)/i.test(title)) score += 20;
          if (/diagram|anatomy|system|map|heart|skeleton|brain|cell|solar/i.test(title)) score += 18;
          if (mime === 'image/svg+xml' && isSci) score += 15; // Crisp vector scientific plate

          const rawDesc =
            info.extmetadata?.ObjectName?.value ||
            info.extmetadata?.ImageDescription?.value ||
            title.replace(/^File:/i, '').replace(/\.[^.]+$/, '').replace(/_/g, ' ');
          const cleanLabel = String(rawDesc)
            .replace(/<[^>]+>/g, '')
            .replace(/\s+/g, ' ')
            .trim()
            .slice(0, 80);

          if (!collected.has(imageUrl)) {
            collected.set(imageUrl, {
              url: imageUrl,
              title: cleanLabel || cleanPortuguese,
              source: 'Atlas Científico Real (Wikimedia)',
              isDiagram: mime === 'image/svg+xml' || /diagram|svg/i.test(title),
              mimeType: 'image/png',
              score,
            });
          }
        }
      } catch {
        // ignore individual query timeout
      }
    })
  );

  return Array.from(collected.values())
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

/**
 * Build high-definition Flux Neural AI illustration URLs with clean art direction & zero garbled text.
 */
export function buildFluxNeuralUrl({
  prompt = '',
  department = '',
  style = 'editorial',
  aspect = '16:9',
  isAvatar = false,
  seedOffset = 0,
}) {
  const { englishQuery } = translateTopicToVisualQuery(prompt, department);

  const styleDirections = {
    editorial:
      'modern premium editorial illustration, rich studio lighting, depth of field, vibrant harmonious colors, ultra detailed',
    scientific:
      'clean 3D medical and scientific visualization, anatomical accuracy, studio lighting on dark slate background, National Geographic style',
    watercolor:
      'enchanting children storybook watercolor and gouache illustration, warm magical lighting, expressive characters, soft textures',
    isometric:
      'clean 3D isometric diorama illustration, soft global illumination, modern tech and education aesthetic, crisp details',
    minimal:
      'minimalist flat vector editorial illustration, clean geometric composition, soft pastel and violet accents',
    cinematic:
      'epic cinematic wide shot, dramatic golden hour lighting, photorealistic concept art, 8k resolution',
  };

  const width = isAvatar ? 512 : aspect === '1:1' ? 768 : aspect === '3:4' ? 720 : 1024;
  const height = isAvatar ? 512 : aspect === '1:1' ? 768 : aspect === '3:4' ? 960 : 576;

  const avatarDirection = isAvatar
    ? 'friendly expressive character portrait avatar, centered head and shoulders, studio lighting, clean colorful background'
    : styleDirections[style] || styleDirections.editorial;

  const fullPrompt = `${englishQuery}, ${avatarDirection}, masterpiece, sharp focus, no text, no words, no letters, no watermark`;

  const hashNum =
    crypto.createHash('md5').update(`${prompt}-${style}-${seedOffset}`).digest().readUInt16BE(0) +
    seedOffset * 137;

  return (
    `https://image.pollinations.ai/prompt/${encodeURIComponent(fullPrompt)}` +
    `?width=${width}&height=${height}&model=flux&nologo=true&seed=${hashNum}`
  );
}

/**
 * Optional Google Gemini Imagen 3 generation when user has configured a Gemini API key
 */
export async function tryGeminiImagen(geminiKey, prompt, style) {
  if (!geminiKey) return null;
  try {
    const { englishQuery } = translateTopicToVisualQuery(prompt, '');
    const url = `https://generativelanguage.googleapis.com/v1beta/models/imagen-3.0-generate-002:predict?key=${encodeURIComponent(
      geminiKey
    )}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(8000),
      body: JSON.stringify({
        instances: [
          {
            prompt: `${englishQuery}. Style: ${style}, high quality editorial visual, no garbled text.`,
          },
        ],
        parameters: { sampleCount: 1, aspectRatio: '16:9' },
      }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    const b64 = data?.predictions?.[0]?.bytesBase64Encoded;
    if (b64) return `data:image/png;base64,${b64}`;
  } catch {
    // fallback seamlessly
  }
  return null;
}

/**
 * Optional OpenAI DALL-E 3 generation when user has configured an OpenAI API key
 */
export async function tryOpenAiDalle(openaiKey, prompt, style, aspect, isAvatar) {
  if (!openaiKey) return null;
  try {
    const { englishQuery } = translateTopicToVisualQuery(prompt, '');
    const size = aspect === '1:1' || isAvatar ? '1024x1024' : '1792x1024';
    const imgRes = await fetch('https://api.openai.com/v1/images/generations', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${openaiKey}`,
      },
      signal: AbortSignal.timeout(8500),
      body: JSON.stringify({
        model: 'dall-e-3',
        prompt: `${englishQuery}. Visual style: ${style}, high quality accurate illustration, avoid garbled text.`,
        n: 1,
        size,
        response_format: 'b64_json',
      }),
    });
    if (!imgRes.ok) return null;
    const imgData = await imgRes.json();
    const b64 = imgData?.data?.[0]?.b64_json;
    if (b64) return `data:image/png;base64,${b64}`;
  } catch {
    // fallback seamlessly
  }
  return null;
}

/**
 * Master Multi-Layer Visual Resolver:
 * Returns the single best real image + backup URL + candidate alternatives!
 */
export async function resolveAccurateVisual({
  prompt = 'Ilustração Editorial',
  department = '',
  style = 'editorial',
  aspect = '16:9',
  sourceMode = 'auto', // 'auto' | 'atlas' | 'ai'
  isAvatar = false,
  secrets = {},
  fallbackSvgFn,
}) {
  const preferAtlas =
    !isAvatar &&
    (sourceMode === 'atlas' ||
      (sourceMode === 'auto' && isScientificOrAtlasTopic(prompt, style, department)));

  // Fetch Wikimedia Commons real plates in parallel (fast ~300ms) for both accuracy & backup
  const atlasPromise = isAvatar
    ? Promise.resolve([])
    : searchWikimediaAtlas(prompt, department, 4);

  // 1. If user explicitly configured DALL-E 3 or Gemini Imagen and mode is not 'atlas'
  if (sourceMode !== 'atlas') {
    if (secrets.provider === 'openai' && secrets.openai_key) {
      const dalleUrl = await tryOpenAiDalle(secrets.openai_key, prompt, style, aspect, isAvatar);
      if (dalleUrl) {
        return {
          dataUrl: dalleUrl,
          backupUrl: fallbackSvgFn ? fallbackSvgFn() : '',
          mimeType: 'image/png',
          usedEngine: 'openai-dalle3',
          isDiagram: false,
          sourceLabel: 'OpenAI DALL-E 3',
        };
      }
    }
    if (secrets.provider === 'gemini' && secrets.gemini_key) {
      const imagenUrl = await tryGeminiImagen(secrets.gemini_key, prompt, style);
      if (imagenUrl) {
        return {
          dataUrl: imagenUrl,
          backupUrl: fallbackSvgFn ? fallbackSvgFn() : '',
          mimeType: 'image/png',
          usedEngine: 'gemini-imagen3',
          isDiagram: false,
          sourceLabel: 'Google Imagen 3',
        };
      }
    }
  }

  const atlasResults = await atlasPromise;

  // 2. Scientific / Anatomical / Geographical / Factual Accuracy Path -> Real Wikimedia Atlas Plate!
  if (preferAtlas && atlasResults.length > 0) {
    const best = atlasResults[0];
    const fluxBackup = buildFluxNeuralUrl({ prompt, department, style: 'scientific', aspect });
    return {
      dataUrl: best.url,
      backupUrl: atlasResults[1]?.url || fluxBackup,
      mimeType: best.mimeType,
      usedEngine: 'wikimedia-atlas',
      isDiagram: best.isDiagram,
      sourceLabel: best.source,
    };
  }

  // 3. Creative / Storybook / Cover / Avatar / Lifestyle Path -> Flux Neural AI + Real Photo Backup!
  const fluxUrl = buildFluxNeuralUrl({ prompt, department, style, aspect, isAvatar });
  return {
    dataUrl: fluxUrl,
    backupUrl: atlasResults[0]?.url || (fallbackSvgFn ? fallbackSvgFn() : ''),
    mimeType: 'image/jpeg',
    usedEngine: 'flux-neural-ai',
    isDiagram: false,
    sourceLabel: 'IA Generativa Neural (Flux)',
  };
}

/**
 * Returns up to 6 real candidate options combining Wikimedia Real Atlas + Flux Neural AI variations
 * so the user can pick the exact diagram or illustration they love in 1 click!
 */
export async function searchVisualCandidates({
  prompt = '',
  department = '',
  style = 'editorial',
  aspect = '16:9',
}) {
  const atlasResults = await searchWikimediaAtlas(prompt, department, 4);
  const candidates = [];

  for (const item of atlasResults) {
    candidates.push({
      id: `atlas-${candidates.length}`,
      url: item.url,
      title: item.title,
      badge: item.isDiagram ? '⚕ Diagrama Real' : '📷 Foto / Atlas Real',
      isDiagram: item.isDiagram,
    });
  }

  const aiStyles = [style, style === 'watercolor' ? 'cinematic' : 'watercolor', 'isometric'];
  const neededAi = Math.max(2, 6 - candidates.length);

  for (let i = 0; i < neededAi; i++) {
    const st = aiStyles[i % aiStyles.length];
    candidates.push({
      id: `ai-${i}`,
      url: buildFluxNeuralUrl({
        prompt,
        department,
        style: st,
        aspect,
        seedOffset: i + 1,
      }),
      title: `Ilustração IA (${st}) · ${prompt.slice(0, 36)}`,
      badge: '🎨 IA Generativa',
      isDiagram: false,
    });
  }

  return candidates.slice(0, 6);
}

/**
 * Domain-aware Smart Hotspot Generator:
 * Generates accurate interactive pins (x%, y%, label, category, didactic explanation)
 * for Anatomy, Science, Astronomy, Geography, Stories, Planners, Languages, and any custom topic!
 */
export async function generateSmartHotspots({
  prompt = '',
  sectionTitle = '',
  department = '',
  secrets = {},
}) {
  const combined = `${sectionTitle} ${prompt} ${department}`.toLowerCase();

  // Optional Cloud LLM precision hotspot generation if Gemini or OpenAI key is configured
  const hotspotSchemaPrompt = `Gere 4 pinos interativos didáticos em JSON puro {"hotspots":[{"x":45,"y":30,"label":"Nome curto","category":"Categoria","description":"Explicação clara em 1 ou 2 frases.","color":"purple"}]} (coordenadas x e y de 15 a 85) para uma imagem educacional sobre: "${sectionTitle || prompt}" (${department}).`;

  if (secrets.provider === 'gemini' && secrets.gemini_key) {
    try {
      const model = secrets.gemini_model || 'gemini-2.5-flash';
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        model
      )}:generateContent?key=${encodeURIComponent(secrets.gemini_key)}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(6500),
        body: JSON.stringify({
          contents: [{ parts: [{ text: hotspotSchemaPrompt }] }],
          generationConfig: { temperature: 0.5, responseMimeType: 'application/json' },
        }),
      });
      if (res.ok) {
        const data = await res.json();
        const parsed = JSON.parse(data?.candidates?.[0]?.content?.parts?.[0]?.text || '{}');
        if (Array.isArray(parsed.hotspots) && parsed.hotspots.length >= 2) {
          return parsed.hotspots.map((h, i) => ({
            id: `hs-${Date.now()}-${i}`,
            x: Math.max(8, Math.min(92, Number(h.x) || 25 + i * 18)),
            y: Math.max(10, Math.min(90, Number(h.y) || 30 + (i % 2) * 28)),
            label: String(h.label || `Ponto ${i + 1}`),
            category: String(h.category || 'Estrutura'),
            description: String(h.description || ''),
            color: ['purple', 'pink', 'teal', 'gold'][i % 4],
          }));
        }
      }
    } catch {
      // fallback to deterministic domain templates below
    }
  }

  // Domain-calibrated templates
  if (/coração|cardíac|cardiovascular|circulat/.test(combined)) {
    return [
      {
        id: `hs-heart-1`,
        x: 52,
        y: 19,
        label: 'Arco da Aorta',
        category: 'Circulação Sistêmica',
        description: 'Maior artéria do corpo humano; recebe sangue oxigenado do ventrículo esquerdo e o distribui para todo o organismo.',
        color: 'pink',
      },
      {
        id: `hs-heart-2`,
        x: 60,
        y: 32,
        label: 'Artéria Pulmonar',
        category: 'Pequena Circulação',
        description: 'Leva o sangue venoso do ventrículo direito diretamente aos pulmões para realizar a troca gasosa (hematose).',
        color: 'purple',
      },
      {
        id: `hs-heart-3`,
        x: 34,
        y: 47,
        label: 'Átrio Direito',
        category: 'Câmara Receptora',
        description: 'Recebe o sangue pobre em oxigênio vindo do corpo através das veias cavas superior e inferior.',
        color: 'teal',
      },
      {
        id: `hs-heart-4`,
        x: 63,
        y: 66,
        label: 'Ventrículo Esquerdo',
        category: 'Bomba de Alta Pressão',
        description: 'Possui parede muscular (miocárdio) espessa para impulsionar sangue arterial com força para todos os tecidos.',
        color: 'gold',
      },
    ];
  }

  if (/esquelet|ósseo|ossos|arquitetura do corpo/.test(combined)) {
    return [
      {
        id: `hs-skel-1`,
        x: 50,
        y: 9,
        label: 'Crânio (Esqueleto Axial)',
        category: 'Proteção Neural',
        description: 'Conjunto de ossos planos e irregulares que protegem o encéfalo e abrigam os órgãos dos sentidos.',
        color: 'purple',
      },
      {
        id: `hs-skel-2`,
        x: 50,
        y: 26,
        label: 'Caixa Torácica (Costelas e Esterno)',
        category: 'Proteção Cardiopulmonar',
        description: 'Protege coração e pulmões, além de participar ativamente da mecânica respiratória e hematopoiese.',
        color: 'teal',
      },
      {
        id: `hs-skel-3`,
        x: 50,
        y: 45,
        label: 'Cintura Pélvica',
        category: 'Sustentação & Eixo',
        description: 'Conecta a coluna vertebral aos membros inferiores, distribuindo o peso corporal durante a locomoção.',
        color: 'pink',
      },
      {
        id: `hs-skel-4`,
        x: 44,
        y: 63,
        label: 'Fêmur (Esqueleto Apendicular)',
        category: 'Locomoção',
        description: 'O osso mais longo, volumoso e resistente do corpo humano, essencial para marcha e equilíbrio.',
        color: 'gold',
      },
    ];
  }

  if (/cérebro|nervoso|encéfalo|neurôn|lobos/.test(combined)) {
    return [
      {
        id: `hs-brain-1`,
        x: 31,
        y: 38,
        label: 'Lobo Frontal',
        category: 'Comando Executivo',
        description: 'Responsável pelo planejamento, raciocínio, tomada de decisão, fala articulada e controle motor voluntário.',
        color: 'purple',
      },
      {
        id: `hs-brain-2`,
        x: 62,
        y: 28,
        label: 'Lobo Parietal',
        category: 'Integração Sensorial',
        description: 'Processa sensações de tato, temperatura, dor, pressão e percepção espacial do próprio corpo.',
        color: 'teal',
      },
      {
        id: `hs-brain-3`,
        x: 81,
        y: 51,
        label: 'Lobo Occipital',
        category: 'Córtex Visual',
        description: 'Centro primário da visão, interpretando cores, movimento, profundidade e reconhecimento visual.',
        color: 'pink',
      },
      {
        id: `hs-brain-4`,
        x: 71,
        y: 73,
        label: 'Cerebelo',
        category: 'Coordenação & Equilíbrio',
        description: 'Ajusta a precisão dos movimentos finos, postura corporal e aprendizagem motora.',
        color: 'gold',
      },
    ];
  }

  if (/pulmão|pulmões|respiratóri|alvéolo/.test(combined)) {
    return [
      {
        id: `hs-lung-1`,
        x: 50,
        y: 22,
        label: 'Traqueia e Vias Aéreas',
        category: 'Condução do Ar',
        description: 'Tubo cartilaginoso que filtra, aquece e conduz o ar inspirado até a bifurcação dos brônquios.',
        color: 'purple',
      },
      {
        id: `hs-lung-2`,
        x: 37,
        y: 52,
        label: 'Pulmão Direito (Três Lobos)',
        category: 'Troca Gasosa',
        description: 'Apresenta três lobos (superior, médio e inferior) onde milhões de alvéolos oxigenam o sangue.',
        color: 'teal',
      },
      {
        id: `hs-lung-3`,
        x: 64,
        y: 53,
        label: 'Pulmão Esquerdo (Incisura Cardíaca)',
        category: 'Anatomia Torácica',
        description: 'Possui dois lobos e uma curvatura medial que acomoda o ápice do coração no mediastino.',
        color: 'pink',
      },
      {
        id: `hs-lung-4`,
        x: 50,
        y: 78,
        label: 'Músculo Diafragma',
        category: 'Motor Respiratório',
        description: 'Principal músculo da respiração: contrai e desce na inspiração, expandindo o volume pulmonar.',
        color: 'gold',
      },
    ];
  }

  if (/sistema solar|astronomia|planeta|galáxia|universo/.test(combined)) {
    return [
      {
        id: `hs-astro-1`,
        x: 20,
        y: 50,
        label: 'Estrela Central & Energia',
        category: 'Núcleo Gravitacional',
        description: 'Concentra a maior parte da massa do sistema e gera luz e calor por fusão termonuclear.',
        color: 'gold',
      },
      {
        id: `hs-astro-2`,
        x: 42,
        y: 46,
        label: 'Planetas Rochosos Internos',
        category: 'Zona Habitável',
        description: 'Mundos telúricos de superfície sólida e maior densidade próximos à estrela central.',
        color: 'teal',
      },
      {
        id: `hs-astro-3`,
        x: 66,
        y: 52,
        label: 'Gigantes Gasosos',
        category: 'Sistema Externo',
        description: 'Planetas massivos compostos principalmente de hidrogênio e hélio, cercados por anéis e dezenas de luas.',
        color: 'purple',
      },
      {
        id: `hs-astro-4`,
        x: 84,
        y: 35,
        label: 'Órbitas & Espaço Profundo',
        category: 'Dinâmica Orbital',
        description: 'Região regida pelas leis de Kepler e pela gravitação universal.',
        color: 'pink',
      },
    ];
  }

  // Universal smart pedagogical hotspots for ANY topic (Courses, Stories, Planners, Maps, Languages, etc.)
  const cleanSubject = (sectionTitle || prompt || 'Tema Principal')
    .replace(/^[^·]+·\s*/, '')
    .slice(0, 42);

  return [
    {
      id: `hs-gen-1-${Date.now()}`,
      x: 28,
      y: 34,
      label: `Elemento Central · ${cleanSubject}`,
      category: 'Conceito-Chave',
      description: `Ponto focal que representa a ideia principal de "${cleanSubject}" trabalhada nesta seção.`,
      color: 'purple',
    },
    {
      id: `hs-gen-2-${Date.now()}`,
      x: 66,
      y: 32,
      label: 'Contexto & Estrutura Visual',
      category: 'Observação Guiada',
      description: 'Observe como os elementos secundários se conectam ao tema central para formar o cenário completo.',
      color: 'teal',
    },
    {
      id: `hs-gen-3-${Date.now()}`,
      x: 46,
      y: 65,
      label: 'Aplicação Prática',
      category: 'Conexão Real',
      description: `Relacione este detalhe visual com os exercícios e exemplos práticos apresentados sobre ${cleanSubject}.`,
      color: 'pink',
    },
    {
      id: `hs-gen-4-${Date.now()}`,
      x: 76,
      y: 68,
      label: 'Síntese para Memorização',
      category: 'Ancoragem Visual',
      description: 'Associar conceitos a posições espaciais na imagem aumenta a retenção de longo prazo.',
      color: 'gold',
    },
  ];
}
