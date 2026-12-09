import React, { useRef, useState } from 'react';
import { Project } from '../types/studio';
import { exportProjectToJson } from '../utils/exporters';

interface ProjectsLibraryViewProps {
  projects: Project[];
  onOpenProject: (project: Project) => void;
  onDuplicateProject: (project: Project) => void;
  onDeleteProject: (projectId: string) => void;
  onImportProject: (project: Project) => void;
  onCreateNew: () => void;
}

export const ProjectsLibraryView: React.FC<ProjectsLibraryViewProps> = ({
  projects,
  onOpenProject,
  onDuplicateProject,
  onDeleteProject,
  onImportProject,
  onCreateNew,
}) => {
  const [search, setSearch] = useState('');
  const [filterFormat, setFilterFormat] = useState<string>('all');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const filtered = projects.filter((p) => {
    const matchesSearch =
      p.title.toLowerCase().includes(search.toLowerCase()) ||
      p.department.toLowerCase().includes(search.toLowerCase()) ||
      p.subtitle.toLowerCase().includes(search.toLowerCase());
    const matchesFormat = filterFormat === 'all' || p.format === filterFormat;
    return matchesSearch && matchesFormat;
  });

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as Project;
        if (parsed && parsed.title && Array.isArray(parsed.sections)) {
          onImportProject(parsed);
        }
      } catch {
        // invalid json handled silently
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="library-view">
      <div className="library-header">
        <div>
          <span className="modal-kicker">▤ BIBLIOTECA DO WORKSPACE</span>
          <h1>Meus Projetos ({projects.length})</h1>
          <p>Gerencie, duplique, exporte backups ou continue editando qualquer criação.</p>
        </div>
        <div className="library-actions">
          <input
            ref={fileInputRef}
            type="file"
            accept=".json"
            style={{ display: 'none' }}
            onChange={handleFileImport}
          />
          <button
            type="button"
            className="btn-secondary"
            onClick={() => fileInputRef.current?.click()}
          >
            ↑ Importar JSON
          </button>
          <button type="button" className="generate" onClick={onCreateNew}>
            ＋ Novo projeto
          </button>
        </div>
      </div>

      <div className="library-filters">
        <input
          type="text"
          className="field-input"
          placeholder="Buscar por título ou departamento..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          className="field-input filter-select"
          value={filterFormat}
          onChange={(e) => setFilterFormat(e.target.value)}
        >
          <option value="all">Todos os formatos</option>
          <option value="ebook">Livros & E-books</option>
          <option value="course">Cursos & Módulos</option>
          <option value="workbook">Apostilas & Planners</option>
          <option value="slides">Apresentações (Slides)</option>
        </select>
      </div>

      <div className="library-grid">
        {filtered.map((proj) => (
          <div key={proj.id} className="library-card">
            <div
              className={`library-card-banner theme-${proj.coverTheme}`}
              onClick={() => onOpenProject(proj)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === 'Enter' && onOpenProject(proj)}
            >
              <div className="project-top">
                <span>{proj.badge}</span>
                <span className="editing">{proj.format.toUpperCase()}</span>
              </div>
              <h3>{proj.title}</h3>
            </div>
            <div className="library-card-body">
              <small className="dept-tag">{proj.department}</small>
              <p>{proj.subtitle}</p>
              <div className="library-card-footer">
                <button
                  type="button"
                  className="btn-open-editor"
                  onClick={() => onOpenProject(proj)}
                >
                  ✧ Abrir Editor
                </button>
                <div className="card-mini-btns">
                  <button
                    type="button"
                    title="Duplicar projeto"
                    onClick={() => onDuplicateProject(proj)}
                  >
                    ⧉
                  </button>
                  <button
                    type="button"
                    title="Baixar backup JSON"
                    onClick={() => exportProjectToJson(proj)}
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    className="danger-mini"
                    title="Excluir projeto"
                    onClick={() => onDeleteProject(proj.id)}
                  >
                    ✕
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
