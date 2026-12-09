import React, { useState } from 'react';
import { BrandKit } from '../types/studio';

interface BrandKitViewProps {
  brandKit: BrandKit;
  onSaveBrandKit: (updated: BrandKit) => Promise<void>;
}

export const BrandKitView: React.FC<BrandKitViewProps> = ({
  brandKit,
  onSaveBrandKit,
}) => {
  const [draft, setDraft] = useState<BrandKit>(brandKit);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveBrandKit(draft);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="library-view">
      <div className="library-header">
        <div>
          <span className="modal-kicker">▣ KIT DE MARCA EDITORIAL</span>
          <h1>Identidade Visual & Diretrizes da Marca</h1>
          <p>
            Configure cores, tipografia, assinatura editorial e tom de voz aplicados automaticamente nas capas, imagens IA, slides e PDFs.
          </p>
        </div>
      </div>

      <div className="brand-split">
        <form onSubmit={handleSubmit} className="studio-generator-card">
          <div className="wizard-grid-2">
            <label className="field-label">
              Nome da Editora / Escola / Marca
              <input
                type="text"
                className="field-input"
                value={draft.brandName}
                onChange={(e) => setDraft({ ...draft, brandName: e.target.value })}
                required
              />
            </label>

            <label className="field-label">
              Sigla / Monograma do Selo (2–3 letras)
              <input
                type="text"
                maxLength={3}
                className="field-input"
                value={draft.logoText}
                onChange={(e) =>
                  setDraft({ ...draft, logoText: e.target.value.toUpperCase() })
                }
              />
            </label>
          </div>

          <label className="field-label">
            Slogan / Assinatura Editorial
            <input
              type="text"
              className="field-input"
              value={draft.tagline}
              onChange={(e) => setDraft({ ...draft, tagline: e.target.value })}
            />
          </label>

          <div className="wizard-grid-3">
            <label className="field-label">
              Cor Primária
              <div className="color-picker-row">
                <input
                  type="color"
                  value={draft.primaryColor}
                  onChange={(e) => setDraft({ ...draft, primaryColor: e.target.value })}
                />
                <span>{draft.primaryColor}</span>
              </div>
            </label>

            <label className="field-label">
              Cor Secundária
              <div className="color-picker-row">
                <input
                  type="color"
                  value={draft.secondaryColor}
                  onChange={(e) => setDraft({ ...draft, secondaryColor: e.target.value })}
                />
                <span>{draft.secondaryColor}</span>
              </div>
            </label>

            <label className="field-label">
              Cor de Destaque
              <div className="color-picker-row">
                <input
                  type="color"
                  value={draft.accentColor}
                  onChange={(e) => setDraft({ ...draft, accentColor: e.target.value })}
                />
                <span>{draft.accentColor}</span>
              </div>
            </label>
          </div>

          <div className="wizard-grid-2">
            <label className="field-label">
              Tipografia de Títulos
              <select
                className="field-input"
                value={draft.headingFont}
                onChange={(e) => setDraft({ ...draft, headingFont: e.target.value })}
              >
                <option value="Plus Jakarta Sans">Plus Jakarta Sans (Moderna Studio)</option>
                <option value="Inter">Inter (Limpa & Técnica)</option>
                <option value="Georgia">Georgia (Clássica Editorial)</option>
              </select>
            </label>

            <label className="field-label">
              Tom de Voz Padrão
              <input
                type="text"
                className="field-input"
                value={draft.defaultTone}
                onChange={(e) => setDraft({ ...draft, defaultTone: e.target.value })}
              />
            </label>
          </div>

          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={draft.watermarkEnabled}
              onChange={(e) =>
                setDraft({ ...draft, watermarkEnabled: e.target.checked })
              }
            />
            <span>Exibir selo da marca nas capas, slides 16:9 e documentos exportados</span>
          </label>

          <div className="modal-footer">
            <button type="submit" className="generate" disabled={saving}>
              {saving ? 'Salvando no SQLite...' : '✦ Salvar e Aplicar Kit de Marca'}
            </button>
          </div>
        </form>

        {/* Live Brand Preview */}
        <div className="brand-preview-card">
          <span className="modal-kicker">PRÉ-VISUALIZAÇÃO AO VIVO</span>
          <div
            className="brand-mock-cover"
            style={{
              background: `linear-gradient(135deg, #0b1329 0%, ${draft.primaryColor} 60%, ${draft.secondaryColor} 100%)`,
              fontFamily: draft.headingFont,
            }}
          >
            <div className="brand-mock-top">
              <div
                className="brand-mock-logo"
                style={{
                  background: `linear-gradient(135deg, ${draft.primaryColor}, ${draft.secondaryColor})`,
                }}
              >
                {draft.logoText || 'UC'}
              </div>
              <span>{draft.brandName}</span>
            </div>
            <div>
              <small style={{ color: draft.accentColor }}>COLEÇÃO OFICIAL</small>
              <h3>Exemplo de Capa & Slide 16:9</h3>
              <p>{draft.tagline}</p>
            </div>
          </div>
          <p className="muted-hint">
            As novas ilustrações IA e exportações Word/PDF usarão automaticamente esta identidade.
          </p>
        </div>
      </div>
    </div>
  );
};
