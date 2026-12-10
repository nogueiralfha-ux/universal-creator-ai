import React, { useEffect, useRef, useState } from 'react';
import { uid } from '../services/aiEngine';
import { buildClientFallbackSvg } from '../services/apiClient';
import { HotspotColor, ImageHotspot } from '../types/studio';
import { speakSingleText } from '../utils/ambientAudio';

type StageMode = 'explore' | 'quiz' | 'edit';

interface InteractiveImageStageProps {
  src?: string;
  backupSrc?: string;
  alt: string;
  containMode?: boolean;
  sourceLabel?: string;
  hotspots: ImageHotspot[];
  isGeneratingHotspots?: boolean;
  onChangeHotspots: (next: ImageHotspot[]) => void;
  onAutoGenerateHotspots: () => void;
}

function playFeedbackTone(success: boolean): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const now = ctx.currentTime;

    osc.type = success ? 'sine' : 'triangle';
    if (success) {
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.setValueAtTime(659.25, now + 0.09);
    } else {
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.setValueAtTime(195, now + 0.1);
    }

    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.25);
    setTimeout(() => void ctx.close(), 350);
  } catch {
    // ignore audio restrictions
  }
}

export const InteractiveImageStage: React.FC<InteractiveImageStageProps> = ({
  src,
  backupSrc,
  alt,
  containMode = false,
  sourceLabel,
  hotspots,
  isGeneratingHotspots = false,
  onChangeHotspots,
  onAutoGenerateHotspots,
}) => {
  const safeFallback = buildClientFallbackSvg(alt || 'Diagrama Interativo');
  const [currentSrc, setCurrentSrc] = useState<string>(src || backupSrc || safeFallback);
  const [loaded, setLoaded] = useState<boolean>(Boolean(src?.startsWith('data:')));
  const [triedBackup, setTriedBackup] = useState<boolean>(false);

  const [mode, setMode] = useState<StageMode>('explore');
  const [showPins, setShowPins] = useState<boolean>(true);
  const [activePinId, setActivePinId] = useState<string | null>(hotspots[0]?.id || null);
  const [draggingPinId, setDraggingPinId] = useState<string | null>(null);
  const didDragMoveRef = useRef<boolean>(false);

  // Quiz Visual state
  const [quizOrder, setQuizOrder] = useState<string[]>([]);
  const [quizStep, setQuizStep] = useState<number>(0);
  const [quizSolvedIds, setQuizSolvedIds] = useState<string[]>([]);
  const [quizFirstTryHits, setQuizFirstTryHits] = useState<number>(0);
  const [hadWrongOnCurrentStep, setHadWrongOnCurrentStep] = useState<boolean>(false);
  const [quizShowHint, setQuizShowHint] = useState<boolean>(false);
  const [quizFeedback, setQuizFeedback] = useState<{
    kind: 'ok' | 'err';
    text: string;
  } | null>(null);

  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const next = src || backupSrc || safeFallback;
    setCurrentSrc(next);
    setTriedBackup(false);
    setLoaded(next.startsWith('data:'));
  }, [src, backupSrc, safeFallback]);

  useEffect(() => {
    if (hotspots.length > 0 && !hotspots.some((h) => h.id === activePinId)) {
      setActivePinId(hotspots[0].id);
    }
  }, [hotspots, activePinId]);

  const startQuiz = () => {
    if (hotspots.length === 0) return;
    const shuffled = [...hotspots.map((h) => h.id)].sort(() => Math.random() - 0.5);
    setQuizOrder(shuffled);
    setQuizStep(0);
    setQuizSolvedIds([]);
    setQuizFirstTryHits(0);
    setHadWrongOnCurrentStep(false);
    setQuizShowHint(false);
    setQuizFeedback(null);
    setShowPins(true);
    setMode('quiz');
  };

  const handleImageError = () => {
    if (!triedBackup && backupSrc && currentSrc !== backupSrc) {
      setTriedBackup(true);
      setCurrentSrc(backupSrc);
      return;
    }
    if (currentSrc !== safeFallback) {
      setCurrentSrc(safeFallback);
      setLoaded(true);
    }
  };

  const computePercentCoords = (clientX: number, clientY: number) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return { x: 50, y: 50 };
    const x = Math.round(
      Math.max(4, Math.min(96, ((clientX - rect.left) / rect.width) * 100)) * 10
    ) / 10;
    const y = Math.round(
      Math.max(5, Math.min(95, ((clientY - rect.top) / rect.height) * 100)) * 10
    ) / 10;
    return { x, y };
  };

  const handleStageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (mode !== 'edit') return;
    if (didDragMoveRef.current) {
      didDragMoveRef.current = false;
      return;
    }
    if ((e.target as HTMLElement).closest('.hotspot-pin-btn')) return;

    const { x, y } = computePercentCoords(e.clientX, e.clientY);
    const colors: HotspotColor[] = ['purple', 'teal', 'pink', 'gold'];
    const newPin: ImageHotspot = {
      id: uid('hs'),
      x,
      y,
      label: `Ponto ${hotspots.length + 1}`,
      category: 'Destaque',
      description: 'Descreva aqui a função, conceito ou detalhe desta região da imagem.',
      color: colors[hotspots.length % colors.length],
    };
    const next = [...hotspots, newPin];
    onChangeHotspots(next);
    setActivePinId(newPin.id);
  };

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingPinId || mode !== 'edit') return;
    didDragMoveRef.current = true;
    const { x, y } = computePercentCoords(e.clientX, e.clientY);
    onChangeHotspots(
      hotspots.map((h) => (h.id === draggingPinId ? { ...h, x, y } : h))
    );
  };

  const handleStagePointerUp = () => {
    if (draggingPinId) {
      setDraggingPinId(null);
    }
  };

  const handlePinClick = (pin: ImageHotspot, index: number) => {
    if (mode === 'explore' || mode === 'edit') {
      setActivePinId(pin.id);
      return;
    }

    // Quiz Mode interaction
    const targetId = quizOrder[quizStep];
    if (!targetId) return;
    const targetPin = hotspots.find((h) => h.id === targetId);
    if (!targetPin) return;

    if (pin.id === targetId) {
      playFeedbackTone(true);
      const nextSolved = [...quizSolvedIds, pin.id];
      setQuizSolvedIds(nextSolved);
      if (!hadWrongOnCurrentStep) {
        setQuizFirstTryHits((prev) => prev + 1);
      }
      setQuizFeedback({
        kind: 'ok',
        text: `✓ Correto! Pino #${index + 1} é "${pin.label}" — ${pin.description}`,
      });
      setQuizShowHint(false);
      setHadWrongOnCurrentStep(false);

      if (quizStep + 1 < quizOrder.length) {
        setTimeout(() => {
          setQuizStep((s) => s + 1);
          setQuizFeedback(null);
        }, 1500);
      } else {
        setQuizStep(quizOrder.length);
      }
    } else {
      playFeedbackTone(false);
      setHadWrongOnCurrentStep(true);
      setQuizFeedback({
        kind: 'err',
        text: `Quase! O pino #${index + 1} corresponde a "${pin.label}". Tente localizar "${targetPin.label}"!`,
      });
    }
  };

  const activePinIndex = hotspots.findIndex((h) => h.id === activePinId);
  const activePin = activePinIndex >= 0 ? hotspots[activePinIndex] : hotspots[0];

  const currentQuizTarget =
    mode === 'quiz' && quizStep < quizOrder.length
      ? hotspots.find((h) => h.id === quizOrder[quizStep])
      : null;

  const isQuizFinished = mode === 'quiz' && quizOrder.length > 0 && quizStep >= quizOrder.length;

  return (
    <div className="interactive-visual-wrapper">
      {/* Top Interactive Mode Bar */}
      <div className="image-source-topbar no-print">
        <span className="image-source-tag">
          {sourceLabel || (containMode ? '⚕ Diagrama Interativo' : '🎨 Mapa Visual Interativo')}
        </span>

        <div className="hotspot-mode-pills">
          <button
            type="button"
            className={mode === 'explore' ? 'active' : ''}
            onClick={() => setMode('explore')}
          >
            🔎 Explorar ({hotspots.length})
          </button>

          {hotspots.length >= 2 && (
            <button
              type="button"
              className={mode === 'quiz' ? 'active' : ''}
              onClick={startQuiz}
            >
              🎯 Quiz Visual
            </button>
          )}

          <button
            type="button"
            className={mode === 'edit' ? 'active' : ''}
            onClick={() => {
              setMode('edit');
              setShowPins(true);
            }}
          >
            📍 Editar Pinos
          </button>

          {hotspots.length === 0 ? (
            <button
              type="button"
              className="auto-pins-btn"
              disabled={isGeneratingHotspots}
              onClick={onAutoGenerateHotspots}
            >
              {isGeneratingHotspots ? '✦ Criando...' : '✦ Gerar Pinos IA'}
            </button>
          ) : (
            mode === 'explore' && (
              <button
                type="button"
                className="toggle-pins-eye"
                onClick={() => setShowPins((p) => !p)}
                title="Mostrar ou ocultar pinos sobre a imagem"
              >
                {showPins ? '👁 Ocultar' : '👁 Mostrar'}
              </button>
            )
          )}
        </div>
      </div>

      {/* Quiz Challenge Banner */}
      {mode === 'quiz' && currentQuizTarget && (
        <div className="hotspot-quiz-banner no-print">
          <div className="quiz-banner-main">
            <span className="quiz-step-badge">
              Desafio {quizStep + 1} de {quizOrder.length}
            </span>
            <span>
              Onde fica: <b>{currentQuizTarget.label}</b>?
            </span>
          </div>
          <div className="quiz-banner-actions">
            <button
              type="button"
              className="link-btn"
              onClick={() => setQuizShowHint((h) => !h)}
            >
              💡 {quizShowHint ? 'Ocultar dica' : 'Dica'}
            </button>
            <button
              type="button"
              className="link-btn"
              onClick={() =>
                speakSingleText(`Localize na imagem: ${currentQuizTarget.label}`)
              }
            >
              🔊 Ouvir
            </button>
          </div>
          {quizShowHint && (
            <div className="quiz-hint-text">
              <b>Dica funcional:</b> {currentQuizTarget.description}
            </div>
          )}
        </div>
      )}

      {/* Quiz Finished Celebration */}
      {isQuizFinished && (
        <div className="hotspot-quiz-finish no-print">
          <div>
            <b>
              🏆 Desafio Concluído! Acertos de primeira: {quizFirstTryHits} de{' '}
              {quizOrder.length}
            </b>
            <p>Você identificou todas as regiões interativas deste diagrama.</p>
          </div>
          <button type="button" className="generate" onClick={startQuiz}>
            ↻ Jogar Novamente
          </button>
        </div>
      )}

      {/* Edit Mode Helper Banner */}
      {mode === 'edit' && (
        <div className="hotspot-edit-banner no-print">
          <span>
            📍 <b>Clique na imagem</b> para criar um novo pino ou <b>arraste um pino</b> para posicioná-lo com precisão.
          </span>
          <button
            type="button"
            className="link-btn"
            disabled={isGeneratingHotspots}
            onClick={onAutoGenerateHotspots}
          >
            {isGeneratingHotspots ? '✦ Gerando...' : '↻ Recriar 4 pinos com IA'}
          </button>
        </div>
      )}

      {/* Outer Frame + Pixel-Locked Inner Image Stage */}
      <div
        className={`smart-img-frame ${containMode ? 'smart-img-contain' : ''} ${
          loaded ? 'is-loaded' : 'is-loading'
        } ${mode === 'edit' ? 'stage-edit-cursor' : ''}`}
      >
        {!loaded && (
          <div className="smart-img-shimmer" aria-hidden="true">
            <span>✦ Carregando imagem interativa...</span>
          </div>
        )}

        <div
          ref={stageRef}
          className="hotspot-inner-stage"
          onClick={handleStageClick}
          onPointerMove={handleStagePointerMove}
          onPointerUp={handleStagePointerUp}
          onPointerLeave={handleStagePointerUp}
        >
          <img
            src={currentSrc}
            alt={alt}
            className={containMode ? 'img-fit-contain' : 'block-rendered-img'}
            draggable={false}
            onLoad={() => setLoaded(true)}
            onError={handleImageError}
          />

          {loaded &&
            showPins &&
            hotspots.map((pin, idx) => {
              const isSelected =
                (mode === 'explore' || mode === 'edit') && activePin?.id === pin.id;
              const isSolved = mode === 'quiz' && quizSolvedIds.includes(pin.id);

              return (
                <button
                  key={pin.id}
                  type="button"
                  className={`hotspot-pin-btn pin-${pin.color || 'purple'} ${
                    isSelected ? 'pin-active' : ''
                  } ${isSolved ? 'pin-solved' : ''}`}
                  style={{ left: `${pin.x}%`, top: `${pin.y}%` }}
                  title={mode === 'quiz' ? `Pino ${idx + 1}` : `${idx + 1}. ${pin.label}`}
                  onPointerDown={(e) => {
                    if (mode === 'edit') {
                      e.stopPropagation();
                      didDragMoveRef.current = false;
                      setDraggingPinId(pin.id);
                      setActivePinId(pin.id);
                    }
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    handlePinClick(pin, idx);
                  }}
                >
                  <span>{isSolved ? '✓' : idx + 1}</span>
                </button>
              );
            })}
        </div>
      </div>

      {/* Quiz Live Feedback Toast */}
      {mode === 'quiz' && quizFeedback && (
        <div className={`hotspot-quiz-feedback ${quizFeedback.kind} no-print`}>
          {quizFeedback.text}
        </div>
      )}

      {/* Explore Mode: Active Pin Details Card + Clickable Structure Chips */}
      {mode === 'explore' && hotspots.length > 0 && activePin && (
        <div className="hotspot-inspector-card no-print">
          <div className="inspector-top">
            <div className="inspector-title-group">
              <span className={`pin-mini-badge pin-${activePin.color || 'purple'}`}>
                {activePinIndex + 1}
              </span>
              <div>
                {activePin.category && (
                  <small className="inspector-cat">{activePin.category}</small>
                )}
                <b>{activePin.label}</b>
              </div>
            </div>
            <div className="inspector-actions">
              <button
                type="button"
                className="link-btn"
                onClick={() =>
                  speakSingleText(`${activePin.label}. ${activePin.description}`)
                }
              >
                🔊 Ouvir explicação
              </button>
              {hotspots.length > 1 && (
                <button
                  type="button"
                  className="btn-secondary mini-pill"
                  onClick={() => {
                    const nextIdx = (activePinIndex + 1) % hotspots.length;
                    setActivePinId(hotspots[nextIdx].id);
                  }}
                >
                  Próximo pino →
                </button>
              )}
            </div>
          </div>

          <p className="inspector-desc">{activePin.description}</p>

          <div className="hotspot-legend-chips">
            {hotspots.map((h, i) => (
              <button
                key={h.id}
                type="button"
                className={`legend-chip ${h.id === activePin.id ? 'active' : ''}`}
                onClick={() => {
                  setShowPins(true);
                  setActivePinId(h.id);
                }}
              >
                <span>{i + 1}</span> {h.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Edit Mode: Pin Properties Editor */}
      {mode === 'edit' && activePin && (
        <div className="hotspot-editor-form no-print">
          <div className="wizard-grid-3">
            <label className="field-label">
              Nome da Estrutura / Pino #{activePinIndex + 1}
              <input
                type="text"
                className="field-input"
                value={activePin.label}
                onChange={(e) =>
                  onChangeHotspots(
                    hotspots.map((h) =>
                      h.id === activePin.id ? { ...h, label: e.target.value } : h
                    )
                  )
                }
              />
            </label>

            <label className="field-label">
              Categoria / Sistema
              <input
                type="text"
                className="field-input"
                value={activePin.category || ''}
                onChange={(e) =>
                  onChangeHotspots(
                    hotspots.map((h) =>
                      h.id === activePin.id ? { ...h, category: e.target.value } : h
                    )
                  )
                }
              />
            </label>

            <label className="field-label">
              Cor do Pino
              <select
                className="field-input"
                value={activePin.color || 'purple'}
                onChange={(e) =>
                  onChangeHotspots(
                    hotspots.map((h) =>
                      h.id === activePin.id
                        ? { ...h, color: e.target.value as HotspotColor }
                        : h
                    )
                  )
                }
              >
                <option value="purple">🟣 Roxo Studio</option>
                <option value="teal">🟢 Turquesa Científico</option>
                <option value="pink">🩷 Rosa Destaque</option>
                <option value="gold">🟡 Dourado Âmbar</option>
              </select>
            </label>
          </div>

          <div className="hotspot-edit-desc-row">
            <label className="field-label" style={{ flex: 1 }}>
              Explicação Didática (exibida ao clicar e usada como dica no Quiz Visual)
              <input
                type="text"
                className="field-input"
                value={activePin.description}
                onChange={(e) =>
                  onChangeHotspots(
                    hotspots.map((h) =>
                      h.id === activePin.id ? { ...h, description: e.target.value } : h
                    )
                  )
                }
              />
            </label>
            <button
              type="button"
              className="btn-secondary danger-mini"
              onClick={() => {
                const next = hotspots.filter((h) => h.id !== activePin.id);
                onChangeHotspots(next);
                setActivePinId(next[0]?.id || null);
              }}
            >
              🗑 Remover pino
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
