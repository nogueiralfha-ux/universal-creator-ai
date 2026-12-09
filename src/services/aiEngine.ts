import {
  AIEngineSettings,
  ContentBlock,
  CopilotActionId,
  GenerationBlueprint,
  Project,
  ProjectFormat,
  ProjectSection,
} from '../types/studio';

const SESSION_SETTINGS_KEY = 'ucai_engine_session_v1';

export function uid(prefix = 'id'): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function loadEngineSettings(): AIEngineSettings {
  const envGemini = (import.meta.env.VITE_GEMINI_API_KEY as string | undefined) || '';
  const envOpenai = (import.meta.env.VITE_OPENAI_API_KEY as string | undefined) || '';

  try {
    const raw = sessionStorage.getItem(SESSION_SETTINGS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AIEngineSettings>;
      return {
        provider: parsed.provider || (envGemini ? 'gemini' : envOpenai ? 'openai' : 'local'),
        geminiKey: parsed.geminiKey ?? envGemini,
        geminiModel: parsed.geminiModel || 'gemini-2.5-flash',
        openaiKey: parsed.openaiKey ?? envOpenai,
        openaiModel: parsed.openaiModel || 'gpt-4o-mini',
        ttsVoice: parsed.ttsVoice || 'nova',
      };
    }
  } catch {
    // ignore
  }

  return {
    provider: envGemini ? 'gemini' : envOpenai ? 'openai' : 'local',
    geminiKey: envGemini,
    geminiModel: 'gemini-2.5-flash',
    openaiKey: envOpenai,
    openaiModel: 'gpt-4o-mini',
    ttsVoice: 'nova',
  };
}

export function saveEngineSettings(settings: AIEngineSettings): void {
  try {
    // Never persist raw keys if server vault handles them
    sessionStorage.setItem(
      SESSION_SETTINGS_KEY,
      JSON.stringify({
        ...settings,
        geminiKey: '',
        openaiKey: '',
      })
    );
  } catch {
    // ignore
  }
}

export function inferBlueprintFromPrompt(
  prompt: string,
  selectedDepartment?: string
): GenerationBlueprint {
  const lower = prompt.toLowerCase();

  let format: ProjectFormat = 'ebook';
  let department = selectedDepartment || 'Editora e publicações';

  if (lower.includes('agenda') || lower.includes('planner') || lower.includes('rotina') || lower.includes('metas')) {
    format = 'workbook';
    if (!selectedDepartment) department = 'Agendas e planners';
  } else if (lower.includes('curso') || lower.includes('módulo') || lower.includes('aula')) {
    format = 'course';
    if (!selectedDepartment) {
      department =
        lower.includes('inglês') || lower.includes('espanhol') || lower.includes('idioma')
          ? 'Idiomas'
          : 'Escola e cursos';
    }
  } else if (lower.includes('apostila') || lower.includes('exercício') || lower.includes('escolar') || lower.includes('prova')) {
    format = 'workbook';
    if (!selectedDepartment) department = 'Material escolar';
  } else if (lower.includes('slide') || lower.includes('apresentação') || lower.includes('pitch') || lower.includes('mapa')) {
    format = 'slides';
    if (!selectedDepartment) {
      department = lower.includes('mapa') || lower.includes('geografia') ? 'Mapas e geografia' : 'Negócios e apresentações';
    }
  } else if (lower.includes('história') || lower.includes('conto') || lower.includes('infantil') || lower.includes('aventura')) {
    format = 'ebook';
    if (!selectedDepartment) department = 'Histórias e aventuras';
  } else if (lower.includes('bíblia') || lower.includes('bíblico') || lower.includes('teologia') || lower.includes('devocional')) {
    format = 'workbook';
    if (!selectedDepartment) department = 'Estudos bíblicos';
  } else if (lower.includes('anatomia') || lower.includes('atlas') || lower.includes('corpo humano') || lower.includes('ciência')) {
    format = 'ebook';
    if (!selectedDepartment) department = 'Ciências e anatomia';
  }

  const topic = extractCleanTopic(prompt);
  const customOutline = buildSuggestedOutline(topic, format, department, 4);

  return {
    prompt,
    department,
    format,
    audience:
      lower.includes('infantil') || lower.includes('criança')
        ? 'Crianças e leitores jovens'
        : lower.includes('iniciante')
        ? 'Iniciantes buscando base sólida e prática'
        : 'Estudantes, profissionais e criadores',
    tone: lower.includes('infantil')
      ? 'Lúdico, envolvente e imaginativo'
      : format === 'slides'
      ? 'Objetivo, visual e de alto impacto'
      : 'Didático, claro e bem estruturado',
    sectionCount: 4,
    customOutline,
  };
}

export function extractCleanTopic(prompt: string): string {
  const cleaned = prompt
    .replace(/^(quero criar|crie|elabore|desenvolva|gere|faça|produza)\s+/i, '')
    .replace(/^(um|uma)\s+(material\s+para\s+o\s+departamento\s+[^.]+?\.\s*)?/i, '')
    .replace(
      /^(livro|e-book|ebook|curso|minicurso|apostila|apresentação|agenda|planner|história|conto|material|guia)\s+/i,
      ''
    )
    .replace(/^(completo|completa|prático|prática|elegante|didático|didática|ilustrado|ilustrada)\s+/i, '')
    .replace(/^(sobre|de|do|da|dos|das|para)\s+/i, '')
    .trim()
    .replace(/\.$/, '');

  if (!cleaned || cleaned.length < 3) {
    return 'Projeto Criativo Personalizado';
  }
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}

export function buildSuggestedOutline(
  topic: string,
  format: ProjectFormat,
  department: string,
  count: number
): string[] {
  const prefix =
    format === 'course'
      ? 'Módulo'
      : format === 'slides'
      ? 'Bloco Visual'
      : department === 'Histórias e aventuras'
      ? 'Cena'
      : department === 'Agendas e planners'
      ? 'Seção'
      : 'Capítulo';

  const templatesByDept: Record<string, string[]> = {
    'Agendas e planners': [
      `Visão Anual e Propósito: ${topic}`,
      'Metas Trimestrais e Marcos de Progresso',
      'Planejamento Mensal e Prioridades da Semana',
      'Rastreador de Hábitos, Energia e Revisão Mensal',
      'Balanço de Conquistas e Próximos Passos',
    ],
    Idiomas: [
      `Primeiros Diálogos e Vocabulário Essencial (${topic})`,
      'Situações Cotidianas, Perguntas e Respostas Naturais',
      'Estruturas Práticas sem Decoreba e Pronúncia Guiada',
      'Simulação Real: Viagens, Trabalho e Conversação',
      'Revisão Ativa e Plano de Fluência Contínua',
    ],
    'Histórias e aventuras': [
      `O Chamado da Descoberta: ${topic}`,
      'O Encontro com os Companheiros de Jornada',
      'O Grande Desafio e a Pista Escondida',
      'A Virada Corajosa e a Lição Luminosa',
      'Epílogo e Atividades Criativas de Leitura',
    ],
    'Estudos bíblicos': [
      `Contexto Histórico e Panorama: ${topic}`,
      'Análise do Texto, Palavras-Chave e Princípios',
      'Conexões Teológicas e Sabedoria Prática',
      'Aplicação Pessoal, Discipulado e Perguntas em Grupo',
      'Plano Devocional Semanal e Oração',
    ],
  };

  const baseList = templatesByDept[department] || [
    `Fundamentos e Visão Geral: ${topic}`,
    'Conceitos Essenciais e Estrutura Prática',
    'Metodologia Aplicada, Exemplos e Estudos de Caso',
    'Exercícios Guiados, Ferramentas e Plano de Ação',
    'Síntese Estratégica e Próximos Níveis',
  ];

  return Array.from({ length: Math.max(2, Math.min(6, count)) }, (_, idx) => {
    const title = baseList[idx] || `Aprofundamento ${idx + 1}: ${topic}`;
    return `${prefix} ${idx + 1} · ${title}`;
  });
}

function pickCoverTheme(department: string): Project['coverTheme'] {
  if (department.includes('Idiomas') || department.includes('Histórias')) return 'plum';
  if (department.includes('Agendas') || department.includes('Negócios')) return 'ocean';
  if (department.includes('Estudos') || department.includes('Editora')) return 'royal';
  if (department.includes('Material') || department.includes('Mapas')) return 'emerald';
  return 'midnight';
}

function buildLocalProject(blueprint: GenerationBlueprint): Project {
  const topic = extractCleanTopic(blueprint.prompt);
  const titles =
    blueprint.customOutline.length > 0
      ? blueprint.customOutline
      : buildSuggestedOutline(topic, blueprint.format, blueprint.department, blueprint.sectionCount);

  const isPlanner = blueprint.department === 'Agendas e planners';
  const isStory = blueprint.department === 'Histórias e aventuras';

  const sections: ProjectSection[] = titles.map((secTitle, index) => {
    const cleanHeading = secTitle.includes('·') ? secTitle.split('·')[1].trim() : secTitle;
    const blocks: ContentBlock[] = [
      {
        id: uid('blk'),
        type: 'heading',
        content: cleanHeading,
      },
      {
        id: uid('blk'),
        type: 'paragraph',
        content: isStory
          ? `Nesta etapa da narrativa sobre "${topic}", o cenário ganha vida com detalhes sensoriais, despertando a imaginação de ${blueprint.audience.toLowerCase()}. Os personagens enfrentam uma descoberta importante que conecta curiosidade, empatia e trabalho em equipe.`
          : `Esta seção desenvolve de forma estruturada "${cleanHeading}", conectando teoria clara e aplicação imediata para ${blueprint.audience.toLowerCase()}. Com tom ${blueprint.tone.toLowerCase()}, cada conceito foi organizado para facilitar tanto a leitura fluida quanto a adaptação em aula ou apresentação.`,
      },
      {
        id: uid('blk'),
        type: isPlanner ? 'planner' : 'keypoints',
        title: isPlanner ? 'Quadro de Planejamento e Ação' : 'Pontos-Chave e Pilares Práticos',
        content: isPlanner
          ? 'Defina metas claras e indicadores semanais:'
          : `Elementos essenciais trabalhados em ${cleanHeading}:`,
        items: isPlanner
          ? [
              `Prioridade #1 do período em ${topic}: definir entrega mensurável e prazo realista.`,
              'Hábito âncora diário (20 a 30 min): foco sem distrações e registro de evolução.',
              'Revisão de sexta-feira: celebrar avanços, ajustar rota e preparar a semana seguinte.',
            ]
          : [
              `Compreensão clara dos fundamentos de "${cleanHeading}" aplicados ao contexto real.`,
              'Exemplos comentados passo a passo para acelerar a assimilação e evitar erros comuns.',
              'Roteiro prático que permite transformar o conhecimento em resultado concreto.',
            ],
      },
      {
        id: uid('blk'),
        type: 'callout',
        calloutVariant: index % 2 === 0 ? 'concept' : 'tip',
        title: isStory ? 'Nota Editorial & Mediação de Leitura' : 'Destaque Didático',
        content: isStory
          ? 'Pause a leitura neste momento e convide os leitores a observarem os detalhes da cena e imaginarem qual decisão tomariam no lugar do protagonista.'
          : `Dica de aplicação: ao estudar "${cleanHeading}", resuma a ideia central em uma frase própria e conecte-a a uma situação prática do seu cotidiano.`,
      },
      {
        id: uid('blk'),
        type: 'slide',
        title: `Slide ${String(index + 1).padStart(2, '0')} · ${cleanHeading}`,
        content: `Síntese visual: 1) Conceito central · 2) Exemplo prático em ${topic} · 3) Ação recomendada`,
        slideVisualHint: isStory
          ? `Ilustração panorâmica colorida retratando "${cleanHeading}" com luz suave e traço editorial.`
          : `Layout limpo 16:9 com diagrama central sobre "${cleanHeading}", ícones vetoriais e destaque tipográfico.`,
      },
    ];

    if (!isStory) {
      blocks.push({
        id: uid('blk'),
        type: 'exercise',
        title: `Atividade Prática ${index + 1}`,
        content: 'Questão de fixação com gabarito comentado:',
        question: `Qual abordagem representa a melhor aplicação prática do tema "${cleanHeading}"?`,
        options: [
          'Estudar apenas definições isoladas sem conectar com situações reais.',
          `Combinar clareza conceitual, prática deliberada e revisão estruturada sobre ${topic}.`,
          'Pular etapas fundamentais e tentar aplicar técnicas avançadas sem planejamento.',
          'Acumular anotações sem testar o aprendizado em exercícios ou projetos.',
        ],
        correctIndex: 1,
        explanation:
          'A retenção duradoura acontece quando unimos compreensão estruturada, aplicação ativa em contexto real e revisão periódica.',
      });
    }

    return {
      id: uid('sec'),
      title: secTitle,
      subtitle: `Desenvolvimento estruturado · Público: ${blueprint.audience}`,
      durationOrTag:
        blueprint.format === 'course'
          ? `Aula 0${index + 1} · 25 min`
          : blueprint.format === 'slides'
          ? `Slides ${index * 3 + 1}–${index * 3 + 3}`
          : `${12 + index * 4} min leitura`,
      status: index === 0 ? 'pronto' : 'revisado',
      blocks,
    };
  });

  const formatLabels: Record<ProjectFormat, string> = {
    ebook: `${sections.length} capítulos`,
    course: `${sections.length} módulos`,
    workbook: `${sections.length} unidades`,
    slides: `${sections.length} blocos 16:9`,
  };

  return {
    id: uid('proj'),
    title: topic.length > 54 ? `${topic.slice(0, 51)}...` : topic,
    subtitle: `${blueprint.department} · Material estruturado para ${blueprint.audience}`,
    prompt: blueprint.prompt,
    department: blueprint.department,
    format: blueprint.format,
    audience: blueprint.audience,
    tone: blueprint.tone,
    language: 'pt-BR',
    badge: formatLabels[blueprint.format],
    coverTheme: pickCoverTheme(blueprint.department),
    updatedAt: 'Agora mesmo',
    isDemo: false,
    sections,
  };
}

export async function generateProjectWithHybridEngine(
  blueprint: GenerationBlueprint,
  settings: AIEngineSettings
): Promise<{ project: Project; usedProvider: 'local' | 'gemini' | 'openai'; fallbackNotice?: string }> {
  const outlineInstruction =
    blueprint.customOutline.length > 0
      ? `Siga exatamente estas ${blueprint.customOutline.length} seções: ${blueprint.customOutline.join(' | ')}.`
      : `Crie ${blueprint.sectionCount} seções completas.`;

  const promptText = `Tema: "${blueprint.prompt}".
Departamento: ${blueprint.department}.
Formato principal: ${blueprint.format}.
Público-alvo: ${blueprint.audience}.
Tom de voz: ${blueprint.tone}.
${outlineInstruction}
Idioma: Português do Brasil.`;

  // Attempt secure server-side AI proxy first when a cloud provider is selected
  if (settings.provider !== 'local') {
    try {
      const res = await fetch('/api/ai/generate-project', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ promptText }),
      });

      if (res.ok) {
        const data = await res.json();
        const raw = data.rawProject as Partial<Project> | undefined;
        if (raw && Array.isArray(raw.sections) && raw.sections.length > 0) {
          const base = buildLocalProject(blueprint);
          const normalizedSections: ProjectSection[] = raw.sections.map((s, idx) => ({
            id: uid('sec'),
            title: s.title || `Seção ${idx + 1}`,
            subtitle: s.subtitle || blueprint.department,
            durationOrTag: s.durationOrTag || `Seção 0${idx + 1}`,
            status: idx === 0 ? 'pronto' : 'revisado',
            blocks: Array.isArray(s.blocks)
              ? s.blocks.map((b) => ({
                  id: uid('blk'),
                  type: b.type || 'paragraph',
                  title: b.title,
                  content: b.content || '',
                  items: Array.isArray(b.items) ? b.items : undefined,
                  calloutVariant: b.calloutVariant || 'concept',
                  question: b.question,
                  options: Array.isArray(b.options) ? b.options : undefined,
                  correctIndex: typeof b.correctIndex === 'number' ? b.correctIndex : 0,
                  explanation: b.explanation,
                  slideVisualHint: b.slideVisualHint,
                }))
              : [],
          }));

          return {
            project: {
              ...base,
              title: raw.title || base.title,
              subtitle: raw.subtitle || base.subtitle,
              sections: normalizedSections,
            },
            usedProvider: data.provider || settings.provider,
          };
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Falha na conexão externa';
      return {
        project: buildLocalProject(blueprint),
        usedProvider: 'local',
        fallbackNotice: `API em nuvem indisponível (${msg}). Projeto gerado pelo Motor Local Inteligente.`,
      };
    }
  }

  await new Promise((r) => setTimeout(r, 320));
  return {
    project: buildLocalProject(blueprint),
    usedProvider: 'local',
  };
}

export function applyCopilotActionToProject(
  project: Project,
  activeSectionIndex: number,
  action: CopilotActionId
): { updatedProject: Project; summaryMessage: string } {
  const copy: Project = JSON.parse(JSON.stringify(project));
  const secIdx = Math.max(0, Math.min(copy.sections.length - 1, activeSectionIndex));
  const activeSection = copy.sections[secIdx];

  switch (action) {
    case 'organize': {
      copy.sections = copy.sections.map((sec, idx) => {
        const clean = sec.title.replace(
          /^(Capítulo|Módulo|Unidade|Seção|Cena|Bloco Visual)\s*\d+\s*·?\s*/i,
          ''
        );
        const prefix =
          copy.format === 'course'
            ? 'Módulo'
            : copy.format === 'slides'
            ? 'Slide Deck'
            : copy.format === 'workbook'
            ? 'Unidade'
            : 'Capítulo';
        return {
          ...sec,
          title: `${prefix} ${idx + 1} · ${clean}`,
          status: 'revisado',
        };
      });
      copy.updatedAt = 'Organizado pelo Copiloto';
      return {
        updatedProject: copy,
        summaryMessage: `Padronizei a numeração e hierarquia das ${copy.sections.length} seções de "${copy.title}".`,
      };
    }

    case 'summary': {
      const tocItems = copy.sections.map(
        (s, i) => `${String(i + 1).padStart(2, '0')}. ${s.title} — ${s.subtitle}`
      );
      activeSection.blocks.unshift({
        id: uid('blk'),
        type: 'keypoints',
        title: 'Sumário Executivo & Roteiro do Projeto',
        content: `Estrutura consolidada de "${copy.title}":`,
        items: tocItems,
      });
      copy.updatedAt = 'Sumário atualizado';
      return {
        updatedProject: copy,
        summaryMessage: `Criei e inseri um Sumário Executivo completo no topo de "${activeSection.title}".`,
      };
    }

    case 'exercises': {
      activeSection.blocks.push({
        id: uid('blk'),
        type: 'exercise',
        title: 'Novo Desafio Prático (Copiloto IA)',
        content: `Avaliação formativa sobre "${activeSection.title}":`,
        question: `Considerando o conteúdo de "${activeSection.title}", qual ação consolida melhor o aprendizado?`,
        options: [
          'Revisar os conceitos-chave e elaborar um exemplo prático aplicado ao próprio contexto.',
          'Fazer uma leitura superficial sem testar a compreensão.',
          'Ignorar os pontos-chave listados na seção.',
          'Memorizar termos isolados sem entender sua relação.',
        ],
        correctIndex: 0,
        explanation:
          'A aprendizagem ativa — explicar com suas próprias palavras e aplicar a um caso concreto — multiplica a retenção.',
      });
      copy.updatedAt = 'Exercício adicionado';
      return {
        updatedProject: copy,
        summaryMessage: `Adicionei uma nova atividade comentada com gabarito ao final de "${activeSection.title}".`,
      };
    }

    case 'improve': {
      activeSection.blocks = activeSection.blocks.map((blk) => {
        if (blk.type === 'paragraph' && blk.content.length < 420) {
          return {
            ...blk,
            content: `${blk.content.trim()} Além disso, essa abordagem favorece uma visão sistêmica do tema, permitindo conectar cada etapa com clareza editorial, fluidez de leitura e aplicação direta.`,
          };
        }
        return blk;
      });
      activeSection.status = 'pronto';
      copy.updatedAt = 'Texto refinado';
      return {
        updatedProject: copy,
        summaryMessage: `Refinei a fluidez, coesão editorial e clareza dos parágrafos em "${activeSection.title}" e marquei a seção como Pronta.`,
      };
    }

    case 'kids': {
      copy.audience = 'Crianças e jovens leitores (linguagem lúdica)';
      copy.tone = 'Lúdico, curioso e acolhedor';
      activeSection.blocks.unshift({
        id: uid('blk'),
        type: 'callout',
        calloutVariant: 'tip',
        title: 'Versão Explorador Júnior!',
        content: `Imagine que "${copy.title}" é um mapa de descobertas! Cada ideia aqui funciona como uma peça de montar: quando juntamos todas com curiosidade, entendemos como o mundo funciona de um jeito divertido!`,
      });
      copy.updatedAt = 'Adaptado para crianças';
      return {
        updatedProject: copy,
        summaryMessage: `Adaptei o público-alvo e adicionei uma introdução lúdica para crianças em "${activeSection.title}".`,
      };
    }

    case 'course': {
      copy.format = 'course';
      copy.badge = `${copy.sections.length} módulos`;
      copy.sections = copy.sections.map((sec, idx) => {
        const clean = sec.title.replace(/^(Capítulo|Módulo|Unidade|Seção|Cena)\s*\d+\s*·?\s*/i, '');
        const hasSlide = sec.blocks.some((b) => b.type === 'slide');
        const blocks = [...sec.blocks];
        if (!hasSlide) {
          blocks.push({
            id: uid('blk'),
            type: 'slide',
            title: `Slide da Aula 0${idx + 1} · ${clean}`,
            content: 'Objetivo da aula · Conceito central · Dinâmica prática em 3 passos',
            slideVisualHint: 'Quadro visual 16:9 com linha do tempo da aula e destaque de missão prática.',
          });
        }
        return {
          ...sec,
          title: `Módulo ${idx + 1} · ${clean}`,
          durationOrTag: `Aula 0${idx + 1} · 25 min`,
          blocks,
        };
      });
      copy.updatedAt = 'Transformado em curso';
      return {
        updatedProject: copy,
        summaryMessage: `Transformei "${copy.title}" em um Curso estruturado com módulos, duração de aula e slides de apoio!`,
      };
    }

    case 'spanish': {
      copy.language = 'es';
      copy.subtitle = `Versión en Español · ${copy.department}`;
      activeSection.blocks.unshift({
        id: uid('blk'),
        type: 'callout',
        calloutVariant: 'quote',
        title: 'Resumen en Español (Edición Bilingüe)',
        content: `Bienvenido al estudio de "${copy.title}". Esta sección presenta los conceptos fundamentales, puntos clave y actividades prácticas adaptados al español con claridad didáctica y enfoque aplicable.`,
      });
      copy.updatedAt = 'Edição Espanhol adicionada';
      return {
        updatedProject: copy,
        summaryMessage: `Adicionei o bloco editorial em Espanhol e marquei a edição bilíngue em "${activeSection.title}".`,
      };
    }
  }
}

export async function askCopilotChat(
  userMessage: string,
  activeProject: Project | null,
  activeSectionIndex: number,
  settings: AIEngineSettings
): Promise<{ reply: string; newBlock?: ContentBlock }> {
  const lower = userMessage.toLowerCase();
  const contextInfo = activeProject
    ? `Projeto aberto: "${activeProject.title}" (${activeProject.department}). Seção atual: "${
        activeProject.sections[activeSectionIndex]?.title || ''
      }".`
    : 'O usuário está na tela inicial do Universal Creator AI Studio.';

  if (settings.provider !== 'local') {
    try {
      const res = await fetch('/api/ai/copilot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ message: userMessage, contextInfo }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.reply) return { reply: data.reply };
      }
    } catch {
      // fallback below
    }
  }

  await new Promise((r) => setTimeout(r, 220));

  if (activeProject) {
    const sec = activeProject.sections[activeSectionIndex] || activeProject.sections[0];
    if (
      lower.includes('inserir') ||
      lower.includes('adicione') ||
      lower.includes('crie um parágrafo') ||
      lower.includes('exemplo')
    ) {
      const newBlock: ContentBlock = {
        id: uid('blk'),
        type: 'callout',
        calloutVariant: 'concept',
        title: 'Bloco Gerado pelo Copiloto IA',
        content: `Exemplo aplicado para "${sec.title}": considere um cenário prático em que ${userMessage.replace(
          /^(adicione|inserir|crie)\s*/i,
          ''
        )}. Estruture a execução em três passos: diagnóstico inicial, ação focada e revisão dos resultados.`,
      };
      return {
        reply: `Pronto! Criei e inseri um novo bloco de destaque em "${sec.title}" atendendo ao seu pedido.`,
        newBlock,
      };
    }

    return {
      reply: `Analisei "${activeProject.title}" (${sec.title}). Você pode gerar ilustrações IA, inserir falas de personagens, narrar o capítulo em voz alta ou pedir "Adicione um exemplo prático sobre..." para eu inserir na página!`,
    };
  }

  return {
    reply: `Ótima ideia! Digite "${userMessage}" na barra central e clique em "Gerar", ou explore os novos módulos de Imagens IA, Personagens e Narração de Voz na barra lateral.`,
  };
}
