import React from 'react';
import { BrandConcept, BrandStyleId, ProductTemplate } from '../types';

interface BrandMockupPreviewProps {
  concept: BrandConcept;
  product: ProductTemplate;
  styleId: BrandStyleId;
}

export const BrandMockupPreview: React.FC<BrandMockupPreviewProps> = ({
  concept,
  product,
  styleId,
}) => {
  const isDarkLabel = styleId === 'luxury_gold' || styleId === 'bold_performance';
  const labelTextColor = isDarkLabel ? '#f8fafc' : '#0f172a';
  const labelMutedColor = isDarkLabel ? 'rgba(248,250,252,0.72)' : 'rgba(15,23,42,0.68)';

  return (
    <div className="mockup-stage">
      <div
        className="mockup-glow"
        style={{
          background: `radial-gradient(circle, ${concept.primaryColorHsl} 0%, transparent 70%)`,
        }}
      />

      <div className="mockup-badge-top">
        <span>PRÉVIA VISUAL DA SUA LINHA</span>
        <strong>{concept.suggestedHandle}</strong>
      </div>

      <div className={`container-render shape-${product.containerShape}`}>
        {product.containerShape === 'dropper' && (
          <div className="bottle-dropper">
            <div className="dropper-bulb" />
            <div
              className="dropper-collar"
              style={{ background: concept.primaryColorHsl }}
            />
            <div className="bottle-body">
              <div
                className="product-label"
                style={{
                  background: concept.labelBgHsl,
                  color: labelTextColor,
                  borderColor: concept.primaryColorHsl,
                }}
              >
                <span className="label-eyebrow" style={{ color: concept.primaryColorHsl }}>
                  PRIVATE FORMULA
                </span>
                <h4 className="label-brand">{concept.brandName}</h4>
                <div
                  className="label-divider"
                  style={{ background: concept.primaryColorHsl }}
                />
                <p className="label-product">{concept.heroProductTitle}</p>
                <small style={{ color: labelMutedColor }}>30 mL • 1.0 fl.oz</small>
              </div>
            </div>
          </div>
        )}

        {product.containerShape === 'jar' && (
          <div className="supplement-jar">
            <div
              className="jar-lid"
              style={{ borderBottomColor: concept.primaryColorHsl }}
            />
            <div className="jar-body">
              <div
                className="product-label jar-label"
                style={{
                  background: concept.labelBgHsl,
                  color: labelTextColor,
                  borderLeft: `4px solid ${concept.primaryColorHsl}`,
                }}
              >
                <span className="label-eyebrow" style={{ color: concept.primaryColorHsl }}>
                  CLINICAL GRADE
                </span>
                <h4 className="label-brand">{concept.brandName}</h4>
                <p className="label-product">{concept.heroProductTitle}</p>
                <div className="jar-pills">
                  {concept.heroClaims.slice(0, 2).map((claim) => (
                    <span
                      key={claim}
                      style={{
                        borderColor: concept.primaryColorHsl,
                        color: labelTextColor,
                      }}
                    >
                      {claim}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {product.containerShape === 'tshirt' && (
          <div className="apparel-card">
            <div
              className="hangtag"
              style={{
                background: concept.labelBgHsl,
                color: labelTextColor,
                borderColor: concept.primaryColorHsl,
              }}
            >
              <div className="hangtag-hole" style={{ borderColor: concept.primaryColorHsl }} />
              <span className="label-eyebrow" style={{ color: concept.primaryColorHsl }}>
                ORIGINAL EDITION
              </span>
              <h4 className="label-brand">{concept.brandName}</h4>
              <div
                className="label-divider"
                style={{ background: concept.primaryColorHsl }}
              />
              <p className="label-product">{concept.heroProductTitle}</p>
              <small style={{ color: labelMutedColor }}>DESIGNED FOR MOVEMENT</small>
            </div>
          </div>
        )}

        {product.containerShape === 'pouch' && (
          <div className="food-pouch">
            <div className="pouch-seal" />
            <div
              className="pouch-body"
              style={{
                background: concept.labelBgHsl,
                color: labelTextColor,
                borderColor: concept.primaryColorHsl,
              }}
            >
              <span className="label-eyebrow" style={{ color: concept.primaryColorHsl }}>
                RESERVA ESPECIAL
              </span>
              <h4 className="label-brand">{concept.brandName}</h4>
              <div
                className="label-divider"
                style={{ background: concept.primaryColorHsl }}
              />
              <p className="label-product">{concept.heroProductTitle}</p>
              <small style={{ color: labelMutedColor }}>PESO LÍQ. 250g • LOTE EXCLUSIVO</small>
            </div>
          </div>
        )}
      </div>

      <p className="mockup-tagline">“{concept.tagline}”</p>

      <div className="mockup-claims-row">
        {concept.heroClaims.map((claim) => (
          <span key={claim} className="claim-chip">
            ✦ {claim}
          </span>
        ))}
      </div>
    </div>
  );
};
