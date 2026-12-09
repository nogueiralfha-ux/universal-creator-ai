import React, { RefObject } from 'react';
import { DEPARTMENTS, HERO_SUGGESTIONS } from '../data/catalog';
import { CreationMode, EditorTab, Project } from '../types/studio';

interface DashboardViewProps {
  prompt: string;
  mode: CreationMode;
  selectedDepartment: string;
  isGenerating: boolean;
  projects: Project[];
  promptInputRef: RefObject<HTMLInputElement>;
  onPromptChange: (val: string) => void;
  onModeChange: (mode: CreationMode) => void;
  onGenerateClick: () => void;
  onSelectDepartment: (deptName: string, samplePrompt: string) => void;
  onFillSuggestion: (promptText: string, deptName: string) => void;
  onOpenProject: (project: Project, tab?: EditorTab) => void;
  onViewAllProjects: () => void;
  onViewTemplates: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  prompt,
  mode,
  selectedDepartment,
  isGenerating,
  projects,
  promptInputRef,
  onPromptChange,
  onModeChange,
  onGenerateClick,
  onSelectDepartment,
  onFillSuggestion,
  onOpenProject,
  onViewAllProjects,
  onViewTemplates,
}) => {
  const primaryDepts = DEPARTMENTS.filter((d) => d.group === 'primary');
  const creativeDepts = DEPARTMENTS.filter((d) => d.group === 'creative');
  const recentProjects = projects.slice(0, 4);
  const latestProject = projects[0];

  return (
    <>
      <section className="hero">
        <h1>
          O que você quer <span className="gradient">criar</span> hoje?
        </h1>

        <div className="searchbox">
          <span className="search-icon" aria-hidden="true">
            ⌕
          </span>
          <input
            ref={promptInputRef}
            id="prompt"
            value={prompt}
            onChange={(e) => onPromptChange(e.target.value)}
            placeholder="Descreva sua ideia em poucas palavras (ex.: apostila de astronomia, curso de inglês, planner 2027)..."
            onKeyDown={(e) => {
              if (e.key === 'Enter') onGenerateClick();
            }}
            disabled={isGenerating}
          />
          {prompt && (
            <button
              type="button"
              className="clear-prompt-btn"
              onClick={() => onPromptChange('')}
              title="Limpar texto"
              aria-label="Limpar ideia"
            >
              ✕
            </button>
          )}
          <button
            type="button"
            className="generate"
            onClick={onGenerateClick}
            disabled={isGenerating}
          >
            {isGenerating ? '✦ Gerando...' : '✦  Gerar'}
          </button>
        </div>

        <div className="mode-row">
          <button
            type="button"
            className={mode === 'auto' ? 'sel' : ''}
            onClick={() => onModeChange('auto')}
          >
            ✦ Modo automático
          </button>
          <button
            type="button"
            className={mode === 'interactive' ? 'sel' : ''}
            onClick={() => onModeChange('interactive')}
          >
            ▧ Modo interativo (personalizar estrutura)
          </button>
          {selectedDepartment && (
            <span className="dept-chip-active">
              Depto: <b>{selectedDepartment}</b>
            </span>
          )}
        </div>

        <div className="suggestions">
          <span>Experimente:</span>
          {HERO_SUGGESTIONS.map((s) => (
            <button
              key={s.label}
              type="button"
              onClick={() => onFillSuggestion(s.prompt, s.department)}
            >
              {s.icon} {s.label}
            </button>
          ))}
        </div>
      </section>

      <section className="tools" aria-label="Ferramentas principais">
        {primaryDepts.map((dept) => (
          <button
            key={dept.id}
            type="button"
            className={`tool ${selectedDepartment === dept.deptName ? 'tool-selected' : ''}`}
            onClick={() => onSelectDepartment(dept.deptName, dept.samplePrompt)}
          >
            <span className={`symbol ${dept.colorClass}`}>{dept.symbol}</span>
            <b>{dept.name}</b>
            <small>{dept.subtitle}</small>
          </button>
        ))}
      </section>

      <div className="section-head">
        <div>
          <h2>Departamentos criativos</h2>
          <p>Escolha uma área para carregar uma sugestão pronta ou descreva qualquer outra ideia acima.</p>
        </div>
        <button type="button" onClick={onViewTemplates}>
          Ver modelos prontos →
        </button>
      </div>

      <section className="tools" aria-label="Departamentos criativos">
        {creativeDepts.map((dept) => (
          <button
            key={dept.id}
            type="button"
            className={`tool ${selectedDepartment === dept.deptName ? 'tool-selected' : ''}`}
            onClick={() => onSelectDepartment(dept.deptName, dept.samplePrompt)}
          >
            <span className={`symbol ${dept.colorClass}`}>{dept.symbol}</span>
            <b>{dept.name}</b>
            <small>{dept.subtitle}</small>
          </button>
        ))}
      </section>

      <div className="section-head">
        <div>
          <h2>Projetos recentes</h2>
          <p>Clique em qualquer projeto para abrir e editar capítulos, módulos, exercícios e slides.</p>
        </div>
        <button type="button" onClick={onViewAllProjects}>
          Ver todos ({projects.length}) →
        </button>
      </div>

      <section className="recent" id="recent">
        {recentProjects.map((proj) => (
          <article
            key={proj.id}
            className={`project theme-${proj.coverTheme}`}
            role="button"
            tabIndex={0}
            onClick={() => onOpenProject(proj)}
            onKeyDown={(e) => e.key === 'Enter' && onOpenProject(proj)}
          >
            {proj.coverImageUrl && (
              <img src={proj.coverImageUrl} alt="" className="cover-bg-artwork" />
            )}
            <div className="project-top">
              <span>{proj.badge}</span>
              <span className="editing">{proj.isDemo ? 'Exemplo' : 'Editável'}</span>
            </div>
            <div>
              <h3>{proj.title}</h3>
              <small>
                {proj.department} · {proj.updatedAt}
              </small>
            </div>
          </article>
        ))}
      </section>

      <div className="section-head">
        <div>
          <h2>Materiais e resultados</h2>
          <p>Visualize ou exporte seu projeto ativo em múltiplos formatos editoriais sincronizados.</p>
        </div>
        {latestProject && (
          <button type="button" onClick={() => onOpenProject(latestProject, 'document')}>
            Abrir editor de exportação →
          </button>
        )}
      </div>

      <section className="outputs">
        <article
          className="output clickable-output"
          role="button"
          tabIndex={0}
          onClick={() => latestProject && onOpenProject(latestProject, 'document')}
          onKeyDown={(e) => e.key === 'Enter' && latestProject && onOpenProject(latestProject, 'document')}
        >
          <div className="output-head">
            <b>📘 Apostila do aluno</b>
            <span className="ready">DISPONÍVEL</span>
          </div>
          <p>Conteúdo organizado em capítulos, destaques conceituais, exercícios e gabarito.</p>
          <div className="output-meta">
            <span>PDF / Impressão</span>
            <span>DOC</span>
            <span>Markdown</span>
          </div>
        </article>

        <article
          className="output clickable-output"
          role="button"
          tabIndex={0}
          onClick={() => latestProject && onOpenProject(latestProject, 'slides')}
          onKeyDown={(e) => e.key === 'Enter' && latestProject && onOpenProject(latestProject, 'slides')}
        >
          <div className="output-head">
            <b>🎓 Apresentação de aulas</b>
            <span className="ready">DISPONÍVEL</span>
          </div>
          <p>Slides 16:9 sincronizados com tópicos visuais, direção de arte e modo tela cheia.</p>
          <div className="output-meta">
            <span>Deck 16:9</span>
            <span>Tela Cheia</span>
            <span>PDF</span>
          </div>
        </article>

        <article
          className="output clickable-output"
          role="button"
          tabIndex={0}
          onClick={() => latestProject && onOpenProject(latestProject, 'modules')}
          onKeyDown={(e) => e.key === 'Enter' && latestProject && onOpenProject(latestProject, 'modules')}
        >
          <div className="output-head">
            <b>✦ Curso & Livro digital</b>
            <span className="ready">DISPONÍVEL</span>
          </div>
          <p>Estrutura modular de aulas, capa editorial personalizada, sumário e atividades.</p>
          <div className="output-meta">
            <span>Módulos</span>
            <span>PDF</span>
            <span>JSON</span>
          </div>
        </article>
      </section>
    </>
  );
};
