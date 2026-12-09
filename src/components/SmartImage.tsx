import React, { useEffect, useState } from 'react';
import { buildClientFallbackSvg } from '../services/apiClient';

interface SmartImageProps {
  src?: string;
  backupSrc?: string;
  alt: string;
  className?: string;
  containMode?: boolean;
}

export const SmartImage: React.FC<SmartImageProps> = ({
  src,
  backupSrc,
  alt,
  className = '',
  containMode = false,
}) => {
  const safeFallback = buildClientFallbackSvg(alt || 'Ilustração Universal Creator');
  const [currentSrc, setCurrentSrc] = useState<string>(src || backupSrc || safeFallback);
  const [loaded, setLoaded] = useState<boolean>(Boolean(src?.startsWith('data:')));
  const [triedBackup, setTriedBackup] = useState<boolean>(false);

  useEffect(() => {
    const next = src || backupSrc || safeFallback;
    setCurrentSrc(next);
    setTriedBackup(false);
    setLoaded(next.startsWith('data:'));
  }, [src, backupSrc, safeFallback]);

  const handleError = () => {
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

  return (
    <div
      className={`smart-img-frame ${containMode ? 'smart-img-contain' : ''} ${
        loaded ? 'is-loaded' : 'is-loading'
      }`}
    >
      {!loaded && (
        <div className="smart-img-shimmer" aria-hidden="true">
          <span>✦ Carregando imagem em alta definição...</span>
        </div>
      )}
      <img
        src={currentSrc}
        alt={alt}
        className={`${className} ${containMode ? 'img-fit-contain' : ''}`}
        loading="lazy"
        onLoad={() => setLoaded(true)}
        onError={handleError}
      />
    </div>
  );
};
