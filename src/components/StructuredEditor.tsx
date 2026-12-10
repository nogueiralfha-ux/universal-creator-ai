import React, { useEffect, useMemo, useRef, useState } from 'react';
import { uid } from '../services/aiEngine';
import {
  generateHotspotsViaApi,
  searchVisualCandidatesViaApi,
} from '../services/apiClient';
import {
  BlockType,
  BrandKit,
  Character,
  ContentBlock,
  EditorTab,
  ImageSourceMode,
  ImageStylePreset,
  MediaAsset,
  Project,
  ProjectSection,
  VisualCandidate,
} from '../types/studio';
import { InteractiveImageStage } from './InteractiveImageStage';
import { SmartImage } from './SmartImage';
import {
  extractSectionNarrationItems,
  speakSingleText,
} from '../utils/ambientAudio';
import {
  exportProjectToMarkdown,
  exportProjectToWordDoc,
} from '../utils/exporters';

interface StructuredEditorProps {
  project: Project;
  characters: Character[];
  brandKit: BrandKit;
  activeTab: EditorTab;
  activeSectionIndex: number;
  onTabChange: (tab: EditorTab) => void;
  onSectionIndexChange: (index: number) => void;
  onUpdateProject: (updated: Project) => void;
  onGenerateAiImage: (params: {
    prompt: string;
    department?: string;
    style: ImageStylePreset;
    aspect: '16:9' | '1:1' | '3:4';
    sourceMode?: ImageSourceMode;
    saveToLibrary?: boolean;
  }) => Promise<MediaAsset>;
  onBackHome: () => void;
  onNotify: (msg: string) => void;
}

interface FlattenedSlide {
  id: string;
  sectionIndex: number;
  blockId?: string;
  badge: string;
  title: string;
  body: string;
  visualHint: string;
  imageUrl?: string;
}

export const StructuredEditor: React.FC<StructuredEditorProps> = ({
  project,
  characters,
  brandKit,
  activeTab,
  activeSectionIndex,
  onTabChange,
  onSectionIndexChange,
  onUpdateProject,
  onGenerateAiImage,
  onBackHome,
  onNotify,
}) => {
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [editingExerciseId, setEditingExerciseId] = useState<string | null>(null);
  const [slideCursor, setSlideCursor] = useState(0);
  const [fullscreenDeck, setFullscreenDeck] = useState(false);

  const [generatingCover, setGeneratingCover] = useState(false);
  const [generatingBlockId, setGeneratingBlockId] = useState<string | null>(null);
  const [generatingPinsBlockId, setGeneratingPinsBlockId] = useState<string | null>(null);
  const [candidatesByBlock, setCandidatesByBlock] = useState<Record<string, VisualCandidate[]>>({});
  const [searchingBlockId, setSearchingBlockId] = useState<string | null>(null);

  // Embedded Audiobook Chapter Narrator state
  const [isNarrating, setIsNarrating] = useState(false);
  const [narrationRate, setNarrationRate] = useState(1.0);
  const [narratingBlockId, setNarratingBlockId] = useState<string | null>(null);
  const narrationStoppedRef = useRef(false);

  const safeIdx = Math.max(0, Math.min(project.sections.length - 1, activeSectionIndex));
  const currentSection = project.sections[safeIdx];

  useEffect(() => {
    return () => {
      narrationStoppedRef.current = true;
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    };
  }, [safeIdx, project.id]);

  const stopNarration = () => {
    narrationStoppedRef.current = true;
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    setIsNarrating(false);
    setNarratingBlockId(null);
  };

  const startSectionNarration = () => {
    if (!('speechSynthesis' in window)) {
      onNotify('Síntese de voz não suportada neste navegador.');
      return;
    }
    const queue = extractSectionNarrationItems(currentSection);
    if (queue.length === 0) return;

    narrationStoppedRef.current = false;
    setIsNarrating(true);

    const playIndex = (idx: number) => {
      if (narrationStoppedRef.current || idx >= queue.length) {
        setIsNarrating(false);
        setNarratingBlockId(null);
        return;
      }
      const item = queue[idx];
      setNarratingBlockId(item.blockId);
      speakSingleText(item.text, {
        pitch: item.pitch ?? 1.0,
        rate: item.rate ? item.rate * narrationRate : narrationRate,
        onEnd: () => playIndex(idx + 1),
      });
    };

    playIndex(0);
  };

  const updateProjectMeta = (patch: Partial<Project>) => {
    onUpdateProject({
      ...project,
      ...patch,
      isDemo: false,
      updatedAt: 'Salvo no SQLite',
    });
  };

  const updateSection = (secIndex: number, patch: Partial<ProjectSection>) => {
    const sections = project.sections.map((s, i) => (i === secIndex ? { ...s, ...patch } : s));
    updateProjectMeta({ sections });
  };

  const handleGenerateCoverArt = async () => {
    if (generatingCover) return;
    setGeneratingCover(true);
    try {
      const styleGuess: ImageStylePreset = project.department.includes('Ciências')
        ? 'scientific'
        : project.department.includes('Histórias')
        ? 'watercolor'
        : 'cinematic';
      const asset = await onGenerateAiImage({
        prompt: `${project.title}`,
        department: project.department,
        style: styleGuess,
        aspect: '16:9',
        sourceMode: 'auto',
      });
      updateProjectMeta({ coverImageUrl: asset.dataUrl });
      onNotify('Capa atualizada com imagem real precisa!');
    } finally {
      setGeneratingCover(false);
    }
  };

  const addSection = () => {
    const nextNum = project.sections.length + 1;
    const prefix =
      project.format === 'course'
        ? 'Módulo'
        : project.format === 'slides'
        ? 'Bloco Visual'
        : 'Capítulo';
    const newSec: ProjectSection = {
      id: uid('sec'),
      title: `${prefix} ${nextNum} · Nova Seção`,
      subtitle: 'Descreva o foco desta seção',
      durationOrTag: project.format === 'course' ? `Aula 0${nextNum} · 20 min` : '15 min leitura',
      status: 'rascunho',
      blocks: [
        {
          id: uid('blk'),
          type: 'heading',
          content: 'Título Principal da Seção',
        },
        {
          id: uid('blk'),
          type: 'paragraph',
          content:
            'Escreva ou utilize o Copiloto IA, Ilustrações IA e Personagens para enriquecer o conteúdo.',
        },
      ],
    };
    const sections = [...project.sections, newSec];
    updateProjectMeta({
      sections,
      badge: `${sections.length} ${project.format === 'course' ? 'módulos' : 'capítulos'}`,
    });
    onSectionIndexChange(sections.length - 1);
    onNotify('Nova seção adicionada ao projeto.');
  };

  const moveSection = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= project.sections.length) return;
    const copy = [...project.sections];
    const [removed] = copy.splice(idx, 1);
    copy.splice(target, 0, removed);
    updateProjectMeta({ sections: copy });
    onSectionIndexChange(target);
  };

  const deleteSection = (idx: number) => {
    if (project.sections.length <= 1) {
      onNotify('O projeto precisa manter pelo menos uma seção.');
      return;
    }
    const copy = project.sections.filter((_, i) => i !== idx);
    updateProjectMeta({
      sections: copy,
      badge: `${copy.length} ${project.format === 'course' ? 'módulos' : 'capítulos'}`,
    });
    onSectionIndexChange(Math.max(0, idx - 1));
  };

  const addBlock = async (type: BlockType) => {
    if (type === 'image') {
      const blockId = uid('blk');
      const cleanSec = currentSection.title.replace(/^[^·]+·\s*/, '');
      const promptText = `${cleanSec} — ${project.title}`;
      const defaultStyle: ImageStylePreset =
        project.department.includes('Ciências') || project.department.includes('Mapas')
          ? 'scientific'
          : project.department.includes('Histórias')
          ? 'watercolor'
          : 'editorial';

      const placeholderBlock: ContentBlock = {
        id: blockId,
        type: 'image',
        title: `Ilustração · ${cleanSec}`,
        content: `Representação visual de ${cleanSec}`,
        imagePrompt: promptText,
        imageStyle: defaultStyle,
        imageSourceMode: 'auto',
        imageUrl: '',
      };
      const nextBlocks = [...currentSection.blocks, placeholderBlock];
      updateSection(safeIdx, { blocks: nextBlocks });
      setGeneratingBlockId(blockId);
      try {
        const [asset, autoPins] = await Promise.all([
          onGenerateAiImage({
            prompt: promptText,
            department: project.department,
            style: defaultStyle,
            aspect: '16:9',
            sourceMode: 'auto',
          }),
          generateHotspotsViaApi({
            prompt: promptText,
            sectionTitle: cleanSec,
            department: project.department,
          }),
        ]);
        updateSection(safeIdx, {
          blocks: nextBlocks.map((b) =>
            b.id === blockId
              ? {
                  ...b,
                  imageUrl: asset.dataUrl,
                  imageBackupUrl: asset.backupUrl,
                  imageIsDiagram: asset.isDiagram,
                  imageSourceLabel: asset.sourceLabel,
                  hotspots: autoPins,
                }
              : b
          ),
        });
        onNotify('Diagrama interativo com pinos clicáveis inserido no capítulo!');
      } finally {
        setGeneratingBlockId(null);
      }
      return;
    }

    if (type === 'dialogue') {
      const chosenChar = characters[0];
      const newDialogue: ContentBlock = {
        id: uid('blk'),
        type: 'dialogue',
        characterId: chosenChar?.id || '',
        characterName: chosenChar?.name || 'Mentor IA',
        characterRole: chosenChar?.role || 'Guia do Capítulo',
        characterAvatar: chosenChar?.avatarUrl || '',
        characterPitch: chosenChar?.pitch ?? 1.05,
        characterRate: chosenChar?.rate ?? 1.0,
        content:
          chosenChar?.sampleQuote ||
          'Vamos observar na prática como este conceito transforma nosso aprendizado!',
      };
      updateSection(safeIdx, { blocks: [...currentSection.blocks, newDialogue] });
      onNotify('Fala de personagem inserida na seção!');
      return;
    }

    const defaults: Record<Exclude<BlockType, 'image' | 'dialogue'>, ContentBlock> = {
      heading: {
        id: uid('blk'),
        type: 'heading',
        content: 'Novo Subtítulo da Seção',
      },
      paragraph: {
        id: uid('blk'),
        type: 'paragraph',
        content: 'Digite aqui o desenvolvimento do seu parágrafo com explicações, exemplos ou narrativa...',
      },
      callout: {
        id: uid('blk'),
        type: 'callout',
        calloutVariant: 'concept',
        title: 'Destaque Didático',
        content: 'Síntese importante, dica prática ou citação em destaque para o leitor.',
      },
      keypoints: {
        id: uid('blk'),
        type: 'keypoints',
        title: 'Pontos-Chave',
        content: 'Tópicos essenciais desta etapa:',
        items: ['Primeiro ponto fundamental', 'Segundo ponto prático', 'Terceira conclusão aplicável'],
      },
      planner: {
        id: uid('blk'),
        type: 'planner',
        title: 'Quadro de Planejamento & Metas',
        content: 'Organize prioridades e acompanhamento:',
        items: [
          'Meta Principal: definir entrega clara',
          'Rotina / Ação Diária: 25 minutos focados',
          'Indicador de Sucesso: revisão ao final da semana',
        ],
      },
      slide: {
        id: uid('blk'),
        type: 'slide',
        title: `Slide · ${currentSection.title}`,
        content: 'Tópico visual 1 · Tópico visual 2 · Conclusão de impacto',
        slideVisualHint: 'Diagrama limpo 16:9 com destaque visual central e ícones.',
      },
      exercise: {
        id: uid('blk'),
        type: 'exercise',
        title: 'Exercício de Fixação',
        content: 'Responda para testar seu conhecimento:',
        question: 'Escreva aqui o enunciado da questão:',
        options: ['Alternativa A', 'Alternativa B (Correta)', 'Alternativa C', 'Alternativa D'],
        correctIndex: 1,
        explanation: 'Comentário explicando por que a alternativa correta é a melhor resposta.',
      },
    };

    const newBlk = defaults[type];
    updateSection(safeIdx, { blocks: [...currentSection.blocks, newBlk] });
    if (type === 'exercise') setEditingExerciseId(newBlk.id);
    onNotify('Novo bloco inserido na seção.');
  };

  const regenerateBlockImage = async (blk: ContentBlock) => {
    setGeneratingBlockId(blk.id);
    try {
      const asset = await onGenerateAiImage({
        prompt: blk.imagePrompt || blk.title || currentSection.title,
        department: project.department,
        style: blk.imageStyle || 'editorial',
        aspect: '16:9',
        sourceMode: blk.imageSourceMode || 'auto',
      });
      updateBlock(blk.id, {
        imageUrl: asset.dataUrl,
        imageBackupUrl: asset.backupUrl,
        imageIsDiagram: asset.isDiagram,
        imageSourceLabel: asset.sourceLabel,
      });
      onNotify(`Imagem atualizada (${asset.sourceLabel || 'Motor Visual'})!`);
    } finally {
      setGeneratingBlockId(null);
    }
  };

  const loadCandidatesForBlock = async (blk: ContentBlock) => {
    setSearchingBlockId(blk.id);
    try {
      const list = await searchVisualCandidatesViaApi({
        prompt: blk.imagePrompt || blk.title || currentSection.title,
        department: project.department,
        style: blk.imageStyle || 'editorial',
        aspect: '16:9',
      });
      setCandidatesByBlock((prev) => ({ ...prev, [blk.id]: list }));
    } finally {
      setSearchingBlockId(null);
    }
  };

  const updateBlock = (blockId: string, patch: Partial<ContentBlock>) => {
    const blocks = currentSection.blocks.map((b) => (b.id === blockId ? { ...b, ...patch } : b));
    updateSection(safeIdx, { blocks });
  };

  const moveBlock = (blockIdx: number, dir: -1 | 1) => {
    const target = blockIdx + dir;
    if (target < 0 || target >= currentSection.blocks.length) return;
    const copy = [...currentSection.blocks];
    const [removed] = copy.splice(blockIdx, 1);
    copy.splice(target, 0, removed);
    updateSection(safeIdx, { blocks: copy });
  };

  const duplicateBlock = (blockIdx: number) => {
    const original = currentSection.blocks[blockIdx];
    const cloned: ContentBlock = {
      ...JSON.parse(JSON.stringify(original)),
      id: uid('blk'),
    };
    const copy = [...currentSection.blocks];
    copy.splice(blockIdx + 1, 0, cloned);
    updateSection(safeIdx, { blocks: copy });
  };

  const deleteBlock = (blockId: string) => {
    const blocks = currentSection.blocks.filter((b) => b.id !== blockId);
    updateSection(safeIdx, { blocks });
  };

  const slidesDeck: FlattenedSlide[] = useMemo(() => {
    const deck: FlattenedSlide[] = [
      {
        id: 'cover-slide',
        sectionIndex: 0,
        badge: brandKit.watermarkEnabled
          ? `${brandKit.brandName} · ${project.department}`
          : project.department.toUpperCase(),
        title: project.title,
        body: project.subtitle,
        visualHint: `Público: ${project.audience} · Tom: ${project.tone}`,
        imageUrl: project.coverImageUrl,
      },
    ];

    project.sections.forEach((sec, sIdx) => {
      const secImg = sec.blocks.find((b) => b.type === 'image' && b.imageUrl)?.imageUrl;
      const explicitSlides = sec.blocks.filter((b) => b.type === 'slide');
      if (explicitSlides.length > 0) {
        explicitSlides.forEach((sb) => {
          deck.push({
            id: sb.id,
            sectionIndex: sIdx,
            blockId: sb.id,
            badge: sec.title,
            title: sb.title || sec.title,
            body: sb.content,
            visualHint: sb.slideVisualHint || sec.subtitle,
            imageUrl: secImg,
          });
        });
      } else {
        const firstPara = sec.blocks.find((b) => b.type === 'paragraph')?.content || sec.subtitle;
        deck.push({
          id: `auto-slide-${sec.id}`,
          sectionIndex: sIdx,
          badge: sec.durationOrTag,
          title: sec.title,
          body: firstPara.slice(0, 220),
          visualHint: sec.subtitle,
          imageUrl: secImg,
        });
      }
    });

    return deck;
  }, [project, brandKit]);

  const activeSlideIdx = Math.max(0, Math.min(slidesDeck.length - 1, slideCursor));
  const activeSlide = slidesDeck[activeSlideIdx];

  const handlePrintPdf = () => {
    onNotify('Abrindo visualização de impressão / Salvar como PDF diagramado...');
    setTimeout(() => window.print(), 180);
  };

  return (
    <div className="editor-workspace">
      {/* Top Toolbar */}
      <div className="editor-topbar no-print">
        <button type="button" className="back-pill" onClick={onBackHome}>
          ← Voltar ao Início
        </button>

        <div className="editor-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'document'}
            className={activeTab === 'document' ? 'active' : ''}
            onClick={() => onTabChange('document')}
          >
            📘 Capítulos & Apostila
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'modules'}
            className={activeTab === 'modules' ? 'active' : ''}
            onClick={() => onTabChange('modules')}
          >
            🎓 Módulos de Curso
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'slides'}
            className={activeTab === 'slides' ? 'active' : ''}
            onClick={() => onTabChange('slides')}
          >
            🖥 Slides 16:9 ({slidesDeck.length})
          </button>
        </div>

        <div className="export-actions">
          <button type="button" className="export-btn" onClick={handlePrintPdf} title="Imprimir ou Salvar como PDF">
            🖨 PDF
          </button>
          <button
            type="button"
            className="export-btn"
            onClick={() => {
              exportProjectToWordDoc(project, brandKit);
              onNotify('Documento Word (.doc) exportado com Kit de Marca!');
            }}
          >
            📄 DOC
          </button>
          <button
            type="button"
            className="export-btn"
            onClick={() => {
              exportProjectToMarkdown(project, brandKit);
              onNotify('Arquivo Markdown (.md) exportado com sucesso!');
            }}
          >
            📝 MD
          </button>
        </div>
      </div>

      {/* Project Hero Banner (Editable Cover + AI Cover Art) */}
      <header className={`editor-cover theme-${project.coverTheme}`}>
        {project.coverImageUrl && (
          <img
            src={project.coverImageUrl}
            alt="Capa do Projeto"
            className="cover-bg-artwork"
          />
        )}
        <div className="editor-cover-meta">
          <div className="cover-pills-flex">
            <span className="cover-dept-pill">{project.department}</span>
            {brandKit.watermarkEnabled && (
              <span className="cover-brand-pill">
                ▣ {brandKit.brandName}
              </span>
            )}
          </div>
          <div className="cover-right-controls no-print">
            <button
              type="button"
              className="cover-ai-btn"
              onClick={handleGenerateCoverArt}
              disabled={generatingCover}
            >
              {generatingCover ? '✦ Gerando capa...' : '🎨 Gerar Capa IA'}
            </button>
            <div className="theme-dots" aria-label="Tema de cor da capa">
              {(['midnight', 'plum', 'ocean', 'royal', 'emerald'] as Project['coverTheme'][]).map(
                (th) => (
                  <button
                    key={th}
                    type="button"
                    className={`theme-dot dot-${th} ${project.coverTheme === th ? 'active' : ''}`}
                    onClick={() => updateProjectMeta({ coverTheme: th })}
                    title={`Tema ${th}`}
                  />
                )
              )}
            </div>
          </div>
        </div>

        <input
          type="text"
          className="cover-title-input"
          style={{ fontFamily: brandKit.headingFont }}
          value={project.title}
          onChange={(e) => updateProjectMeta({ title: e.target.value })}
          aria-label="Título do projeto"
        />
        <input
          type="text"
          className="cover-subtitle-input"
          value={project.subtitle}
          onChange={(e) => updateProjectMeta({ subtitle: e.target.value })}
          aria-label="Subtítulo do projeto"
        />

        <div className="cover-tags-row">
          <span>🎯 Público: {project.audience}</span>
          <span>✦ Tom: {project.tone}</span>
          <span>▤ {project.sections.length} seções estruturadas</span>
        </div>
      </header>

      {/* TAB 1: DOCUMENT & CHAPTERS RICH EDITOR */}
      {activeTab === 'document' && (
        <div className="editor-split">
          <aside className="outline-sidebar no-print" aria-label="Sumário de capítulos">
            <div className="outline-head">
              <b>ESTRUTURA</b>
              <button type="button" className="add-sec-mini" onClick={addSection}>
                ＋ Seção
              </button>
            </div>

            <div className="outline-list">
              {project.sections.map((sec, idx) => (
                <div
                  key={sec.id}
                  className={`outline-item ${idx === safeIdx ? 'active' : ''}`}
                >
                  <button
                    type="button"
                    className="outline-select-btn"
                    onClick={() => onSectionIndexChange(idx)}
                  >
                    <span className="sec-num">{String(idx + 1).padStart(2, '0')}</span>
                    <span className="sec-name">{sec.title}</span>
                  </button>
                  <div className="outline-item-controls">
                    <button
                      type="button"
                      onClick={() => moveSection(idx, -1)}
                      disabled={idx === 0}
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      onClick={() => moveSection(idx, 1)}
                      disabled={idx === project.sections.length - 1}
                    >
                      ↓
                    </button>
                    <button type="button" onClick={() => deleteSection(idx)}>
                      ✕
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </aside>

          {/* Editorial Canvas */}
          <div className="editorial-page">
            {/* Embedded Audiobook Voice Player Bar */}
            <div className="audiobook-bar no-print">
              <div className="audiobook-left">
                <span className="spark">♬</span>
                <b>Narração do Capítulo</b>
                {isNarrating && (
                  <span className="narrating-live-badge">● Lendo em voz alta...</span>
                )}
              </div>
              <div className="audiobook-controls">
                <select
                  className="narration-speed-sel"
                  value={narrationRate}
                  onChange={(e) => setNarrationRate(Number(e.target.value))}
                  aria-label="Velocidade da narração"
                >
                  <option value={0.9}>0.9x Calmo</option>
                  <option value={1}>1.0x Normal</option>
                  <option value={1.2}>1.2x Dinâmico</option>
                  <option value={1.4}>1.4x Rápido</option>
                </select>
                {!isNarrating ? (
                  <button
                    type="button"
                    className="btn-open-editor"
                    onClick={startSectionNarration}
                  >
                    🔊 Ouvir Capítulo
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn-stop-voice mini-stop"
                    onClick={stopNarration}
                  >
                    ⏹ Parar
                  </button>
                )}
              </div>
            </div>

            <div className="section-editor-header">
              <div className="section-meta-bar">
                <input
                  type="text"
                  className="sec-tag-input"
                  value={currentSection.durationOrTag}
                  onChange={(e) => updateSection(safeIdx, { durationOrTag: e.target.value })}
                />
                <select
                  className={`status-select status-${currentSection.status} no-print`}
                  value={currentSection.status}
                  onChange={(e) =>
                    updateSection(safeIdx, {
                      status: e.target.value as ProjectSection['status'],
                    })
                  }
                >
                  <option value="rascunho">○ Rascunho</option>
                  <option value="revisado">◐ Revisado</option>
                  <option value="pronto">● Pronto</option>
                </select>
              </div>

              <input
                type="text"
                className="sec-title-input"
                style={{ fontFamily: brandKit.headingFont }}
                value={currentSection.title}
                onChange={(e) => updateSection(safeIdx, { title: e.target.value })}
              />
              <input
                type="text"
                className="sec-subtitle-input"
                value={currentSection.subtitle}
                onChange={(e) => updateSection(safeIdx, { subtitle: e.target.value })}
              />
            </div>

            {/* Structured Content Blocks */}
            <div className="blocks-container">
              {currentSection.blocks.map((blk, bIdx) => (
                <div
                  key={blk.id}
                  className={`content-block block-${blk.type} ${
                    narratingBlockId === blk.id ? 'block-narrating-active' : ''
                  }`}
                >
                  <div className="block-toolbar no-print">
                    <span className="block-type-label">{blk.type.toUpperCase()}</span>
                    <div className="block-btns">
                      <button
                        type="button"
                        onClick={() => moveBlock(bIdx, -1)}
                        disabled={bIdx === 0}
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        onClick={() => moveBlock(bIdx, 1)}
                        disabled={bIdx === currentSection.blocks.length - 1}
                      >
                        ↓
                      </button>
                      <button type="button" onClick={() => duplicateBlock(bIdx)}>
                        ⧉
                      </button>
                      <button
                        type="button"
                        className="danger-mini"
                        onClick={() => deleteBlock(blk.id)}
                      >
                        ✕
                      </button>
                    </div>
                  </div>

                  {blk.type === 'heading' && (
                    <input
                      type="text"
                      className="block-heading-input"
                      style={{ fontFamily: brandKit.headingFont }}
                      value={blk.content}
                      onChange={(e) => updateBlock(blk.id, { content: e.target.value })}
                    />
                  )}

                  {blk.type === 'paragraph' && (
                    <textarea
                      className="block-paragraph-input"
                      rows={Math.max(3, Math.ceil(blk.content.length / 85))}
                      value={blk.content}
                      onChange={(e) => updateBlock(blk.id, { content: e.target.value })}
                    />
                  )}

                  {blk.type === 'image' && (
                    <div className="ai-image-block">
                      {blk.imageUrl ? (
                        <InteractiveImageStage
                          src={blk.imageUrl}
                          backupSrc={blk.imageBackupUrl}
                          alt={blk.title || blk.content || 'Ilustração Interativa'}
                          containMode={Boolean(
                            blk.imageIsDiagram || blk.imageStyle === 'scientific'
                          )}
                          sourceLabel={blk.imageSourceLabel}
                          hotspots={blk.hotspots || []}
                          isGeneratingHotspots={generatingPinsBlockId === blk.id}
                          onChangeHotspots={(nextPins) =>
                            updateBlock(blk.id, { hotspots: nextPins })
                          }
                          onAutoGenerateHotspots={async () => {
                            setGeneratingPinsBlockId(blk.id);
                            try {
                              const pins = await generateHotspotsViaApi({
                                prompt: blk.imagePrompt || blk.title || currentSection.title,
                                sectionTitle: currentSection.title,
                                department: project.department,
                              });
                              updateBlock(blk.id, { hotspots: pins });
                              onNotify(
                                `✦ ${pins.length} pinos interativos gerados! Experimente o Modo Explorar e o Quiz Visual.`
                              );
                            } finally {
                              setGeneratingPinsBlockId(null);
                            }
                          }}
                        />
                      ) : (
                        <div className="image-loading-placeholder">
                          ✦ Obtendo imagem interativa em alta definição...
                        </div>
                      )}
                      <input
                        type="text"
                        className="image-caption-input"
                        value={blk.content}
                        placeholder="Legenda editorial da imagem..."
                        onChange={(e) => updateBlock(blk.id, { content: e.target.value })}
                      />
                      <div className="image-prompt-bar no-print">
                        <input
                          type="text"
                          className="field-input"
                          value={blk.imagePrompt || ''}
                          placeholder="Descreva o órgão, mapa, diagrama ou cena..."
                          onChange={(e) =>
                            updateBlock(blk.id, { imagePrompt: e.target.value })
                          }
                        />
                        <select
                          className="field-input"
                          value={blk.imageSourceMode || 'auto'}
                          onChange={(e) =>
                            updateBlock(blk.id, {
                              imageSourceMode: e.target.value as ImageSourceMode,
                            })
                          }
                          title="Fonte de precisão visual"
                        >
                          <option value="auto">🎯 Auto (Atlas/IA)</option>
                          <option value="atlas">⚕ Atlas & Fotos Reais</option>
                          <option value="ai">🎨 IA Generativa</option>
                        </select>
                        <select
                          className="field-input"
                          value={blk.imageStyle || 'editorial'}
                          onChange={(e) =>
                            updateBlock(blk.id, {
                              imageStyle: e.target.value as ImageStylePreset,
                            })
                          }
                        >
                          <option value="scientific">Científico</option>
                          <option value="editorial">Editorial</option>
                          <option value="watercolor">Aquarela</option>
                          <option value="isometric">3D Isométrico</option>
                          <option value="minimal">Minimalista</option>
                          <option value="cinematic">Cinematográfico</option>
                        </select>
                        <button
                          type="button"
                          className="btn-open-editor"
                          disabled={generatingBlockId === blk.id}
                          onClick={() => void regenerateBlockImage(blk)}
                        >
                          {generatingBlockId === blk.id ? 'Buscando...' : '↻ Atualizar'}
                        </button>
                        <button
                          type="button"
                          className="btn-secondary mini-pill"
                          disabled={searchingBlockId === blk.id}
                          onClick={() => void loadCandidatesForBlock(blk)}
                        >
                          {searchingBlockId === blk.id ? '🔍...' : '🔍 6 opções'}
                        </button>
                      </div>

                      {(candidatesByBlock[blk.id] || []).length > 0 && (
                        <div className="candidates-panel inline-candidates no-print">
                          <div className="outline-preview-head">
                            <b>Escolha a imagem exata (Diagramas Reais + IA):</b>
                            <button
                              type="button"
                              className="link-btn"
                              onClick={() =>
                                setCandidatesByBlock((prev) => ({ ...prev, [blk.id]: [] }))
                              }
                            >
                              Fechar
                            </button>
                          </div>
                          <div className="candidates-picker-grid">
                            {candidatesByBlock[blk.id].map((cand) => (
                              <button
                                key={cand.id}
                                type="button"
                                className="candidate-pick-card"
                                onClick={() => {
                                  updateBlock(blk.id, {
                                    imageUrl: cand.url,
                                    imageIsDiagram: cand.isDiagram,
                                    imageSourceLabel: cand.badge,
                                    content: cand.title,
                                  });
                                  setCandidatesByBlock((prev) => ({
                                    ...prev,
                                    [blk.id]: [],
                                  }));
                                  onNotify('Imagem substituída com sucesso!');
                                }}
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
                    </div>
                  )}

                  {blk.type === 'dialogue' && (
                    <div className="dialogue-block">
                      <div className="dialogue-avatar-col">
                        {blk.characterAvatar ? (
                          <img
                            src={blk.characterAvatar}
                            alt={blk.characterName}
                            className="dialogue-avatar"
                          />
                        ) : (
                          <div className="avatar">P</div>
                        )}
                      </div>
                      <div className="dialogue-content-col">
                        <div className="dialogue-head-row">
                          {characters.length > 0 ? (
                            <select
                              className="char-picker-select no-print"
                              value={blk.characterId || ''}
                              onChange={(e) => {
                                const found = characters.find(
                                  (c) => c.id === e.target.value
                                );
                                if (found) {
                                  updateBlock(blk.id, {
                                    characterId: found.id,
                                    characterName: found.name,
                                    characterRole: found.role,
                                    characterAvatar: found.avatarUrl,
                                    characterPitch: found.pitch,
                                    characterRate: found.rate,
                                  });
                                }
                              }}
                            >
                              {characters.map((c) => (
                                <option key={c.id} value={c.id}>
                                  {c.name} — {c.role}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <b>{blk.characterName}</b>
                          )}
                          <button
                            type="button"
                            className="link-btn no-print"
                            onClick={() =>
                              speakSingleText(blk.content, {
                                pitch: blk.characterPitch ?? 1.05,
                                rate: blk.characterRate ?? 1.0,
                              })
                            }
                          >
                            🔊 Ouvir personagem
                          </button>
                        </div>
                        <textarea
                          className="dialogue-textarea"
                          rows={2}
                          value={blk.content}
                          onChange={(e) => updateBlock(blk.id, { content: e.target.value })}
                        />
                      </div>
                    </div>
                  )}

                  {blk.type === 'callout' && (
                    <div className={`callout-box variant-${blk.calloutVariant || 'concept'}`}>
                      <input
                        type="text"
                        className="callout-title-input"
                        value={blk.title || 'Destaque'}
                        onChange={(e) => updateBlock(blk.id, { title: e.target.value })}
                      />
                      <textarea
                        className="callout-body-input"
                        rows={2}
                        value={blk.content}
                        onChange={(e) => updateBlock(blk.id, { content: e.target.value })}
                      />
                    </div>
                  )}

                  {(blk.type === 'keypoints' || blk.type === 'planner') && (
                    <div className={`list-box ${blk.type === 'planner' ? 'planner-box' : ''}`}>
                      <input
                        type="text"
                        className="list-title-input"
                        value={blk.title || 'Pontos-Chave'}
                        onChange={(e) => updateBlock(blk.id, { title: e.target.value })}
                      />
                      <div className="list-items-stack">
                        {(blk.items || []).map((item, itemIdx) => (
                          <div key={itemIdx} className="list-item-row">
                            <span className="bullet-dot">
                              {blk.type === 'planner' ? '▢' : '✦'}
                            </span>
                            <input
                              type="text"
                              value={item}
                              onChange={(e) => {
                                const next = [...(blk.items || [])];
                                next[itemIdx] = e.target.value;
                                updateBlock(blk.id, { items: next });
                              }}
                            />
                            <button
                              type="button"
                              className="remove-item-btn no-print"
                              onClick={() => {
                                const next = (blk.items || []).filter((_, i) => i !== itemIdx);
                                updateBlock(blk.id, { items: next });
                              }}
                            >
                              ✕
                            </button>
                          </div>
                        ))}
                        <button
                          type="button"
                          className="add-item-link no-print"
                          onClick={() =>
                            updateBlock(blk.id, {
                              items: [...(blk.items || []), 'Novo item editável'],
                            })
                          }
                        >
                          ＋ Adicionar item
                        </button>
                      </div>
                    </div>
                  )}

                  {blk.type === 'slide' && (
                    <div className="inline-slide-card">
                      <div className="inline-slide-badge">🖥 QUADRO VISUAL / SLIDE 16:9</div>
                      <input
                        type="text"
                        className="inline-slide-title"
                        value={blk.title || 'Título do Slide'}
                        onChange={(e) => updateBlock(blk.id, { title: e.target.value })}
                      />
                      <textarea
                        className="inline-slide-body"
                        rows={2}
                        value={blk.content}
                        onChange={(e) => updateBlock(blk.id, { content: e.target.value })}
                      />
                      <div className="inline-slide-hint">
                        <span>🎨 Direção visual:</span>
                        <input
                          type="text"
                          value={blk.slideVisualHint || ''}
                          onChange={(e) => updateBlock(blk.id, { slideVisualHint: e.target.value })}
                        />
                      </div>
                    </div>
                  )}

                  {blk.type === 'exercise' && (
                    <div className="exercise-card">
                      <div className="exercise-head">
                        <input
                          type="text"
                          className="exercise-title-input"
                          value={blk.title || 'Atividade Prática'}
                          onChange={(e) => updateBlock(blk.id, { title: e.target.value })}
                        />
                        <button
                          type="button"
                          className="link-btn no-print"
                          onClick={() =>
                            setEditingExerciseId(editingExerciseId === blk.id ? null : blk.id)
                          }
                        >
                          {editingExerciseId === blk.id ? '✓ Concluir edição' : '✎ Editar alternativas'}
                        </button>
                      </div>

                      {editingExerciseId === blk.id ? (
                        <div className="exercise-edit-form">
                          <label className="field-label">
                            Pergunta / Enunciado
                            <input
                              type="text"
                              className="field-input"
                              value={blk.question || ''}
                              onChange={(e) => updateBlock(blk.id, { question: e.target.value })}
                            />
                          </label>
                          {(blk.options || []).map((opt, oIdx) => (
                            <div key={oIdx} className="exercise-opt-edit-row">
                              <input
                                type="radio"
                                name={`correct-${blk.id}`}
                                checked={blk.correctIndex === oIdx}
                                onChange={() => updateBlock(blk.id, { correctIndex: oIdx })}
                              />
                              <input
                                type="text"
                                className="field-input"
                                value={opt}
                                onChange={(e) => {
                                  const next = [...(blk.options || [])];
                                  next[oIdx] = e.target.value;
                                  updateBlock(blk.id, { options: next });
                                }}
                              />
                            </div>
                          ))}
                          <label className="field-label">
                            Explicação do Gabarito
                            <input
                              type="text"
                              className="field-input"
                              value={blk.explanation || ''}
                              onChange={(e) => updateBlock(blk.id, { explanation: e.target.value })}
                            />
                          </label>
                        </div>
                      ) : (
                        <div className="exercise-interactive">
                          <p className="exercise-question">{blk.question || blk.content}</p>
                          <div className="exercise-options">
                            {(blk.options || []).map((opt, oIdx) => {
                              const chosen = selectedAnswers[blk.id];
                              const hasChosen = chosen !== undefined;
                              const isCorrect = blk.correctIndex === oIdx;
                              const stateClass = hasChosen
                                ? isCorrect
                                  ? 'opt-correct'
                                  : chosen === oIdx
                                  ? 'opt-wrong'
                                  : ''
                                : '';

                              return (
                                <button
                                  key={oIdx}
                                  type="button"
                                  className={`exercise-opt-btn ${stateClass}`}
                                  onClick={() =>
                                    setSelectedAnswers((prev) => ({ ...prev, [blk.id]: oIdx }))
                                  }
                                >
                                  <span className="opt-letter">
                                    {String.fromCharCode(65 + oIdx)}
                                  </span>
                                  <span>{opt}</span>
                                </button>
                              );
                            })}
                          </div>
                          {selectedAnswers[blk.id] !== undefined && blk.explanation && (
                            <div className="exercise-feedback">
                              <b>Gabarito comentado:</b> {blk.explanation}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Add Block Bar with AI Image & Character Dialogue */}
            <div className="add-block-bar no-print">
              <span>＋ Inserir bloco:</span>
              <button type="button" onClick={() => void addBlock('heading')}>
                Subtítulo
              </button>
              <button type="button" onClick={() => void addBlock('paragraph')}>
                Parágrafo
              </button>
              <button
                type="button"
                className="highlight-add-btn"
                onClick={() => void addBlock('image')}
              >
                🎨 Ilustração IA
              </button>
              <button
                type="button"
                className="highlight-add-btn"
                onClick={() => void addBlock('dialogue')}
              >
                💬 Fala Personagem
              </button>
              <button type="button" onClick={() => void addBlock('callout')}>
                Destaque
              </button>
              <button type="button" onClick={() => void addBlock('keypoints')}>
                Lista-chave
              </button>
              <button type="button" onClick={() => void addBlock('planner')}>
                Planner
              </button>
              <button type="button" onClick={() => void addBlock('slide')}>
                Slide 16:9
              </button>
              <button type="button" onClick={() => void addBlock('exercise')}>
                Exercício
              </button>
            </div>

            {/* Print-only remaining sections */}
            <div className="print-only-rest">
              {project.sections
                .filter((_, idx) => idx !== safeIdx)
                .map((sec) => (
                  <div key={sec.id} className="print-section">
                    <h2>{sec.title}</h2>
                    <p className="print-sub">{sec.subtitle}</p>
                    {sec.blocks.map((b) => (
                      <div key={b.id} className="print-block">
                        {b.type === 'heading' && <h3>{b.content}</h3>}
                        {b.type === 'paragraph' && <p>{b.content}</p>}
                        {b.type === 'image' && b.imageUrl && (
                          <img
                            src={b.imageUrl}
                            alt={b.content}
                            style={{ maxWidth: '100%', margin: '10pt 0' }}
                          />
                        )}
                        {b.type === 'dialogue' && (
                          <blockquote>
                            <strong>{b.characterName}:</strong> &ldquo;{b.content}&rdquo;
                          </blockquote>
                        )}
                        {b.type === 'callout' && (
                          <blockquote>
                            <strong>{b.title}:</strong> {b.content}
                          </blockquote>
                        )}
                        {(b.type === 'keypoints' || b.type === 'planner') && (
                          <div>
                            <strong>{b.title}</strong>
                            <ul>
                              {(b.items || []).map((it, k) => (
                                <li key={k}>{it}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: COURSE MODULES CURRICULUM VIEW */}
      {activeTab === 'modules' && (
        <div className="modules-board">
          <div className="modules-board-head">
            <div>
              <h2>Trilha Pedagógica & Estrutura em Módulos</h2>
              <p>Visão panorâmica das aulas, status de produção e blocos multimídia.</p>
            </div>
            <button type="button" className="generate" onClick={addSection}>
              ＋ Adicionar Módulo / Aula
            </button>
          </div>

          <div className="modules-grid">
            {project.sections.map((sec, idx) => {
              const exCount = sec.blocks.filter((b) => b.type === 'exercise').length;
              const imgCount = sec.blocks.filter((b) => b.type === 'image').length;

              return (
                <article key={sec.id} className="module-card">
                  <div className="module-card-top">
                    <span className="module-number">MÓDULO {String(idx + 1).padStart(2, '0')}</span>
                    <span className={`status-pill status-${sec.status}`}>{sec.status}</span>
                  </div>
                  <h3>{sec.title}</h3>
                  <p>{sec.subtitle}</p>
                  <div className="module-stats">
                    <span>⏱ {sec.durationOrTag}</span>
                    <span>▤ {sec.blocks.length} blocos</span>
                    <span>🎨 {imgCount} artes IA</span>
                    <span>✣ {exCount} atividades</span>
                  </div>
                  <div className="module-card-actions">
                    <button
                      type="button"
                      className="btn-open-editor"
                      onClick={() => {
                        onSectionIndexChange(idx);
                        onTabChange('document');
                      }}
                    >
                      ✎ Editar conteúdo da aula
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: 16:9 SLIDE DECK & FULLSCREEN PRESENTER */}
      {activeTab === 'slides' && activeSlide && (
        <div className={`slides-studio ${fullscreenDeck ? 'slides-fullscreen' : ''}`}>
          <div className="slides-toolbar no-print">
            <span>
              Slide <b>{activeSlideIdx + 1}</b> de <b>{slidesDeck.length}</b>
            </span>
            <div className="slides-nav-btns">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => speakSingleText(`${activeSlide.title}. ${activeSlide.body}`)}
              >
                🔊 Narrar Slide
              </button>
              <button
                type="button"
                className="btn-secondary"
                disabled={activeSlideIdx === 0}
                onClick={() => setSlideCursor((c) => Math.max(0, c - 1))}
              >
                ← Anterior
              </button>
              <button
                type="button"
                className="btn-secondary"
                disabled={activeSlideIdx === slidesDeck.length - 1}
                onClick={() => setSlideCursor((c) => Math.min(slidesDeck.length - 1, c + 1))}
              >
                Próximo →
              </button>
              <button
                type="button"
                className="generate"
                onClick={() => setFullscreenDeck((prev) => !prev)}
              >
                {fullscreenDeck ? '✕ Sair da Tela Cheia' : '▶ Apresentar Tela Cheia'}
              </button>
            </div>
          </div>

          <div className={`slide-canvas-16x9 theme-${project.coverTheme}`}>
            {activeSlide.imageUrl && (
              <img
                src={activeSlide.imageUrl}
                alt=""
                className="cover-bg-artwork"
              />
            )}
            <div className="slide-canvas-inner">
              <span className="slide-kicker">{activeSlide.badge}</span>
              <h2 style={{ fontFamily: brandKit.headingFont }}>{activeSlide.title}</h2>
              <p className="slide-main-body">{activeSlide.body}</p>
              <div className="slide-visual-footer">
                <span>✦ Direção visual: {activeSlide.visualHint}</span>
                <span>
                  {activeSlideIdx + 1} / {slidesDeck.length}
                </span>
              </div>
            </div>
          </div>

          {!fullscreenDeck && (
            <div className="slide-thumbnails no-print">
              {slidesDeck.map((sl, idx) => (
                <button
                  key={sl.id}
                  type="button"
                  className={`slide-thumb ${idx === activeSlideIdx ? 'active' : ''}`}
                  onClick={() => setSlideCursor(idx)}
                >
                  <small>{String(idx + 1).padStart(2, '0')}</small>
                  <b>{sl.title}</b>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
