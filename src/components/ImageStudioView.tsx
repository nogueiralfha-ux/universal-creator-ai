import React, { useRef, useState } from 'react';
import {
  BrandKit,
  ImageStylePreset,
  MediaAsset,
  Project,
} from '../types/studio';

interface ImageStudioViewProps {
  mediaAssets: MediaAsset[];
  activeProject: Project | null;
  brandKit: BrandKit;
  onGenerateImage: (params: {
    prompt: string;
    style: ImageStylePreset;
    aspect: '16:9' | '1:1' | '3:4';
  }) => Promise<void>;
  onUploadAsset: (file: File) => Promise<void>;
  onDeleteAsset: (id: string) => void;
  onSetAsProjectCover: (asset: MediaAsset) => void;
  onInsertIntoActiveSection: (asset: MediaAsset) => void;
}

const STYLE_OPTIONS: Array<{ id: ImageStylePreset; label: string; desc: string }> = [
  { id: 'editorial', label: '✦ Editorial Moderno', desc: 'Gradientes da marca e geometria limpa' },
  { id: 'scientific', label: '⚕ Científico & Atlas', desc: 'Diagramas técnicos e azul profundo' },
  { id: 'watercolor', label: '◈ Aquarela Ilustrada', desc: 'Ideal para contos e livros infantis' },
  { id: 'isometric', label: '▥ 3D Isométrico', desc: 'Negócios, cursos e tecnologia' },
  { id: 'minimal', label: '▦ Minimalista Vetorial', desc: 'Planners, agendas e slides limpos' },
  { id: 'cinematic', label: '✺ Capa Cinematográfica', desc: 'Contraste dramático e luz dourada' },
];

export const ImageStudioView: React.FC<ImageStudioViewProps> = ({
  mediaAssets,
  activeProject,
  brandKit,
  onGenerateImage,
  onUploadAsset,
  onDeleteAsset,
  onSetAsProjectCover,
  onInsertIntoActiveSection,
}) => {
  const [prompt, setPrompt] = useState(
    activeProject ? `Ilustração para ${activeProject.title}` : ''
  );
  const [style, setStyle] = useState<ImageStylePreset>('editorial');
  const [aspect, setAspect] = useState<'16:9' | '1:1' | '3:4'>('16:9');
  const [filterKind, setFilterKind] = useState<'all' | 'image' | 'audio'>('all');
  const [busy, setBusy] = useState(false);
  const uploadRef = useRef<HTMLInputElement>(null);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || busy) return;
    setBusy(true);
    try {
      await onGenerateImage({ prompt: prompt.trim(), style, aspect });
    } finally {
      setBusy(false);
    }
  };

  const filtered = mediaAssets.filter(
    (m) => filterKind === 'all' || m.kind === filterKind
  );

  return (
    <div className="library-view">
      <div className="library-header">
        <div>
          <span className="modal-kicker">✺ ESTÚDIO VISUAL IA & BIBLIOTECA DE MÍDIA</span>
          <h1>Geração de Imagens, Capas & Galeria</h1>
          <p>
            Crie artes sincronizadas com seu Kit de Marca ({brandKit.brandName}) ou envie arquivos e insira direto nos capítulos e slides.
          </p>
        </div>
        <div className="library-actions">
          <input
            ref={uploadRef}
            type="file"
            accept="image/*,audio/*"
            style={{ display: 'none' }}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void onUploadAsset(f);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            className="btn-secondary"
            onClick={() => uploadRef.current?.click()}
          >
            ↑ Enviar Imagem / Áudio
          </button>
        </div>
      </div>

      {/* Generator Studio Card */}
      <form onSubmit={handleGenerate} className="studio-generator-card">
        <div className="wizard-grid-2">
          <label className="field-label">
            Descreva a cena, diagrama ou capa que deseja gerar
            <input
              type="text"
              className="field-input"
              placeholder="Ex.: Sistema solar com órbitas luminosas em estilo infográfico..."
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              required
            />
          </label>

          <label className="field-label">
            Proporção Visual
            <select
              className="field-input"
              value={aspect}
              onChange={(e) => setAspect(e.target.value as '16:9' | '1:1' | '3:4')}
            >
              <option value="16:9">16:9 · Slide Panorâmico / Banner de Capítulo</option>
              <option value="3:4">3:4 · Capa Vertical de Livro / E-book</option>
              <option value="1:1">1:1 · Quadrado / Card Visual</option>
            </select>
          </label>
        </div>

        <div className="style-presets-grid">
          {STYLE_OPTIONS.map((st) => (
            <button
              key={st.id}
              type="button"
              className={`provider-choice ${style === st.id ? 'selected' : ''}`}
              onClick={() => setStyle(st.id)}
            >
              <b>{st.label}</b>
              <small>{st.desc}</small>
            </button>
          ))}
        </div>

        <div className="generator-footer-row">
          <small className="muted-hint">
            Paleta ativa do Kit de Marca:{' '}
            <span className="inline-color-dot" style={{ background: brandKit.primaryColor }} />{' '}
            <span className="inline-color-dot" style={{ background: brandKit.secondaryColor }} />{' '}
            {activeProject && (
              <>
                · Projeto alvo: <b>{activeProject.title}</b>
              </>
            )}
          </small>
          <button type="submit" className="generate" disabled={busy}>
            {busy ? '✦ Renderizando arte IA...' : '🎨 Gerar Ilustração / Capa'}
          </button>
        </div>
      </form>

      {/* Media Gallery */}
      <div className="section-head">
        <div>
          <h2>Biblioteca Salva no Banco ({filtered.length})</h2>
          <p>Todas as criações visuais e narrações geradas ficam disponíveis para reutilizar.</p>
        </div>
        <div className="filter-pills">
          <button
            type="button"
            className={filterKind === 'all' ? 'sel' : ''}
            onClick={() => setFilterKind('all')}
          >
            Todos
          </button>
          <button
            type="button"
            className={filterKind === 'image' ? 'sel' : ''}
            onClick={() => setFilterKind('image')}
          >
            Imagens
          </button>
          <button
            type="button"
            className={filterKind === 'audio' ? 'sel' : ''}
            onClick={() => setFilterKind('audio')}
          >
            Áudios MP3
          </button>
        </div>
      </div>

      <div className="media-gallery-grid">
        {filtered.map((asset) => (
          <article key={asset.id} className="media-card">
            {asset.kind === 'image' ? (
              <div className="media-thumb-wrap">
                <img src={asset.dataUrl} alt={asset.title} loading="lazy" />
                <span className="media-style-badge">{asset.style}</span>
              </div>
            ) : (
              <div className="media-audio-wrap">
                <span className="audio-big-icon">♬</span>
                <audio controls src={asset.dataUrl} className="full-audio-ctrl" />
              </div>
            )}

            <div className="media-card-body">
              <b>{asset.title}</b>
              <small>{asset.prompt}</small>

              <div className="media-card-actions">
                {asset.kind === 'image' && activeProject && (
                  <>
                    <button
                      type="button"
                      className="btn-open-editor"
                      onClick={() => onInsertIntoActiveSection(asset)}
                      title="Inserir como bloco visual no capítulo atual"
                    >
                      ＋ No capítulo
                    </button>
                    <button
                      type="button"
                      className="btn-secondary mini-pill"
                      onClick={() => onSetAsProjectCover(asset)}
                      title="Aplicar na capa do projeto ativo"
                    >
                      Capa
                    </button>
                  </>
                )}
                <a
                  href={asset.dataUrl}
                  download={`${asset.title.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.${
                    asset.kind === 'audio' ? 'mp3' : asset.mimeType.includes('svg') ? 'svg' : 'png'
                  }`}
                  className="mini-icon-link"
                  title="Baixar arquivo"
                >
                  ↓
                </a>
                <button
                  type="button"
                  className="mini-icon-btn danger-mini"
                  onClick={() => onDeleteAsset(asset.id)}
                  title="Excluir da biblioteca"
                >
                  ✕
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};
