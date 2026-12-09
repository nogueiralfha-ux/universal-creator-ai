# Universal Creator AI — Studio

Estúdio criativo inteligente desenvolvido em **React + TypeScript + Vite (SPA/PWA)** a partir da referência visual oficial, com **Motor Híbrido de Criação por IA**, **Copiloto IA Interativo** e **Editor Estruturado Multi-formato** (Capítulos/Apostilas, Módulos de Curso e Slides 16:9).

## Principais Funcionalidades

- **Dashboard Studio Fiel à Referência**: Barra central de criação, seleção entre **Modo Automático** (1 clique) e **Modo Interativo** (planejamento guiado de público-alvo, tom, formato e capítulos), 10 departamentos criativos, projetos recentes editáveis e cartões de saída.
- **Motor Híbrido de IA**:
  - **Motor Local Inteligente**: Funciona instantaneamente (inclusive offline), gerando capítulos, módulos, quadros de planejamento, slides 16:9 e exercícios com gabarito comentado.
  - **Integração Opcional em Nuvem**: Suporte nativo a **Google Gemini API** (`gemini-2.5-flash`) e **OpenAI API** (`gpt-4o-mini`), com fallback automático para o motor local.
- **Editor Estruturado Completo**:
  - **Capítulos & Apostila**: Edição inline de títulos, parágrafos, destaques didáticos, listas-chave, matrizes de planner, quadros de slide e exercícios interativos (com modo de teste e edição de gabarito).
  - **Módulos de Curso**: Visão panorâmica da trilha pedagógica, status (`rascunho`, `revisado`, `pronto`) e estatísticas por aula.
  - **Slides 16:9 + Tela Cheia**: Deck visual sincronizado automaticamente com o conteúdo do projeto e modo de apresentação em tela cheia.
- **Copiloto IA Contextual**: Aplica transformações reais diretamente no projeto aberto (organizar estrutura, criar sumário executivo, adicionar exercícios, refinar texto, adaptar para crianças, converter em curso ou adicionar edição em espanhol), com botão **Desfazer** e chat interativo capaz de inserir novos blocos na página.
- **Exportação Real**: Impressão / **PDF diagramado** (`@media print`), **Documento Word (`.doc`)**, **Markdown (`.md`)** e backup/importação **JSON (`.ucai.json`)**.
- **Segurança & PWA**: `.gitignore` configurado contra vazamento de `.env`, Content Security Policy (CSP), chaves de API isoladas em `sessionStorage`, aviso de modo offline e manifesto PWA instalável.

## Como Executar Localmente

```bash
npm install
npm run dev
```

Para gerar a versão de produção:

```bash
npm run build
npm run preview
```

## Configuração Opcional de Chaves de API

Você pode configurar chaves diretamente pelo botão **⚙ Configurar** no painel **Motor de Criação** (salvas apenas na sessão atual) ou copiar `.env.example` para `.env`:

```env
VITE_GEMINI_API_KEY=sua_chave_aqui
VITE_OPENAI_API_KEY=sua_chave_aqui
```
