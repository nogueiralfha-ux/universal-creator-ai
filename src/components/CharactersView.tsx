import React, { useState } from 'react';
import { DEPARTMENTS } from '../data/catalog';
import { Character, Project } from '../types/studio';

interface CharactersViewProps {
  characters: Character[];
  activeProject: Project | null;
  onCreateOrUpdateCharacter: (charData: Partial<Character>) => Promise<void>;
  onDeleteCharacter: (id: string) => void;
  onSpeakSample: (text: string, pitch: number, rate: number) => void;
  onInsertCharacterDialogue: (character: Character) => void;
  onGenerateStoryWithCharacter: (character: Character) => void;
}

export const CharactersView: React.FC<CharactersViewProps> = ({
  characters,
  activeProject,
  onCreateOrUpdateCharacter,
  onDeleteCharacter,
  onSpeakSample,
  onInsertCharacterDialogue,
  onGenerateStoryWithCharacter,
}) => {
  const [showForm, setShowForm] = useState(false);
  const [busy, setBusy] = useState(false);

  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [department, setDepartment] = useState('Histórias e aventuras');
  const [personality, setPersonality] = useState('');
  const [appearance, setAppearance] = useState('');
  const [voiceStyle, setVoiceStyle] = useState('Expressiva e amigável');
  const [pitch, setPitch] = useState(1.05);
  const [rate, setRate] = useState(1.0);
  const [sampleQuote, setSampleQuote] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || busy) return;
    setBusy(true);
    try {
      await onCreateOrUpdateCharacter({
        name: name.trim(),
        role: role.trim() || 'Personagem do Estúdio',
        archetype: role.trim() || 'Mentor / Protagonista',
        department,
        personality:
          personality.trim() || 'Carismático, curioso e sempre pronto para ensinar na prática.',
        appearance: appearance.trim() || `Retrato ilustrado de ${name.trim()}`,
        voiceStyle,
        pitch,
        rate,
        colorAccent: '#7656ee',
        sampleQuote:
          sampleQuote.trim() ||
          `Olá! Eu sou ${name.trim()} e vou acompanhar você nesta jornada criativa!`,
      });
      setName('');
      setRole('');
      setPersonality('');
      setAppearance('');
      setSampleQuote('');
      setShowForm(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="library-view">
      <div className="library-header">
        <div>
          <span className="modal-kicker">♙ ESTÚDIO DE PERSONAGENS & MENTORES IA</span>
          <h1>Elenco Criativo ({characters.length})</h1>
          <p>
            Crie protagonistas para livros ilustrados ou tutores para cursos, com retrato IA, voz própria e diálogos no editor.
          </p>
        </div>
        <button
          type="button"
          className="generate"
          onClick={() => setShowForm((prev) => !prev)}
        >
          {showForm ? '✕ Fechar criador' : '＋ Novo Personagem IA'}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="studio-generator-card">
          <h3>Criar Novo Personagem com Retrato & Voz</h3>
          <div className="wizard-grid-3">
            <label className="field-label">
              Nome do Personagem
              <input
                type="text"
                className="field-input"
                placeholder="Ex.: Capitão Orion / Dra. Marina"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </label>

            <label className="field-label">
              Papel / Arquétipo
              <input
                type="text"
                className="field-input"
                placeholder="Ex.: Explorador Espacial / Tutora de Inglês"
                value={role}
                onChange={(e) => setRole(e.target.value)}
              />
            </label>

            <label className="field-label">
              Departamento Principal
              <select
                className="field-input"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
              >
                {DEPARTMENTS.map((d) => (
                  <option key={d.id} value={d.deptName}>
                    {d.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="wizard-grid-2">
            <label className="field-label">
              Personalidade & Estilo Pedagógico
              <input
                type="text"
                className="field-input"
                placeholder="Ex.: Bem-humorado, usa metáforas visuais e incentiva perguntas..."
                value={personality}
                onChange={(e) => setPersonality(e.target.value)}
              />
            </label>

            <label className="field-label">
              Aparência Visual (para gerar o Retrato IA)
              <input
                type="text"
                className="field-input"
                placeholder="Ex.: Casaco azul estelar, óculos redondos luminosos..."
                value={appearance}
                onChange={(e) => setAppearance(e.target.value)}
              />
            </label>
          </div>

          <div className="wizard-grid-3">
            <label className="field-label">
              Estilo da Voz
              <input
                type="text"
                className="field-input"
                value={voiceStyle}
                onChange={(e) => setVoiceStyle(e.target.value)}
              />
            </label>

            <label className="field-label">
              Timbre / Tom (Pitch: {pitch.toFixed(2)})
              <input
                type="range"
                min="0.65"
                max="1.45"
                step="0.05"
                value={pitch}
                onChange={(e) => setPitch(Number(e.target.value))}
              />
            </label>

            <label className="field-label">
              Velocidade (Rate: {rate.toFixed(2)}x)
              <input
                type="range"
                min="0.75"
                max="1.35"
                step="0.05"
                value={rate}
                onChange={(e) => setRate(Number(e.target.value))}
              />
            </label>
          </div>

          <label className="field-label">
            Frase-Assinatura (para teste de voz e diálogos)
            <input
              type="text"
              className="field-input"
              placeholder="Ex.: Vamos descobrir juntos o segredo por trás deste capítulo!"
              value={sampleQuote}
              onChange={(e) => setSampleQuote(e.target.value)}
            />
          </label>

          <div className="modal-footer">
            <button type="submit" className="generate" disabled={busy}>
              {busy ? '✦ Gerando retrato e salvando...' : '✦ Salvar Personagem no Banco'}
            </button>
          </div>
        </form>
      )}

      <div className="characters-grid">
        {characters.map((ch) => (
          <article key={ch.id} className="character-card">
            <div className="character-card-head">
              <img src={ch.avatarUrl} alt={ch.name} className="character-avatar-lg" />
              <div className="character-title-meta">
                <span className="dept-tag">{ch.department}</span>
                <h3>{ch.name}</h3>
                <small>{ch.role}</small>
              </div>
              <button
                type="button"
                className="mini-icon-btn danger-mini"
                onClick={() => onDeleteCharacter(ch.id)}
                title="Remover personagem"
              >
                ✕
              </button>
            </div>

            <p className="character-bio">{ch.personality}</p>

            <blockquote className="character-quote">
              &ldquo;{ch.sampleQuote}&rdquo;
            </blockquote>

            <div className="character-voice-pill">
              <span>♬ Voz: {ch.voiceStyle}</span>
              <button
                type="button"
                className="link-btn"
                onClick={() => onSpeakSample(ch.sampleQuote, ch.pitch, ch.rate)}
              >
                🔊 Ouvir voz
              </button>
            </div>

            <div className="character-actions">
              <button
                type="button"
                className="generate"
                onClick={() => onGenerateStoryWithCharacter(ch)}
              >
                ✦ Criar Projeto com {ch.name.split(' ')[0]}
              </button>
              {activeProject && (
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => onInsertCharacterDialogue(ch)}
                  title={`Inserir diálogo em ${activeProject.title}`}
                >
                  💬 Inserir fala
                </button>
              )}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};
