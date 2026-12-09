import React, { useEffect, useState } from 'react';
import { DEPARTMENTS } from '../data/catalog';
import {
  buildSuggestedOutline,
  extractCleanTopic,
  inferBlueprintFromPrompt,
} from '../services/aiEngine';
import { GenerationBlueprint, ProjectFormat } from '../types/studio';

interface InteractiveWizardModalProps {
  isOpen: boolean;
  initialPrompt: string;
  initialDepartment?: string;
  isGenerating: boolean;
  onClose: () => void;
  onConfirmGenerate: (blueprint: GenerationBlueprint) => void;
}

export const InteractiveWizardModal: React.FC<InteractiveWizardModalProps> = ({
  isOpen,
  initialPrompt,
  initialDepartment,
  isGenerating,
  onClose,
  onConfirmGenerate,
}) => {
  const [prompt, setPrompt] = useState(initialPrompt);
  const [department, setDepartment] = useState(initialDepartment || 'Editora e publicações');
  const [format, setFormat] = useState<ProjectFormat>('ebook');
  const [audience, setAudience] = useState('Estudantes, profissionais e criadores');
  const [tone, setTone] = useState('Didático, claro e bem estruturado');
  const [sectionCount, setSectionCount] = useState(4);
  const [outline, setOutline] = useState<string[]>([]);

  useEffect(() => {
    if (isOpen) {
      const inferred = inferBlueprintFromPrompt(
        initialPrompt || 'Projeto Criativo Personalizado',
        initialDepartment
      );
      setPrompt(inferred.prompt);
      setDepartment(inferred.department);
      setFormat(inferred.format);
      setAudience(inferred.audience);
      setTone(inferred.tone);
      setSectionCount(inferred.sectionCount);
      setOutline(inferred.customOutline);
    }
  }, [isOpen, initialPrompt, initialDepartment]);

  if (!isOpen) return null;

  const handleRefreshOutline = (newFormat = format, newDept = department, newCount = sectionCount) => {
    const topic = extractCleanTopic(prompt);
    setOutline(buildSuggestedOutline(topic, newFormat, newDept, newCount));
  };

  const handleOutlineItemChange = (index: number, value: string) => {
    setOutline((prev) => prev.map((item, idx) => (idx === index ? value : item)));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onConfirmGenerate({
      prompt: prompt.trim() || 'Projeto Criativo Personalizado',
      department,
      format,
      audience,
      tone,
      sectionCount: outline.length,
      customOutline: outline.filter((line) => line.trim().length > 0),
    });
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="wizard-title">
      <div className="modal-card wizard-modal">
        <div className="modal-header">
          <div>
            <span className="modal-kicker">▧ MODO INTERATIVO · PLANEJAMENTO GUIADO</span>
            <h2 id="wizard-title">Personalize a estrutura antes de gerar</h2>
          </div>
          <button type="button" className="icon-close" onClick={onClose} aria-label="Fechar">
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="wizard-body">
          <label className="field-label">
            Ideia / Tema do Projeto
            <input
              type="text"
              className="field-input"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              required
            />
          </label>

          <div className="wizard-grid-2">
            <label className="field-label">
              Departamento Criativo
              <select
                className="field-input"
                value={department}
                onChange={(e) => {
                  const val = e.target.value;
                  setDepartment(val);
                  handleRefreshOutline(format, val, sectionCount);
                }}
              >
                {DEPARTMENTS.map((d) => (
                  <option key={d.id} value={d.deptName}>
                    {d.name} ({d.deptName})
                  </option>
                ))}
              </select>
            </label>

            <label className="field-label">
              Formato Principal
              <select
                className="field-input"
                value={format}
                onChange={(e) => {
                  const val = e.target.value as ProjectFormat;
                  setFormat(val);
                  handleRefreshOutline(val, department, sectionCount);
                }}
              >
                <option value="ebook">📘 Livro / E-book Completo</option>
                <option value="course">🎓 Curso Estruturado em Módulos</option>
                <option value="workbook">✣ Apostila / Planner com Exercícios</option>
                <option value="slides">🖥 Apresentação de Slides (16:9)</option>
              </select>
            </label>
          </div>

          <div className="wizard-grid-3">
            <label className="field-label">
              Público-alvo
              <input
                type="text"
                className="field-input"
                value={audience}
                onChange={(e) => setAudience(e.target.value)}
              />
            </label>

            <label className="field-label">
              Tom de voz
              <input
                type="text"
                className="field-input"
                value={tone}
                onChange={(e) => setTone(e.target.value)}
              />
            </label>

            <label className="field-label">
              Nº de Capítulos / Módulos
              <select
                className="field-input"
                value={sectionCount}
                onChange={(e) => {
                  const c = Number(e.target.value);
                  setSectionCount(c);
                  handleRefreshOutline(format, department, c);
                }}
              >
                <option value={3}>3 seções (Conciso)</option>
                <option value={4}>4 seções (Equilibrado)</option>
                <option value={5}>5 seções (Aprofundado)</option>
                <option value={6}>6 seções (Completo)</option>
              </select>
            </label>
          </div>

          <div className="outline-preview-box">
            <div className="outline-preview-head">
              <b>Ementa / Estrutura Sugerida (você pode editar os títulos)</b>
              <button
                type="button"
                className="link-btn"
                onClick={() => handleRefreshOutline(format, department, sectionCount)}
              >
                ↻ Recalcular sugestão
              </button>
            </div>
            <div className="outline-inputs">
              {outline.map((line, idx) => (
                <div key={idx} className="outline-row">
                  <span className="outline-idx">{String(idx + 1).padStart(2, '0')}</span>
                  <input
                    type="text"
                    value={line}
                    onChange={(e) => handleOutlineItemChange(idx, e.target.value)}
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn-secondary" onClick={onClose}>
              Cancelar
            </button>
            <button type="submit" className="generate" disabled={isGenerating}>
              {isGenerating ? '✦ Gerando projeto estruturado...' : '✦ Gerar e abrir no Editor →'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
