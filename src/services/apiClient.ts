import {
  AIProviderType,
  BrandKit,
  Character,
  ImageHotspot,
  ImageSourceMode,
  ImageStylePreset,
  MediaAsset,
  Project,
  ServerEngineStatus,
  UserAccount,
  VisualCandidate,
} from '../types/studio';

export interface BootstrapPayload {
  user: UserAccount;
  projects: Project[];
  characters: Character[];
  mediaAssets: MediaAsset[];
  brandKit: BrandKit | null;
  engineStatus: ServerEngineStatus;
}

export function buildClientFallbackSvg(
  prompt: string,
  style: ImageStylePreset = 'editorial',
  primary = '#7656ee',
  secondary = '#e943a7'
): string {
  const safe = prompt
    .slice(0, 48)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720">
    <defs>
      <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#0d152c"/>
        <stop offset="55%" stop-color="${primary}"/>
        <stop offset="100%" stop-color="${secondary}"/>
      </linearGradient>
    </defs>
    <rect width="1280" height="720" fill="url(#g)"/>
    <circle cx="920" cy="300" r="190" fill="#ffffff" fill-opacity="0.12"/>
    <circle cx="920" cy="300" r="110" fill="#ffffff" fill-opacity="0.18"/>
    <rect x="72" y="510" width="760" height="120" rx="20" fill="#07101e" fill-opacity="0.62"/>
    <text x="102" y="555" fill="#42c6d4" font-family="Inter,Arial,sans-serif" font-size="15" font-weight="800" letter-spacing="2">UNIVERSAL CREATOR AI · ${style.toUpperCase()}</text>
    <text x="102" y="596" fill="#ffffff" font-family="Inter,Arial,sans-serif" font-size="26" font-weight="700">${safe}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export async function fetchBootstrap(): Promise<BootstrapPayload | null> {
  try {
    const res = await fetch('/api/bootstrap', { credentials: 'include' });
    if (!res.ok) return null;
    return (await res.json()) as BootstrapPayload;
  } catch {
    return null;
  }
}

export async function syncProjectsToDb(projects: Project[]): Promise<boolean> {
  try {
    const res = await fetch('/api/projects/sync', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ projects }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function saveCharacterToDb(character: Partial<Character>): Promise<Character | null> {
  try {
    const res = await fetch('/api/characters', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ character }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data.character as Character;
  } catch {
    return null;
  }
}

export async function deleteCharacterFromDb(id: string): Promise<boolean> {
  try {
    const res = await fetch(`/api/characters/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      credentials: 'include',
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function saveBrandKitToDb(brandKit: BrandKit): Promise<boolean> {
  try {
    const res = await fetch('/api/brand-kit', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ brandKit }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function generateImageViaApi(params: {
  prompt: string;
  sectionTitle?: string;
  department?: string;
  style: ImageStylePreset;
  aspect?: '16:9' | '1:1' | '3:4';
  sourceMode?: ImageSourceMode;
  isAvatar?: boolean;
  withHotspots?: boolean;
  saveToLibrary?: boolean;
  brandKit?: BrandKit | null;
}): Promise<{
  asset: MediaAsset;
  usedEngine: string;
  sourceLabel?: string;
  isDiagram?: boolean;
  backupUrl?: string;
  hotspots?: ImageHotspot[];
}> {
  try {
    const res = await fetch('/api/ai/generate-image', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(params),
    });
    if (res.ok) {
      return await res.json();
    }
  } catch {
    // fallback below
  }

  // Offline/client direct Flux URL + SVG backup
  const fluxUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(
    `${params.prompt}, clean high quality illustration, no text, no watermark`
  )}?width=1024&height=576&model=flux&nologo=true`;

  const fallbackUrl = buildClientFallbackSvg(
    params.prompt,
    params.style,
    params.brandKit?.primaryColor,
    params.brandKit?.secondaryColor
  );

  return {
    usedEngine: 'client-flux',
    sourceLabel: 'IA Generativa',
    backupUrl: fallbackUrl,
    asset: {
      id: `med-${Date.now()}`,
      title: params.prompt.slice(0, 42),
      prompt: params.prompt,
      style: params.style,
      kind: 'image',
      mimeType: 'image/jpeg',
      dataUrl: navigator.onLine ? fluxUrl : fallbackUrl,
      backupUrl: fallbackUrl,
      createdAt: new Date().toISOString(),
    },
  };
}

export async function generateHotspotsViaApi(params: {
  prompt: string;
  sectionTitle?: string;
  department?: string;
}): Promise<ImageHotspot[]> {
  try {
    const res = await fetch('/api/ai/generate-hotspots', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(params),
    });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data.hotspots)) return data.hotspots as ImageHotspot[];
    }
  } catch {
    // fallback below
  }
  return [
    {
      id: `hs-${Date.now()}-1`,
      x: 32,
      y: 36,
      label: 'Ponto Principal',
      category: 'Destaque Visual',
      description: `Estrutura central relacionada a ${params.sectionTitle || params.prompt}.`,
      color: 'purple',
    },
    {
      id: `hs-${Date.now()}-2`,
      x: 68,
      y: 54,
      label: 'Detalhe Complementar',
      category: 'Aplicação',
      description: 'Clique em Editar Pinos para arrastar ou personalizar esta explicação.',
      color: 'teal',
    },
  ];
}

export async function searchVisualCandidatesViaApi(params: {
  prompt: string;
  department?: string;
  style?: ImageStylePreset;
  aspect?: '16:9' | '1:1' | '3:4';
}): Promise<VisualCandidate[]> {
  try {
    const res = await fetch('/api/ai/search-images', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(params),
    });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data.candidates)) return data.candidates as VisualCandidate[];
    }
  } catch {
    // ignore
  }
  return [];
}

export async function uploadMediaToDb(params: {
  title: string;
  prompt: string;
  style: string;
  kind: 'image' | 'audio';
  mimeType: string;
  dataUrl: string;
}): Promise<MediaAsset | null> {
  try {
    const res = await fetch('/api/media', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(params),
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data.asset as MediaAsset;
  } catch {
    return null;
  }
}

export async function deleteMediaFromDb(id: string): Promise<boolean> {
  try {
    const res = await fetch(`/api/media/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      credentials: 'include',
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function generateCloudTtsViaApi(params: {
  text: string;
  voice: string;
  title: string;
}): Promise<{ asset?: MediaAsset; fallbackBrowserSpeech?: boolean }> {
  try {
    const res = await fetch('/api/ai/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(params),
    });
    if (res.ok) return await res.json();
  } catch {
    // ignore
  }
  return { fallbackBrowserSpeech: true };
}

export async function updateServerEngineConfig(params: {
  provider: AIProviderType;
  geminiKey?: string;
  geminiModel?: string;
  openaiKey?: string;
  openaiModel?: string;
  ttsVoice?: string;
}): Promise<ServerEngineStatus | null> {
  try {
    const res = await fetch('/api/engine/config', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(params),
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data.engineStatus as ServerEngineStatus;
  } catch {
    return null;
  }
}

export async function authRegister(params: {
  name: string;
  email: string;
  password: string;
}): Promise<{ user?: UserAccount; error?: string }> {
  try {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(params),
    });
    return await res.json();
  } catch {
    return { error: 'Servidor backend indisponível.' };
  }
}

export async function authLogin(params: {
  email: string;
  password: string;
}): Promise<{ user?: UserAccount; error?: string }> {
  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(params),
    });
    return await res.json();
  } catch {
    return { error: 'Servidor backend indisponível.' };
  }
}

export async function authLogout(): Promise<void> {
  try {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
  } catch {
    // ignore
  }
}
