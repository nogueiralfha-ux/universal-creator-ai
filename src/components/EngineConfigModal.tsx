import React, { useEffect, useState } from 'react';
import { AIEngineSettings, AIProviderType } from '../types/studio';

interface EngineConfigModalProps {
  isOpen: boolean;
  settings: AIEngineSettings;
  backendOnline: boolean;
  onClose: () => void;
  onSave: (newSettings: AIEngineSettings) => Promise<void>;
}

export const EngineConfigModal: React.FC<EngineConfigModalProps> = ({
  isOpen,
  settings,
  backendOnline,
  onClose,
  onSave,
}) => {
  const [provider, setProvider] = useState<AIProviderType>(settings.provider);
  const [geminiKey, setGeminiKey] = useState('');
  const [geminiModel, setGeminiModel] = useState(settings.geminiModel);
  const [openaiKey, setOpenaiKey] = useState('');
  const [openaiModel, setOpenaiModel] = useState(settings.openaiModel);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setProvider(settings.provider);
      setGeminiModel(settings.geminiModel);
      setOpenaiModel(settings.openaiModel);
      setGeminiKey('');
      setOpenaiKey('');
    }
  }, [isOpen, settings]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    await onSave({
      ...settings,
      provider,
      geminiKey: geminiKey.trim(),
      geminiModel: geminiModel.trim() || 'gemini-2.5-flash',
      openaiKey: openaiKey.trim(),
      openaiModel: openaiModel.trim() || 'gpt-4o-mini',
    });
    setSaving(false);
    onClose();
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="engine-modal-title">
      <div className="modal-card">
        <div className="modal-header">
          <div>
            <span className="modal-kicker">⚙ COFRE DE IA NO SERVIDOR BACKEND</span>
            <h2 id="engine-modal-title">Configurar Motor de Criação, Imagens & Voz</h2>
          </div>
          <button type="button" className="icon-close" onClick={onClose} aria-label="Fechar">
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="wizard-body">
          <div className="provider-cards">
            <button
              type="button"
              className={`provider-choice ${provider === 'local' ? 'selected' : ''}`}
              onClick={() => setProvider('local')}
            >
              <b>✦ Motor Local Inteligente</b>
              <small>Instantâneo e gratuito: gera projetos, artes vetoriais HD e narração local.</small>
            </button>

            <button
              type="button"
              className={`provider-choice ${provider === 'gemini' ? 'selected' : ''}`}
              onClick={() => setProvider('gemini')}
            >
              <b>◈ Google Gemini API</b>
              <small>Proxy seguro via backend Node.js (ex.: gemini-2.5-flash) com fallback local.</small>
            </button>

            <button
              type="button"
              className={`provider-choice ${provider === 'openai' ? 'selected' : ''}`}
              onClick={() => setProvider('openai')}
            >
              <b>◎ OpenAI (GPT + DALL-E + TTS)</b>
              <small>Habilita geração GPT, imagens DALL-E 3 e narração neural MP3.</small>
            </button>
          </div>

          {provider === 'gemini' && (
            <div className="wizard-grid-2">
              <label className="field-label">
                Chave Gemini {settings.geminiKeyMasked ? `(Salva: ${settings.geminiKeyMasked})` : ''}
                <input
                  type="password"
                  className="field-input"
                  placeholder={
                    settings.hasServerGeminiKey
                      ? 'Deixe em branco para manter a chave salva...'
                      : 'AIzaSy...'
                  }
                  value={geminiKey}
                  onChange={(e) => setGeminiKey(e.target.value)}
                  autoComplete="off"
                />
              </label>
              <label className="field-label">
                Modelo Gemini
                <input
                  type="text"
                  className="field-input"
                  value={geminiModel}
                  onChange={(e) => setGeminiModel(e.target.value)}
                />
              </label>
            </div>
          )}

          {provider === 'openai' && (
            <div className="wizard-grid-2">
              <label className="field-label">
                Chave OpenAI {settings.openaiKeyMasked ? `(Salva: ${settings.openaiKeyMasked})` : ''}
                <input
                  type="password"
                  className="field-input"
                  placeholder={
                    settings.hasServerOpenaiKey
                      ? 'Deixe em branco para manter a chave salva...'
                      : 'sk-...'
                  }
                  value={openaiKey}
                  onChange={(e) => setOpenaiKey(e.target.value)}
                  autoComplete="off"
                />
              </label>
              <label className="field-label">
                Modelo OpenAI
                <input
                  type="text"
                  className="field-input"
                  value={openaiModel}
                  onChange={(e) => setOpenaiModel(e.target.value)}
                />
              </label>
            </div>
          )}

          <div className="security-notice">
            <b>
              🔒 {backendOnline ? 'Cofre Backend SQLite Ativo:' : 'Proteção de Sessão:'}
            </b>{' '}
            As chaves enviadas ficam armazenadas exclusivamente no servidor Node.js/SQLite (nunca são devolvidas em texto aberto para o navegador) e todas as chamadas passam pelo proxy <code>/api/ai/*</code>.
          </div>

          <div className="modal-footer">
            <button type="button" className="btn-secondary" onClick={onClose}>
              Cancelar
            </button>
            <button type="submit" className="generate" disabled={saving}>
              {saving ? 'Salvando no servidor...' : 'Salvar configuração'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
