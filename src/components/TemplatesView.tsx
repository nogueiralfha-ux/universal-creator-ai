import React from 'react';
import { STARTER_TEMPLATES } from '../data/catalog';
import { ProjectFormat } from '../types/studio';

interface TemplatesViewProps {
  isGenerating: boolean;
  onUseTemplateAutomatic: (prompt: string, department: string, format: ProjectFormat) => void;
  onUseTemplateInteractive: (prompt: string, department: string) => void;
}

export const TemplatesView: React.FC<TemplatesViewProps> = ({
  isGenerating,
  onUseTemplateAutomatic,
  onUseTemplateInteractive,
}) => {
  return (
    <div className="library-view">
      <div className="library-header">
        <div>
          <span className="modal-kicker">▦ MODELOS PRONTOS DO ESTÚDIO</span>
          <h1>Comece com uma estrutura validada</h1>
          <p>Escolha um modelo editorial ou pedagógico para gerar imediatamente ou personalizar a ementa.</p>
        </div>
      </div>

      <div className="templates-grid">
        {STARTER_TEMPLATES.map((tpl) => (
          <article key={tpl.id} className="template-card">
            <div className="template-top">
              <span className="dept-tag">{tpl.department}</span>
              <span className="ready">{tpl.badge}</span>
            </div>
            <h3>{tpl.title}</h3>
            <p>{tpl.description}</p>
            <div className="template-prompt-preview">&ldquo;{tpl.prompt}&rdquo;</div>
            <div className="template-actions">
              <button
                type="button"
                className="generate"
                disabled={isGenerating}
                onClick={() => onUseTemplateAutomatic(tpl.prompt, tpl.department, tpl.format)}
              >
                ✦ Gerar agora
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => onUseTemplateInteractive(tpl.prompt, tpl.department)}
              >
                ▧ Personalizar
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};
