import React, { useEffect, useState } from 'react';
import { MediaAsset, Project } from '../types/studio';
import {
  AmbientPreset,
  ambientEngine,
  extractSectionNarrationItems,
  speakSingleText,
} from '../utils/ambientAudio';

interface VoiceStudioViewProps {
  projects: Project[];
  activeProject: Project | null;
  mediaAssets: MediaAsset[];
  hasCloudOpenAiTts: boolean;
  onGenerateCloudMp3: (params: {
    text: string;
    voice: string;
    title: string;
  }) => Promise<void>;
}

const AMBIENT_TRACKS: Array<{ id: AmbientPreset; label: string; desc: string }> = [
  { id: 'lofi', label: '♫ Lo-Fi Foco Suave', desc: 'Acordes quentes para estudo e leitura concentrada' },
  { id: 'piano', label: '♬ Piano Editorial Sereno', desc: 'Harmonia leve ideal para audiobooks e contos' },
  { id: 'forest', label: '🌿 Bosque & Brisa Calma', desc: 'Ambiência natural relaxante para histórias' },
  { id: 'science', label: '◈ Pulso Científico', desc: 'Arpejo minimalista para aulas e tecnologia' },
];

export const VoiceStudioView: React.FC<VoiceStudioViewProps> = ({
  projects,
  activeProject,
  mediaAssets,
  hasCloudOpenAiTts,
  onGenerateCloudMp3,
}) => {
  const targetProject = activeProject || projects[0];
  const [selectedProjId, setSelectedProjId] = useState(targetProject?.id || '');
  const [selectedSecIdx, setSelectedSecIdx] = useState(0);
  const [customScript, setCustomScript] = useState('');

  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceURI, setSelectedVoiceURI] = useState('');
  const [cloudVoice, setCloudVoice] = useState('nova');
  const [rate, setRate] = useState(1.0);
  const [pitch, setPitch] = useState(1.0);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [busyMp3, setBusyMp3] = useState(false);

  const [activeAmbient, setActiveAmbient] = useState<AmbientPreset | null>(
    ambientEngine.getActivePreset()
  );
  const [ambientVolume, setAmbientVolume] = useState(0.18);

  const currentProject = projects.find((p) => p.id === selectedProjId) || targetProject;
  const currentSection =
    currentProject?.sections[selectedSecIdx] || currentProject?.sections[0];

  useEffect(() => {
    const loadVoices = () => {
      if (!('speechSynthesis' in window)) return;
      const list = window.speechSynthesis.getVoices();
      const sorted = [...list].sort((a, b) => {
        const aPt = a.lang.toLowerCase().startsWith('pt') ? 0 : 1;
        const bPt = b.lang.toLowerCase().startsWith('pt') ? 0 : 1;
        return aPt - bPt;
      });
      setVoices(sorted);
      if (sorted.length > 0 && !selectedVoiceURI) {
        setSelectedVoiceURI(sorted[0].voiceURI);
      }
    };
    loadVoices();
    if ('speechSynthesis' in window) {
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }
  }, [selectedVoiceURI]);

  useEffect(() => {
    if (currentSection) {
      const text = extractSectionNarrationItems(currentSection)
        .map((it) => it.text)
        .join('\n\n');
      setCustomScript(text);
    }
  }, [selectedProjId, selectedSecIdx, currentSection]);

  const handlePlayLocalNarration = () => {
    if (!customScript.trim()) return;
    setIsSpeaking(true);
    speakSingleText(customScript, {
      voiceURI: selectedVoiceURI,
      rate,
      pitch,
      onEnd: () => setIsSpeaking(false),
    });
  };

  const handleStopNarration = () => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  };

  const handleToggleAmbient = (preset: AmbientPreset) => {
    if (activeAmbient === preset) {
      ambientEngine.stop();
      setActiveAmbient(null);
    } else {
      ambientEngine.start(preset, ambientVolume);
      setActiveAmbient(preset);
    }
  };

  const audioAssets = mediaAssets.filter((m) => m.kind === 'audio');

  return (
    <div className="library-view">
      <div className="library-header">
        <div>
          <span className="modal-kicker">♬ ESTÚDIO DE VOZES, AUDIOBOOK & TRILHAS</span>
          <h1>Narração em Voz IA & Ambiência Sonora</h1>
          <p>
            Transforme capítulos e aulas em audiobooks narrados ao vivo ou exporte arquivos MP3 com trilhas ambiente de fundo.
          </p>
        </div>
      </div>

      <div className="voice-studio-grid">
        {/* Left: Audiobook Narration Console */}
        <div className="studio-generator-card">
          <h3>1. Console de Narração / Audiobook</h3>

          <div className="wizard-grid-2">
            <label className="field-label">
              Projeto para Narrar
              <select
                className="field-input"
                value={selectedProjId}
                onChange={(e) => {
                  setSelectedProjId(e.target.value);
                  setSelectedSecIdx(0);
                }}
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            </label>

            <label className="field-label">
              Capítulo / Módulo
              <select
                className="field-input"
                value={selectedSecIdx}
                onChange={(e) => setSelectedSecIdx(Number(e.target.value))}
              >
                {(currentProject?.sections || []).map((s, idx) => (
                  <option key={s.id} value={idx}>
                    {s.title}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="wizard-grid-3">
            <label className="field-label">
              Voz do Sistema (Instantânea)
              <select
                className="field-input"
                value={selectedVoiceURI}
                onChange={(e) => setSelectedVoiceURI(e.target.value)}
              >
                {voices.length === 0 ? (
                  <option value="">Voz Padrão PT-BR</option>
                ) : (
                  voices.map((v) => (
                    <option key={v.voiceURI} value={v.voiceURI}>
                      {v.name} ({v.lang})
                    </option>
                  ))
                )}
              </select>
            </label>

            <label className="field-label">
              Velocidade ({rate.toFixed(2)}x)
              <input
                type="range"
                min="0.75"
                max="1.5"
                step="0.05"
                value={rate}
                onChange={(e) => setRate(Number(e.target.value))}
              />
            </label>

            <label className="field-label">
              Entonação ({pitch.toFixed(2)})
              <input
                type="range"
                min="0.7"
                max="1.4"
                step="0.05"
                value={pitch}
                onChange={(e) => setPitch(Number(e.target.value))}
              />
            </label>
          </div>

          <label className="field-label">
            Roteiro de Narração (você pode editar livremente antes de narrar)
            <textarea
              className="field-input script-textarea"
              rows={7}
              value={customScript}
              onChange={(e) => setCustomScript(e.target.value)}
            />
          </label>

          <div className="voice-controls-row">
            {!isSpeaking ? (
              <button
                type="button"
                className="generate"
                onClick={handlePlayLocalNarration}
              >
                🔊 Narrar Agora em Tempo Real
              </button>
            ) : (
              <button
                type="button"
                className="btn-stop-voice"
                onClick={handleStopNarration}
              >
                ⏹ Parar Narração
              </button>
            )}

            <div className="cloud-tts-inline">
              <select
                className="field-input"
                value={cloudVoice}
                onChange={(e) => setCloudVoice(e.target.value)}
                title="Voz Neural Cloud (OpenAI TTS)"
              >
                <option value="nova">Voz Neural: Nova (Calorosa)</option>
                <option value="alloy">Voz Neural: Alloy (Equilibrada)</option>
                <option value="onyx">Voz Neural: Onyx (Grave Editorial)</option>
                <option value="shimmer">Voz Neural: Shimmer (Suave)</option>
              </select>
              <button
                type="button"
                className="btn-secondary"
                disabled={busyMp3}
                onClick={async () => {
                  setBusyMp3(true);
                  try {
                    await onGenerateCloudMp3({
                      text: customScript,
                      voice: cloudVoice,
                      title: `Audiobook · ${currentSection?.title || 'Narração'}`,
                    });
                  } finally {
                    setBusyMp3(false);
                  }
                }}
              >
                {busyMp3
                  ? 'Gerando MP3...'
                  : hasCloudOpenAiTts
                  ? '↓ Gerar MP3 Neural'
                  : '🔊 Testar / Exportar Voz'}
              </button>
            </div>
          </div>
        </div>

        {/* Right: Procedural Ambient Soundtrack Mixer */}
        <div className="studio-generator-card">
          <h3>2. Trilhas Sonoras Ambiente (Sintetizador Web Audio)</h3>
          <p className="muted-hint">
            Toque uma trilha procedural suave de fundo durante a leitura, estudo ou apresentação de slides — funciona 100% offline.
          </p>

          <div className="ambient-list">
            {AMBIENT_TRACKS.map((tr) => {
              const playing = activeAmbient === tr.id;
              return (
                <button
                  key={tr.id}
                  type="button"
                  className={`provider-choice ambient-card ${playing ? 'selected' : ''}`}
                  onClick={() => handleToggleAmbient(tr.id)}
                >
                  <div className="ambient-row-top">
                    <b>{tr.label}</b>
                    <span className={playing ? 'ready' : 'muted-pill'}>
                      {playing ? '● TOCANDO' : '▶ Tocar'}
                    </span>
                  </div>
                  <small>{tr.desc}</small>
                </button>
              );
            })}
          </div>

          <label className="field-label" style={{ marginTop: 10 }}>
            Volume da Trilha Ambiente ({Math.round(ambientVolume * 100)}%)
            <input
              type="range"
              min="0.03"
              max="0.45"
              step="0.02"
              value={ambientVolume}
              onChange={(e) => {
                const v = Number(e.target.value);
                setAmbientVolume(v);
                ambientEngine.setVolume(v);
              }}
            />
          </label>

          {audioAssets.length > 0 && (
            <div className="saved-audios-box">
              <b>Narrações MP3 Salvas ({audioAssets.length})</b>
              {audioAssets.map((aud) => (
                <div key={aud.id} className="saved-audio-item">
                  <small>{aud.title}</small>
                  <audio controls src={aud.dataUrl} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
