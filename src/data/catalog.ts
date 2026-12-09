import { Project, ProjectFormat } from '../types/studio';

export interface DepartmentItem {
  id: string;
  name: string;
  deptName: string;
  subtitle: string;
  symbol: string;
  colorClass: 'purple' | 'blue' | 'pink' | 'teal' | 'gold';
  group: 'primary' | 'creative';
  defaultFormat: ProjectFormat;
  samplePrompt: string;
}

export const DEPARTMENTS: DepartmentItem[] = [
  {
    id: 'books',
    name: 'Livros e e-books',
    deptName: 'Editora e publicações',
    subtitle: 'Do texto ao livro completo',
    symbol: '▣',
    colorClass: 'purple',
    group: 'primary',
    defaultFormat: 'ebook',
    samplePrompt: 'Crie um e-book completo sobre produtividade consciente e foco profundo com capítulos práticos',
  },
  {
    id: 'courses',
    name: 'Cursos e aulas',
    deptName: 'Escola e cursos',
    subtitle: 'Estruture módulos e lições',
    symbol: '♙',
    colorClass: 'blue',
    group: 'primary',
    defaultFormat: 'course',
    samplePrompt: 'Crie um curso prático de comunicação assertiva e oratória em 4 módulos com exercícios',
  },
  {
    id: 'school',
    name: 'Material escolar',
    deptName: 'Material escolar',
    subtitle: 'Atividades e avaliações',
    symbol: '✣',
    colorClass: 'pink',
    group: 'primary',
    defaultFormat: 'workbook',
    samplePrompt: 'Crie uma apostila de ciências sobre ecossistemas brasileiros para o ensino fundamental com atividades',
  },
  {
    id: 'anatomy',
    name: 'Atlas e anatomia',
    deptName: 'Ciências e anatomia',
    subtitle: 'Conteúdo visual científico',
    symbol: '⚕',
    colorClass: 'teal',
    group: 'primary',
    defaultFormat: 'ebook',
    samplePrompt: 'Crie um guia didático ilustrado sobre o sistema cardiovascular e respiratório humano',
  },
  {
    id: 'maps',
    name: 'Mapas e infográficos',
    deptName: 'Mapas e geografia',
    subtitle: 'Conhecimento em imagens',
    symbol: '◎',
    colorClass: 'gold',
    group: 'primary',
    defaultFormat: 'slides',
    samplePrompt: 'Crie uma apresentação visual sobre biomas mundiais, clima e geopolítica contemporânea',
  },
  {
    id: 'planners',
    name: 'Agendas e planners',
    deptName: 'Agendas e planners',
    subtitle: 'Planejamento e organização',
    symbol: '▦',
    colorClass: 'purple',
    group: 'creative',
    defaultFormat: 'workbook',
    samplePrompt: 'Crie uma agenda anual elegante com metas trimestrais, rotina semanal e rastreador de hábitos',
  },
  {
    id: 'languages',
    name: 'Idiomas',
    deptName: 'Idiomas',
    subtitle: 'Inglês, espanhol e outros',
    symbol: '文',
    colorClass: 'blue',
    group: 'creative',
    defaultFormat: 'course',
    samplePrompt: 'Crie um curso de inglês para iniciantes focado em conversação do dia a dia e viagens',
  },
  {
    id: 'biblical',
    name: 'Estudos bíblicos',
    deptName: 'Estudos bíblicos',
    subtitle: 'Bíblia, teologia e discipulado',
    symbol: '✧',
    colorClass: 'gold',
    group: 'creative',
    defaultFormat: 'workbook',
    samplePrompt: 'Crie uma série de estudos sobre sabedoria nos Provérbios com contexto histórico e perguntas de reflexão',
  },
  {
    id: 'stories',
    name: 'Histórias e aventuras',
    deptName: 'Histórias e aventuras',
    subtitle: 'Contos e livros ilustrados',
    symbol: '◈',
    colorClass: 'pink',
    group: 'creative',
    defaultFormat: 'ebook',
    samplePrompt: 'Crie uma história infantil ilustrada sobre dois irmãos explorando uma biblioteca mágica submersa',
  },
  {
    id: 'business',
    name: 'Negócios',
    deptName: 'Negócios e apresentações',
    subtitle: 'Relatórios e apresentações',
    symbol: '▥',
    colorClass: 'teal',
    group: 'creative',
    defaultFormat: 'slides',
    samplePrompt: 'Crie uma apresentação executiva de lançamento de produto digital com plano estratégico de 90 dias',
  },
];

export const HERO_SUGGESTIONS = [
  {
    icon: '✧',
    label: 'Agenda anual elegante',
    prompt: 'Crie uma agenda anual elegante com metas, planejamento mensal e rotina semanal',
    department: 'Agendas e planners',
  },
  {
    icon: '🌐',
    label: 'Curso de inglês',
    prompt: 'Crie um curso de inglês para iniciantes com diálogos práticos, vocabulário e exercícios',
    department: 'Idiomas',
  },
  {
    icon: '✦',
    label: 'Apostila de ciências',
    prompt: 'Crie uma apostila de ciências para o ensino fundamental sobre o corpo humano e natureza',
    department: 'Material escolar',
  },
  {
    icon: '◈',
    label: 'História de aventura',
    prompt: 'Crie uma história infantil de aventura ilustrada com lições de coragem e amizade',
    department: 'Histórias e aventuras',
  },
];

export const STARTER_TEMPLATES = [
  {
    id: 'tpl-ebook-editorial',
    title: 'E-book Editorial Completo',
    department: 'Editora e publicações',
    format: 'ebook' as ProjectFormat,
    badge: '5 capítulos · PDF/DOC',
    description: 'Estrutura pronta com introdução cativante, capítulos aprofundados, destaques conceituais e conclusão prática.',
    prompt: 'Crie um e-book completo sobre liderança criativa e gestão do tempo para equipes modernas',
  },
  {
    id: 'tpl-curso-modulos',
    title: 'Curso Estruturado em Módulos',
    department: 'Escola e cursos',
    format: 'course' as ProjectFormat,
    badge: '4 módulos + quizzes',
    description: 'Trilha pedagógica progressiva com objetivos de aprendizagem, explicação clara, slides de apoio e avaliação.',
    prompt: 'Crie um curso estruturado de educação financeira pessoal do zero aos primeiros investimentos',
  },
  {
    id: 'tpl-apostila-escolar',
    title: 'Apostila Didática com Exercícios',
    department: 'Material escolar',
    format: 'workbook' as ProjectFormat,
    badge: 'Teoria + Gabarito',
    description: 'Material pronto para sala de aula ou estudo individual com quadros-resumo e questões comentadas.',
    prompt: 'Crie uma apostila didática sobre energias renováveis e sustentabilidade para estudantes',
  },
  {
    id: 'tpl-planner-anual',
    title: 'Planner & Agenda de Metas',
    department: 'Agendas e planners',
    format: 'workbook' as ProjectFormat,
    badge: 'Tabelas + Rituais',
    description: 'Planejamento anual, trimestral e semanal com matrizes de prioridades e revisão de hábitos.',
    prompt: 'Crie um planner anual minimalista e elegante para organização pessoal, estudos e bem-estar',
  },
  {
    id: 'tpl-slides-aula',
    title: 'Apresentação de Aulas & Pitch',
    department: 'Negócios e apresentações',
    format: 'slides' as ProjectFormat,
    badge: 'Deck 16:9 interativo',
    description: 'Sequência visual de slides com roteiro do apresentador, tópicos-chave e síntese visual.',
    prompt: 'Crie uma apresentação executiva sobre transformação digital e inteligência artificial aplicada',
  },
  {
    id: 'tpl-livro-infantil',
    title: 'Conto Ilustrado Infantil',
    department: 'Histórias e aventuras',
    format: 'ebook' as ProjectFormat,
    badge: 'Cenas + Direção de arte',
    description: 'Narrativa dividida em cenas encantadoras com sugestões visuais de ilustração e atividades de leitura.',
    prompt: 'Crie uma história infantil ilustrada sobre uma pequena inventora que construiu um farol de estrelas',
  },
];

export const INITIAL_PROJECTS: Project[] = [
  {
    id: 'demo-atlas-anatomia',
    title: 'Atlas de Anatomia Humana',
    subtitle: 'Guia visual integrado dos sistemas vitais, fisiologia e correlações clínicas',
    prompt: 'Crie um Atlas de Anatomia Humana didático com capítulos visuais e exercícios de fixação',
    department: 'Ciências e anatomia',
    format: 'ebook',
    audience: 'Estudantes de saúde e ensino médio avançado',
    tone: 'Científico, claro e visual',
    language: 'pt-BR',
    badge: '03 capítulos',
    coverTheme: 'midnight',
    coverImageUrl:
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b2/Diagram_of_the_human_heart_%28cropped%29_pt.svg/1280px-Diagram_of_the_human_heart_%28cropped%29_pt.svg.png',
    updatedAt: 'Hoje · Atlas Ilustrado Real',
    isDemo: true,
    sections: [
      {
        id: 'sec-anat-1',
        title: 'Capítulo 1 · Arquitetura do Corpo e Sistema Esquelético',
        subtitle: 'Planos anatômicos, eixos de movimento e estrutura óssea axial e apendicular',
        durationOrTag: '18 min leitura',
        status: 'pronto',
        blocks: [
          {
            id: 'b-anat-1',
            type: 'heading',
            content: 'Fundamentos da Organização Anatômica',
          },
          {
            id: 'b-anat-2',
            type: 'paragraph',
            content:
              'O corpo humano funciona como uma obra de engenharia biológica integrada. Com 206 ossos no indivíduo adulto, o sistema esquelético oferece sustentação mecânica, proteção a órgãos nobres, reserva mineral de cálcio e fósforo e atuação conjunta com a musculatura.',
          },
          {
            id: 'b-anat-img-1',
            type: 'image',
            title: 'Prancha Anatômica · Sistema Esquelético Humano',
            content: 'Visão anterior completa do esqueleto axial e apendicular humano (Atlas Científico Real).',
            imageUrl:
              'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/ca/Human_skeleton_front_en.svg/1280px-Human_skeleton_front_en.svg.png',
            imagePrompt: 'Esqueleto humano completo visão anterior anatomia',
            imageStyle: 'scientific',
            imageSourceMode: 'atlas',
            imageIsDiagram: true,
            imageSourceLabel: 'Atlas Científico Real (Wikimedia)',
          },
          {
            id: 'b-anat-3',
            type: 'callout',
            calloutVariant: 'concept',
            title: 'Correlação Clínica Essencial',
            content:
              'A medula óssea vermelha, presente no esterno, vértebras e epífises de ossos longos, é responsável pela hematopoiese — a produção contínua de hemácias, leucócitos e plaquetas.',
          },
          {
            id: 'b-anat-4',
            type: 'keypoints',
            title: 'Divisão Estrutural do Esqueleto',
            content: 'Principais agrupamentos para estudo sistemático:',
            items: [
              'Esqueleto Axial (80 ossos): crânio, coluna vertebral, costelas e esterno.',
              'Esqueleto Apendicular (126 ossos): cinturas escapular e pélvica, membros superiores e inferiores.',
              'Articulações Sinoviais: cápsula articular, líquido sinovial e cartilagem hialina de baixo atrito.',
            ],
          },
          {
            id: 'b-anat-5',
            type: 'slide',
            title: 'Prancha Visual 01 · Planos Anatômicos',
            content: 'Sagital (direita/esquerda) · Frontal ou Coronal (anterior/posterior) · Transversal (superior/inferior)',
            slideVisualHint: 'Diagrama vetorial do corpo em posição anatômica com três planos translúcidos coloridos.',
          },
          {
            id: 'b-anat-6',
            type: 'exercise',
            title: 'Verificação de Aprendizagem',
            content: 'Teste rápido sobre o Capítulo 1',
            question: 'Qual estrutura abaixo pertence exclusivamente ao esqueleto axial?',
            options: [
              'Clavícula e escápula',
              'Esterno e coluna vertebral',
              'Fêmur e patela',
              'Úmero e rádio',
            ],
            correctIndex: 1,
            explanation: 'O esterno e a coluna vertebral compõem o eixo central protetor do esqueleto axial.',
          },
        ],
      },
      {
        id: 'sec-anat-2',
        title: 'Capítulo 2 · Sistema Cardiovascular e Dinâmica Sanguínea',
        subtitle: 'Câmaras cardíacas, pequena e grande circulação e condução elétrica',
        durationOrTag: '22 min leitura',
        status: 'pronto',
        blocks: [
          {
            id: 'b-anat-7',
            type: 'heading',
            content: 'O Coração como Bomba Dupla Sincronizada',
          },
          {
            id: 'b-anat-8',
            type: 'paragraph',
            content:
              'Localizado no mediastino médio, o coração impulsiona cerca de 5 litros de sangue por minuto em repouso. O lado direito direciona sangue venoso aos pulmões para hematose, enquanto o lado esquerdo distribui sangue oxigenado sob alta pressão para todos os tecidos.',
          },
          {
            id: 'b-anat-img-2',
            type: 'image',
            title: 'Diagrama Anatômico em Português · Coração Humano',
            content: 'Anatomia interna do coração humano com átrios, ventrículos, valvas, aorta e artéria pulmonar.',
            imageUrl:
              'https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b2/Diagram_of_the_human_heart_%28cropped%29_pt.svg/1280px-Diagram_of_the_human_heart_%28cropped%29_pt.svg.png',
            imagePrompt: 'Diagrama do coração humano sistema cardiovascular',
            imageStyle: 'scientific',
            imageSourceMode: 'atlas',
            imageIsDiagram: true,
            imageSourceLabel: 'Atlas Científico Real (Português)',
          },
          {
            id: 'b-anat-9',
            type: 'slide',
            title: 'Prancha Visual 02 · Ciclo Cardíaco (Sístole e Diástole)',
            content: 'Nó sinoatrial → Nó atrioventricular → Feixe de His → Fibras de Purkinje',
            slideVisualHint: 'Corte frontal do coração destacando fluxo azul/vermelho e traçado de ECG sincronizado.',
          },
        ],
      },
      {
        id: 'sec-anat-3',
        title: 'Capítulo 3 · Sistema Nervoso e Integração Sensorial',
        subtitle: 'Encéfalo, medula espinhal, sinapses e neuroplasticidade',
        durationOrTag: '20 min leitura',
        status: 'revisado',
        blocks: [
          {
            id: 'b-anat-10',
            type: 'heading',
            content: 'Comando Central e Redes Neurais',
          },
          {
            id: 'b-anat-11',
            type: 'paragraph',
            content:
              'O sistema nervoso central processa estímulos internos e ambientais em milissegundos por meio de sinais eletroquímicos. A comunicação sináptica mediada por neurotransmissores sustenta a memória, a coordenação motora fina e a homeostase.',
          },
          {
            id: 'b-anat-img-3',
            type: 'image',
            title: 'Prancha Anatômica · Lobos Cerebrais e Encéfalo',
            content: 'Divisão anatômica dos lobos frontal, parietal, temporal, occipital e cerebelo.',
            imageUrl:
              'https://thumb.wikimedia.org/wikipedia/commons/thumb/2/2c/Diagram_showing_the_lobes_of_the_brain_CRUK_308.svg/1280px-Diagram_showing_the_lobes_of_the_brain_CRUK_308.svg.png',
            imagePrompt: 'Lobos cerebrais encéfalo sistema nervoso central',
            imageStyle: 'scientific',
            imageSourceMode: 'atlas',
            imageIsDiagram: true,
            imageSourceLabel: 'Atlas Científico Real (Wikimedia)',
          },
          {
            id: 'b-anat-12',
            type: 'callout',
            calloutVariant: 'tip',
            title: 'Dica de Estudo Visual',
            content:
              'Associe cada lobo cerebral à sua função predominante: Frontal (planejamento e motricidade), Parietal (sensibilidade tátil), Temporal (audição e memória) e Occipital (visão).',
          },
        ],
      },
    ],
  },
  {
    id: 'demo-ingles-zero',
    title: 'Inglês do Zero',
    subtitle: 'Curso comunicativo prático com diálogos reais, pronúncia guiada e missões diárias',
    prompt: 'Crie um curso de inglês para iniciantes focado em situações reais',
    department: 'Idiomas',
    format: 'course',
    audience: 'Iniciantes absolutos (Nível A1)',
    tone: 'Acolhedor, prático e motivador',
    language: 'pt-BR',
    badge: '4 módulos',
    coverTheme: 'plum',
    updatedAt: 'Hoje · Exemplo editável',
    isDemo: true,
    sections: [
      {
        id: 'sec-eng-1',
        title: 'Módulo 1 · Primeiras Conexões e Apresentações',
        subtitle: 'Cumprimentos naturais, verbo To Be em contexto e soletração útil',
        durationOrTag: 'Aula 01 · 25 min',
        status: 'pronto',
        blocks: [
          {
            id: 'b-eng-1',
            type: 'heading',
            content: 'Apresentando-se com Confiança desde o Primeiro Dia',
          },
          {
            id: 'b-eng-2',
            type: 'paragraph',
            content:
              'Em vez de decorar listas isoladas, aprendemos blocos prontos de conversação (chunks). Assim você já consegue cumprimentar, dizer sua origem e perguntar sobre a outra pessoa com naturalidade.',
          },
          {
            id: 'b-eng-3',
            type: 'keypoints',
            title: 'Expressões-Chave do Módulo',
            content: 'Pratique em voz alta:',
            items: [
              'Hi! Nice to meet you. I am [Nome], and I am from Brazil.',
              'What do you do? — I work with design / I am a student.',
              'Could you repeat that, please? (Poderia repetir, por favor?)',
            ],
          },
          {
            id: 'b-eng-4',
            type: 'slide',
            title: 'Slide da Aula · Diálogo no Café Internacional',
            content: 'A: Hi, is this seat free? · B: Yes, go ahead! Where are you from? · A: I am from São Paulo.',
            slideVisualHint: 'Cena limpa de cafeteria moderna com balões de fala bilingues e guia fonético.',
          },
          {
            id: 'b-eng-5',
            type: 'exercise',
            title: 'Prática Rápida de Conversação',
            content: 'Escolha a resposta mais natural para o diálogo:',
            question: 'Alguém pergunta: "Nice to meet you! Where are you from?" Qual é a melhor resposta?',
            options: [
              'I have 25 years.',
              'Nice to meet you too! I am from Brazil.',
              'Yes, please thank you.',
              'My name are Lucas.',
            ],
            correctIndex: 1,
            explanation: 'Usamos "Nice to meet you too!" para retribuir e "I am from..." para indicar origem.',
          },
        ],
      },
      {
        id: 'sec-eng-2',
        title: 'Módulo 2 · Rotina, Horários e Hábitos Diários',
        subtitle: 'Simple Present na prática para descrever seu dia e trabalho',
        durationOrTag: 'Aula 02 · 30 min',
        status: 'pronto',
        blocks: [
          {
            id: 'b-eng-6',
            type: 'heading',
            content: 'Descrevendo seu Dia em Inglês',
          },
          {
            id: 'b-eng-7',
            type: 'paragraph',
            content:
              'Verbos de ação como wake up, start work, have lunch e study permitem narrar toda a sua semana de maneira objetiva. Combine-os com marcadores de frequência como usually, always e on Mondays.',
          },
        ],
      },
    ],
  },
  {
    id: 'demo-agenda-2027',
    title: 'Agenda de Planejamento',
    subtitle: 'Planner 2027 com visão estratégica anual, metas trimestrais e ritual semanal',
    prompt: 'Crie uma agenda anual elegante com metas e calendário',
    department: 'Agendas e planners',
    format: 'workbook',
    audience: 'Profissionais, criadores e estudantes',
    tone: 'Elegante, inspirador e minimalista',
    language: 'pt-BR',
    badge: 'Planner 2027',
    coverTheme: 'ocean',
    updatedAt: 'Hoje · Exemplo editável',
    isDemo: true,
    sections: [
      {
        id: 'sec-plan-1',
        title: 'Seção 1 · Bússola Anual e Visão 2027',
        subtitle: 'Definição de áreas prioritárias, palavra do ano e metas mensuráveis',
        durationOrTag: 'Planejamento Anual',
        status: 'pronto',
        blocks: [
          {
            id: 'b-plan-1',
            type: 'heading',
            content: 'Clareza Antes da Velocidade',
          },
          {
            id: 'b-plan-2',
            type: 'paragraph',
            content:
              'Um grande ano não nasce de uma agenda lotada, mas de prioridades bem escolhidas. Reserve 30 minutos tranquilos para preencher seus três pilares centrais: Carreira & Projetos, Saúde & Energia e Relações & Crescimento.',
          },
          {
            id: 'b-plan-3',
            type: 'planner',
            title: 'Matriz Trimestral de Metas (Q1 a Q4)',
            content: 'Preencha uma meta-farol por trimestre:',
            items: [
              '1º Trimestre (Jan–Mar): Estruturar base, rotina matinal e projeto principal.',
              '2º Trimestre (Abr–Jun): Consistência, expansão de habilidades e revisão de meio de ano.',
              '3º Trimestre (Jul–Set): Execução profunda e lançamento de entregas estratégicas.',
              '4º Trimestre (Out–Dez): Consolidação, celebração de conquistas e descanso intencional.',
            ],
          },
          {
            id: 'b-plan-4',
            type: 'callout',
            calloutVariant: 'quote',
            title: 'Ritual de Domingo (15 minutos)',
            content:
              '1. O que deu certo na semana que passou? · 2. Quais são as 3 entregas inegociáveis da nova semana? · 3. O que posso simplificar ou delegar?',
          },
        ],
      },
    ],
  },
  {
    id: 'demo-aventura-floresta',
    title: 'Aventura na Floresta',
    subtitle: 'Livro infantil ilustrado sobre curiosidade científica, amizade e respeito à natureza',
    prompt: 'Crie uma história infantil de aventura ilustrada na floresta luminosa',
    department: 'Histórias e aventuras',
    format: 'ebook',
    audience: 'Crianças de 6 a 10 anos e leitura em família',
    tone: 'Lúdico, poético e imaginativo',
    language: 'pt-BR',
    badge: 'Livro ilustrado',
    coverTheme: 'royal',
    updatedAt: 'Hoje · Exemplo editável',
    isDemo: true,
    sections: [
      {
        id: 'sec-story-1',
        title: 'Cena 1 · O Mapa das Folhas Douradas',
        subtitle: 'Lia e seu pequeno robô de madeira encontram uma trilha secreta no quintal',
        durationOrTag: 'Páginas 01–06',
        status: 'pronto',
        blocks: [
          {
            id: 'b-story-1',
            type: 'heading',
            content: 'Quando o Vento Sussurrou um Segredo',
          },
          {
            id: 'b-story-2',
            type: 'paragraph',
            content:
              'Naquela tarde de outono, Lia notou que as folhas da velha figueira não caíam ao acaso: elas pousavam em fila, brilhando como pequenos lampiões âmbar. Ao seu lado, Tico — uma corujinha mecânica movida a corda — inclinou a cabeça curioso.',
          },
          {
            id: 'b-story-3',
            type: 'slide',
            title: 'Ilustração Dupla · A Entrada do Bosque Luminoso',
            content: 'Paleta aquarelada em verde-musgo, violeta suave e pontos dourados de vaga-lumes.',
            slideVisualHint: 'Menina de capa amarela segurando lanterna diante de árvores gigantes com raízes em arco.',
          },
          {
            id: 'b-story-4',
            type: 'callout',
            calloutVariant: 'tip',
            title: 'Conversa Após a Leitura',
            content:
              'Pergunte à criança: "Se você encontrasse uma trilha mágica perto de casa, quem você convidaria para explorar junto com você?"',
          },
        ],
      },
    ],
  },
];
