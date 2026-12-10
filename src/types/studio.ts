export type CreationMode = 'auto' | 'interactive';

export type ProjectFormat = 'ebook' | 'course' | 'workbook' | 'slides';

export type EditorTab = 'document' | 'modules' | 'slides';

export type NavSection =
  | 'home'
  | 'projects'
  | 'editor'
  | 'templates'
  | 'characters'
  | 'media'
  | 'voices'
  | 'brand';

export type BlockType =
  | 'heading'
  | 'paragraph'
  | 'callout'
  | 'keypoints'
  | 'exercise'
  | 'slide'
  | 'planner'
  | 'image'
  | 'dialogue';

export type ImageSourceMode = 'auto' | 'atlas' | 'ai';

export type HotspotColor = 'purple' | 'pink' | 'teal' | 'gold';

export interface ImageHotspot {
  id: string;
  x: number;
  y: number;
  label: string;
  description: string;
  category?: string;
  color?: HotspotColor;
}

export interface VisualCandidate {
  id: string;
  url: string;
  title: string;
  badge: string;
  isDiagram: boolean;
}

export interface ContentBlock {
  id: string;
  type: BlockType;
  title?: string;
  content: string;
  items?: string[];
  calloutVariant?: 'tip' | 'concept' | 'warning' | 'quote';
  question?: string;
  options?: string[];
  correctIndex?: number;
  explanation?: string;
  slideVisualHint?: string;
  // AI / Atlas Image block fields
  imageUrl?: string;
  imageBackupUrl?: string;
  imagePrompt?: string;
  imageStyle?: ImageStylePreset;
  imageSourceMode?: ImageSourceMode;
  imageIsDiagram?: boolean;
  imageSourceLabel?: string;
  hotspots?: ImageHotspot[];
  // Character Dialogue block fields
  characterId?: string;
  characterName?: string;
  characterRole?: string;
  characterAvatar?: string;
  characterPitch?: number;
  characterRate?: number;
}

export interface ProjectSection {
  id: string;
  title: string;
  subtitle: string;
  durationOrTag: string;
  status: 'rascunho' | 'revisado' | 'pronto';
  blocks: ContentBlock[];
}

export interface Project {
  id: string;
  title: string;
  subtitle: string;
  prompt: string;
  department: string;
  format: ProjectFormat;
  audience: string;
  tone: string;
  language: string;
  badge: string;
  coverTheme: 'midnight' | 'plum' | 'ocean' | 'royal' | 'emerald';
  coverImageUrl?: string;
  updatedAt: string;
  isDemo?: boolean;
  sections: ProjectSection[];
}

export type ImageStylePreset =
  | 'editorial'
  | 'scientific'
  | 'watercolor'
  | 'isometric'
  | 'minimal'
  | 'cinematic';

export interface MediaAsset {
  id: string;
  title: string;
  prompt: string;
  style: string;
  kind: 'image' | 'audio';
  mimeType: string;
  dataUrl: string;
  backupUrl?: string;
  isDiagram?: boolean;
  sourceLabel?: string;
  createdAt: string;
}

export interface Character {
  id: string;
  name: string;
  role: string;
  archetype: string;
  department: string;
  personality: string;
  appearance: string;
  voiceStyle: string;
  pitch: number;
  rate: number;
  colorAccent: string;
  sampleQuote: string;
  avatarUrl: string;
}

export interface BrandKit {
  brandName: string;
  tagline: string;
  logoText: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  headingFont: string;
  defaultTone: string;
  watermarkEnabled: boolean;
}

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  plan: string;
  credits: number;
}

export type AIProviderType = 'local' | 'gemini' | 'openai';

export interface AIEngineSettings {
  provider: AIProviderType;
  geminiKey: string;
  geminiModel: string;
  openaiKey: string;
  openaiModel: string;
  ttsVoice?: string;
  hasServerGeminiKey?: boolean;
  geminiKeyMasked?: string;
  hasServerOpenaiKey?: boolean;
  openaiKeyMasked?: string;
}

export interface ServerEngineStatus {
  provider: AIProviderType;
  hasGeminiKey: boolean;
  geminiKeyMasked: string;
  geminiModel: string;
  hasOpenaiKey: boolean;
  openaiKeyMasked: string;
  openaiModel: string;
  ttsVoice: string;
  backendOnline: boolean;
}

export type CopilotActionId =
  | 'organize'
  | 'summary'
  | 'exercises'
  | 'improve'
  | 'kids'
  | 'course'
  | 'spanish';

export interface CopilotMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
}

export interface GenerationBlueprint {
  prompt: string;
  department: string;
  format: ProjectFormat;
  audience: string;
  tone: string;
  sectionCount: number;
  customOutline: string[];
}
