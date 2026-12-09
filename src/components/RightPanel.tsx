import React, { useState } from 'react';
import {
  AIEngineSettings,
  CopilotActionId,
  CopilotMessage,
  NavSection,
  Project,
} from '../types/studio';

interface RightPanelProps {
  activeNav: NavSection;
  activeProject: Project | null;
  engineSettings: AIEngineSettings;
  backendOnline: boolean;
  copilotMessages: CopilotMessage[];
  copilotBusy: boolean;
  canUndoCopilot: boolean;
  onCopilotQuickAction: (action: CopilotActionId, promptFallback: string) => void;
  onSendCopilotChat: (text: string) => void;
  onUndoCopilot: () => void;
  onOpenEngineConfig: () => void;
}

const QUICK_ACTIONS: Array<{ id: CopilotActionId; label: string; promptText: string }> = [
  {
    id: 'organize',
    label: 'Organizar a estrutura',
    promptText: 'Organize melhor a estrutura do meu material',
  },
  {
    id: 'summary',
    label: 'Criar um sumário',
    promptText: 'Crie um sumário detalhado',
  },
  {
    id: 'exercises',
    label: 'Adicionar exercícios',
    promptText: 'Adicione atividades e exercícios comentados',
  },
  {
    id: 'improve',
    label: 'Melhorar o texto',
    promptText: 'Melhore o texto e a clareza didática',
  },
  {
    id: 'kids',
    label: 'Adaptar para crianças',
    promptText: 'Adapte o conteúdo para crianças de forma lúdica',
  },
  {
    id: 'course',
    label: 'Transformar em curso',
    promptText: 'Transforme em um curso completo com módulos e aulas',
  },
  {
    id: 'spanish',
    label: 'Traduzir para espanhol',
    promptText: 'Crie uma versão/resumo em espanhol',
  },
];

export const RightPanel: React.FC<RightPanelProps> = ({
  activeNav,
  activeProject,
  engineSettings,
  backendOnline,
  copilotMessages,
  copilotBusy,
  canUndoCopilot,
  onCopilotQuickAction,
  onSendCopilotChat,
  onUndoCopilot,
  onOpenEngineConfig,
}) => {
  const [chatOpen, setChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState('');

  const isEditorContext = activeNav === 'editor' && Boolean(activeProject);

  const providerLabel =
    engineSettings.provider === 'gemini' &&
    (engineSettings.hasServerGeminiKey || engineSettings.geminiKey)
      ? 'Google Gemini (Proxy Seguro)'
      : engineSettings.provider === 'openai' &&
        (engineSettings.hasServerOpenaiKey || engineSettings.openaiKey)
      ? 'OpenAI (Proxy Seguro)'
      : 'Motor Híbrido Local';

  const handleSubmitChat = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = chatInput.trim();
    if (!trimmed || copilotBusy) return;
    onSendCopilotChat(trimmed);
    setChatInput('');
  };

  return (
    <aside className="right" aria-label="Copiloto IA e Motor de Criação">
      <div className="copilot">
        <div className="copilot-head-row">
          <div className="copilot-title">
            <span className="spark">✦</span> COPILOTO IA
          </div>
          {isEditorContext && canUndoCopilot && (
            <button
              type="button"
              className="undo-pill"
              onClick={onUndoCopilot}
              title="Desfazer última ação do Copiloto"
            >
              ↺ Desfazer
            </button>
          )}
        </div>

        <p>
          {isEditorContext
            ? `Atuando em "${activeProject?.title}". Clique para aplicar direto no projeto:`
            : 'Posso enriquecer sua ideia ou transformar projetos abertos no editor.'}
        </p>

        <div className="suggestion-list">
          {QUICK_ACTIONS.map((act) => (
            <button
              key={act.id}
              type="button"
              onClick={() => onCopilotQuickAction(act.id, act.promptText)}
            >
              ♧ &nbsp; {act.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          className="chat"
          onClick={() => setChatOpen((prev) => !prev)}
        >
          ▣ &nbsp; {chatOpen ? 'Ocultar chat do copiloto' : 'Conversar com o copiloto'}
        </button>

        {chatOpen && (
          <div className="copilot-chat-box">
            <div className="copilot-messages">
              {copilotMessages.length === 0 ? (
                <div className="copilot-empty">
                  Peça sugestões ou digite <b>&ldquo;Adicione um exemplo prático sobre...&rdquo;</b> para inserir um bloco na seção atual.
                </div>
              ) : (
                copilotMessages.map((m) => (
                  <div key={m.id} className={`copilot-msg ${m.role}`}>
                    <span className="msg-author">{m.role === 'user' ? 'Você' : '✦ Copiloto'}</span>
                    <p>{m.text}</p>
                  </div>
                ))
              )}
              {copilotBusy && <div className="copilot-typing">✦ Copiloto pensando...</div>}
            </div>
            <form onSubmit={handleSubmitChat} className="copilot-form">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Pergunte ou peça um bloco..."
                aria-label="Mensagem para o Copiloto IA"
              />
              <button type="submit" disabled={copilotBusy || !chatInput.trim()}>
                →
              </button>
            </form>
          </div>
        )}
      </div>

      <div className="engine">
        <div className="engine-head-flex">
          <div className="engine-label">MOTOR DE CRIAÇÃO</div>
          <button type="button" className="setup-btn" onClick={onOpenEngineConfig}>
            ⚙ Configurar
          </button>
        </div>
        <h3>Capacidades, não modelos</h3>
        <p>
          Provedor: <b>{providerLabel}</b>.{' '}
          {backendOnline
            ? 'Persistência ativa em Banco SQLite com chaves protegidas no servidor.'
            : 'Modo local ativo.'}
        </p>

        <div className="engine-row">
          <b>Texto e estrutura</b>
          <span className="status-on">● ATIVO</span>
        </div>
        <div className="engine-row">
          <b>Geração de imagens & capas</b>
          <span className="status-on">● ATIVO</span>
        </div>
        <div className="engine-row">
          <b>Personagens & Kit de marca</b>
          <span className="status-on">● ATIVO</span>
        </div>
        <div className="engine-row">
          <b>Vozes, Audiobook & Trilhas</b>
          <span className="status-on">● ATIVO</span>
        </div>
        <div className="engine-row">
          <b>Banco SQLite & Exportação</b>
          <span className="status-on">{backendOnline ? '● CONECTADO' : '● LOCAL'}</span>
        </div>
      </div>

      <p className="right-note">
        Arquitetura Full-Stack: todas as criações são salvas automaticamente no banco SQLite local e as chaves de API nunca ficam expostas no cliente.
      </p>
    </aside>
  );
};
