import React, { useRef, useState } from 'react';
import { searchVisualCandidatesViaApi } from '../services/apiClient';
import {
  BrandKit,
  ImageSourceMode,
  ImageStylePreset,
  MediaAsset,
  Project,
  VisualCandidate,
} from '../types/studio';
import { SmartImage } from './SmartImage';

interface ImageStudioViewProps {
  mediaAssets: MediaAsset[];
  activeProject: Project | null;
  brandKit: BrandKit;
  onGenerateImage: (params: {
    prompt: string;
    style: ImageStylePreset;
    aspect: '16:9' | '1:1' | '3:4';
    sourceMode: ImageSourceMode;
  }) => Promise<void>;
  onSaveCandidateToLibrary: (candidate: VisualCandidate, prompt: string, style: ImageStylePreset) => Promise<void>;
  onUploadAsset: (file: File) => Promise<void>;
  onDeleteAsset: (id: string) => void;
  onSetAsProjectCover: (asset: MediaAsset) => void;
  onInsertIntoActiveSection: (asset: MediaAsset) => void;
}

const STYLE_OPTIONS: Array<{ id: ImageStylePreset; label: string; desc: string }> = [
  { id: 'scientific', label: '⚕ Atlas Científico Real', desc: 'Anatomia, biologia, mapas e diagramas fiéis' },
  { id: 'editorial', label: '✦ Editorial Moderno', desc: 'Ilustração limpa para livros e cursos' },
  { id: 'watercolor', label: '◈ Aquarela Ilustrada', desc: 'Contos, fábulas e livros infantis' },
  { id: 'isometric', label: '▥ 3D Isométrico', desc: 'Negócios, sistemas e tecnologia' },
  { id: 'minimal', label: '▦ Minimalista Vetorial', desc: 'Planners, agendas e slides limpos' },
  { id: 'cinematic', label: '✺ Capa Cinematográfica', desc: 'Fotografia dramática em alta definição' },
];

export const ImageStudioView: React.FC<ImageStudioViewProps> = ({
  mediaAssets,
  activeProject,
  brandKit,
  onGenerateImage,
  onSaveCandidateToLibrary,
  onUploadAsset,
  onDeleteAsset,
  onSetAsProjectCover,
  onInsertIntoActiveSection,
}) => {
  const [prompt, setPrompt] = useState(
    activeProject ? `${activeProject.title}` : 'Anatomia do coração humano e circulação'
  );
  const [style, setStyle] = useState<ImageStylePreset>('editorial');
  const [sourceMode, setSourceMode] = useState<ImageSourceMode>('auto');
  const [aspect, setAspect] = useState<'16:9' | '1:1' | '3:4'>('16:9');
  const [filterKind, setFilterKind] = useState<'all' | 'image' | 'audio'>('all');
  const [busy, setBusy] = useState(false);
  const [searching, setSearching] = useState(false);
  const [candidates, setCandidates] = useState<VisualCandidate[]>([]);
  const uploadRef = useRef<HTMLInputElement>(null);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || busy) return;
    setBusy(true);
    try {
      await onGenerateImage({ prompt: prompt.trim(), style, aspect, sourceMode });
    } finally {
      setBusy(false);
    }
  };

  const handleSearchAlternatives = async () => {
    if (!prompt.trim() || searching) return;
    setSearching(true);
    try {
      const results = await searchVisualCandidatesViaApi({
        prompt: prompt.trim(),
        department: activeProject?.department || '',
        style,
        aspect,
      });
      setCandidates(results);
    } finally {
      setSearching(false);
    }
  };

  const filtered = mediaAssets.filter(
    (m) => filterKind === 'all' || m.kind === filterKind
  );

  return (
    <div className="library-view">
      <div className="library-header">
        <div>
          <span className="modal-kicker">✺ MOTOR VISUAL DE PRECISÃO · ATLAS REAL + IA NEURAL</span>
          <h1>Geração de Imagens, Diagramas Reais & Capas</h1>
          <p>
            Combina o <b>Atlas Científico Real (Wikimedia Commons)</b> para anatomia/ciências/mapas sem erros e a <b>IA Generativa Neural</b> para cenas, capas e histórias.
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
        <div className="wizard-grid-3">
          <label className="field-label" style={{ gridColumn: 'span 1' }}>
            Tema, Órgão, Mapa ou Cena
            <input
              type="text"
              className="field-input"
              placeholder="Ex.: Coração humano, Esqueleto, Sistema Solar, Floresta encantada..."
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              required
            />
          </label>

          <label className="field-label">
            Motor de Precisão Visual
            <select
              className="field-input"
              value={sourceMode}
              onChange={(e) => setSourceMode(e.target.value as ImageSourceMode)}
            >
              <option value="auto">🎯 Automático Inteligente (Atlas p/ Ciência · IA p/ Arte)</option>
              <option value="atlas">⚕ Atlas Científico & Fotos Reais (Wikimedia HD)</option>
              <option value="ai">🎨 IA Generativa Neural (Flux / DALL-E / Imagen)</option>
            </select>
          </label>

          <label className="field-label">
            Proporção Visual
            <select
              className="field-input"
              value={aspect}
              onChange={(e) => setAspect(e.target.value as '16:9' | '1:1' | '3:4')}
            >
              <option value="16:9">16:9 · Slide / Prancha de Capítulo</option>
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
              onClick={() => {
                setStyle(st.id);
                if (st.id === 'scientific') setSourceMode('atlas');
              }}
            >
              <b>{st.label}</b>
              <small>{st.desc}</small>
            </button>
          ))}
        </div>

        <div className="generator-footer-row">
          <small className="muted-hint">
            Marca ativa: <b>{brandKit.brandName}</b>{' '}
            {activeProject && (
              <>
                · Projeto alvo: <b>{activeProject.title}</b>
              </>
            )}
          </small>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn-secondary"
              disabled={searching}
              onClick={() => void handleSearchAlternatives()}
            >
              {searching ? '🔍 Buscando opções...' : '🔍 Ver 6 Opções Reais (Atlas + IA)'}
            </button>
            <button type="submit" className="generate" disabled={busy}>
              {busy ? '✦ Obtendo imagem...' : '🎨 Gerar & Salvar na Biblioteca'}
            </button>
          </div>
        </div>

        {candidates.length > 0 && (
          <div className="candidates-panel">
            <div className="outline-preview-head">
              <b>Clique na opção desejada para salvar na Biblioteca (Diagramas Reais + IA):</b>
              <button
                type="button"
                className="link-btn"
                onClick={() => setCandidates([])}
              >
                Ocultar opções
              </button>
            </div>
            <div className="candidates-picker-grid">
              {candidates.map((cand) => (
                <button
                  key={cand.id}
                  type="button"
                  className="candidate-pick-card"
                  onClick={() => void onSaveCandidateToLibrary(cand, prompt, style)}
                >
                  <SmartImage
                    src={cand.url}
                    alt={cand.title}
                    containMode={cand.isDiagram}
                  />
                  <span className="candidate-badge">{cand.badge}</span>
                  <small>{cand.title}</small>
                </button>
              ))}
            </div>
          </div>
        )}
      </form>

      {/* Media Gallery */}
      <div className="section-head">
        <div>
          <h2>Biblioteca Salva no Banco ({filtered.length})</h2>
          <p>Diagramas científicos verificados, ilustrações IA e narrações prontos para uso.</p>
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
                <SmartImage
                  src={asset.dataUrl}
                  backupSrc={asset.backupUrl}
                  alt={asset.title}
                  containMode={Boolean(asset.isDiagram || asset.style === 'scientific')}
                />
                <span className="media-style-badge">
                  {asset.sourceLabel || asset.style}
                </span>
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
                  target="_blank"
                  rel="noreferrer"
                  download={`${asset.title.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.${
                    asset.kind === 'audio' ? 'mp3' : 'png'
                  }`}
                  className="mini-icon-link"
                  title="Abrir / Baixar arquivo"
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
