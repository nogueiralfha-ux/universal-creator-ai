import React, { useEffect, useRef, useState } from 'react';
import { AuthWorkspaceModal } from './components/AuthWorkspaceModal';
import { BrandKitView } from './components/BrandKitView';
import { CharactersView } from './components/CharactersView';
import { DashboardView } from './components/DashboardView';
import { EngineConfigModal } from './components/EngineConfigModal';
import { ImageStudioView } from './components/ImageStudioView';
import { InteractiveWizardModal } from './components/InteractiveWizardModal';
import { ProjectsLibraryView } from './components/ProjectsLibraryView';
import { RightPanel } from './components/RightPanel';
import { Sidebar } from './components/Sidebar';
import { StructuredEditor } from './components/StructuredEditor';
import { TemplatesView } from './components/TemplatesView';
import { VoiceStudioView } from './components/VoiceStudioView';
import { INITIAL_PROJECTS } from './data/catalog';
import {
  applyCopilotActionToProject,
  askCopilotChat,
  generateProjectWithHybridEngine,
  inferBlueprintFromPrompt,
  loadEngineSettings,
  saveEngineSettings,
  uid,
} from './services/aiEngine';
import {
  authLogin,
  authLogout,
  authRegister,
  deleteCharacterFromDb,
  deleteMediaFromDb,
  fetchBootstrap,
  generateCloudTtsViaApi,
  generateImageViaApi,
  saveBrandKitToDb,
  saveCharacterToDb,
  syncProjectsToDb,
  updateServerEngineConfig,
  uploadMediaToDb,
} from './services/apiClient';
import {
  AIEngineSettings,
  BrandKit,
  Character,
  ContentBlock,
  CopilotActionId,
  CopilotMessage,
  CreationMode,
  EditorTab,
  GenerationBlueprint,
  ImageSourceMode,
  ImageStylePreset,
  MediaAsset,
  NavSection,
  Project,
  ProjectFormat,
  UserAccount,
  VisualCandidate,
} from './types/studio';
import { speakSingleText } from './utils/ambientAudio';

const PROJECTS_STORAGE_KEY = 'ucai_projects_v3';

const DEFAULT_BRAND_KIT: BrandKit = {
  brandName: 'Universal Creator Press',
  tagline: 'Conhecimento estruturado, visual e interativo',
  logoText: 'UC',
  primaryColor: '#7656ee',
  secondaryColor: '#e943a7',
  accentColor: '#42c6d4',
  headingFont: 'Plus Jakarta Sans',
  defaultTone: 'Didático, claro e inspirador',
  watermarkEnabled: true,
};

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
}

export const App: React.FC = () => {
  const [projects, setProjects] = useState<Project[]>(() => {
    try {
      const saved = localStorage.getItem(PROJECTS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Project[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return INITIAL_PROJECTS;
  });

  const [characters, setCharacters] = useState<Character[]>([]);
  const [mediaAssets, setMediaAssets] = useState<MediaAsset[]>([]);
  const [brandKit, setBrandKit] = useState<BrandKit>(DEFAULT_BRAND_KIT);
  const [user, setUser] = useState<UserAccount>({
    id: 'usr-default-workspace',
    name: 'Meu Workspace',
    email: 'workspace@universalcreator.ai',
    plan: 'Studio Híbrido · SQLite',
    credits: 1200,
  });

  const [backendOnline, setBackendOnline] = useState(false);
  const [dbSyncState, setDbSyncState] = useState<'synced' | 'saving' | 'local'>('local');
  const bootstrappedRef = useRef(false);

  const [activeNav, setActiveNav] = useState<NavSection>('home');
  const [activeProjectId, setActiveProjectId] = useState<string | null>(INITIAL_PROJECTS[0].id);
  const [editorTab, setEditorTab] = useState<EditorTab>('document');
  const [activeSectionIndex, setActiveSectionIndex] = useState(0);

  const [prompt, setPrompt] = useState('');
  const [mode, setMode] = useState<CreationMode>('auto');
  const [selectedDepartment, setSelectedDepartment] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);

  const [wizardOpen, setWizardOpen] = useState(false);
  const [engineModalOpen, setEngineModalOpen] = useState(false);
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [engineSettings, setEngineSettings] = useState<AIEngineSettings>(() => loadEngineSettings());

  const [copilotMessages, setCopilotMessages] = useState<CopilotMessage[]>([]);
  const [copilotBusy, setCopilotBusy] = useState(false);
  const [undoSnapshot, setUndoSnapshot] = useState<Project | null>(null);

  const [toastMessage, setToastMessage] = useState('');
  const [toastVisible, setToastVisible] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isOnline, setIsOnline] = useState<boolean>(() => navigator.onLine);
  const [installPromptEvent, setInstallPromptEvent] = useState<BeforeInstallPromptEvent | null>(null);

  const promptInputRef = useRef<HTMLInputElement>(null);
  const toastTimerRef = useRef<number | null>(null);
  const syncTimerRef = useRef<number | null>(null);

  const activeProject = projects.find((p) => p.id === activeProjectId) || projects[0] || null;

  // Apply Brand Kit CSS custom properties dynamically
  useEffect(() => {
    document.documentElement.style.setProperty('--brand-primary', brandKit.primaryColor);
    document.documentElement.style.setProperty('--brand-secondary', brandKit.secondaryColor);
  }, [brandKit]);

  // Bootstrap from SQLite Backend
  const loadFromBackend = async () => {
    const payload = await fetchBootstrap();
    if (!payload) {
      setBackendOnline(false);
      setDbSyncState('local');
      return;
    }
    setBackendOnline(true);
    setUser(payload.user);
    setCharacters(payload.characters);
    setMediaAssets(payload.mediaAssets);
    if (payload.brandKit) setBrandKit(payload.brandKit);

    setEngineSettings((prev) => ({
      ...prev,
      provider: payload.engineStatus.provider,
      geminiModel: payload.engineStatus.geminiModel,
      openaiModel: payload.engineStatus.openaiModel,
      ttsVoice: payload.engineStatus.ttsVoice,
      hasServerGeminiKey: payload.engineStatus.hasGeminiKey,
      geminiKeyMasked: payload.engineStatus.geminiKeyMasked,
      hasServerOpenaiKey: payload.engineStatus.hasOpenaiKey,
      openaiKeyMasked: payload.engineStatus.openaiKeyMasked,
    }));

    if (payload.projects.length > 0) {
      const upgraded = payload.projects.map((p) => {
        const hasMissingHotspotsOnDemo =
          p.id === 'demo-atlas-anatomia' &&
          !p.sections[0]?.blocks.some((b) => b.type === 'image' && (b.hotspots?.length || 0) > 0);
        if ((p.isDemo && !p.coverImageUrl) || hasMissingHotspotsOnDemo) {
          const freshDemo = INITIAL_PROJECTS.find((d) => d.id === p.id);
          if (freshDemo) return freshDemo;
        }
        return p;
      });
      setProjects(upgraded);
      setActiveProjectId(upgraded[0].id);
    } else {
      // First run for this SQLite user: seed existing local projects into SQLite
      await syncProjectsToDb(projects);
    }
    bootstrappedRef.current = true;
    setDbSyncState('synced');
  };

  useEffect(() => {
    void loadFromBackend();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Local backup + debounced SQLite auto-sync whenever projects change
  useEffect(() => {
    try {
      localStorage.setItem(PROJECTS_STORAGE_KEY, JSON.stringify(projects));
    } catch {
      // ignore
    }

    if (!bootstrappedRef.current || !backendOnline) return;

    setDbSyncState('saving');
    if (syncTimerRef.current) window.clearTimeout(syncTimerRef.current);
    syncTimerRef.current = window.setTimeout(async () => {
      const ok = await syncProjectsToDb(projects);
      setDbSyncState(ok ? 'synced' : 'local');
    }, 550);
  }, [projects, backendOnline]);

  useEffect(() => {
    const goOnline = () => setIsOnline(true);
    const goOffline = () => setIsOnline(false);
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPromptEvent(e as BeforeInstallPromptEvent);
    };

    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
    };
  }, []);

  const notify = (msg: string) => {
    setToastMessage(msg);
    setToastVisible(true);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToastVisible(false);
    }, 3400);
  };

  const focusHomePrompt = () => {
    setActiveNav('home');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setTimeout(() => promptInputRef.current?.focus(), 120);
  };

  const openProjectInEditor = (proj: Project, tab?: EditorTab) => {
    setActiveProjectId(proj.id);
    setActiveSectionIndex(0);
    setUndoSnapshot(null);
    if (tab) {
      setEditorTab(tab);
    } else {
      setEditorTab(
        proj.format === 'slides' ? 'slides' : proj.format === 'course' ? 'modules' : 'document'
      );
    }
    setActiveNav('editor');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const executeGeneration = async (blueprint: GenerationBlueprint) => {
    setIsGenerating(true);
    try {
      const enrichedBlueprint: GenerationBlueprint = {
        ...blueprint,
        tone: blueprint.tone || brandKit.defaultTone,
      };
      const { project, usedProvider, fallbackNotice } = await generateProjectWithHybridEngine(
        enrichedBlueprint,
        engineSettings
      );

      // Auto-illustrate BOTH the Project Cover AND every single Chapter/Module in parallel!
      const autoStyle: ImageStylePreset =
        project.department.includes('Ciências') || project.department.includes('Mapas')
          ? 'scientific'
          : project.department.includes('Histórias')
          ? 'watercolor'
          : 'editorial';

      const [coverResult, ...sectionVisuals] = await Promise.all([
        generateImageViaApi({
          prompt: `${project.title}`,
          department: project.department,
          style: autoStyle,
          aspect: '16:9',
          sourceMode: 'auto',
          saveToLibrary: true,
          brandKit,
        }),
        ...project.sections.map((sec) => {
          const cleanSecTopic = sec.title
            .replace(/^[^·]+·\s*/, '')
            .replace(/^Fundamentos e Visão Geral:\s*/i, '');
          return generateImageViaApi({
            prompt: `${cleanSecTopic} (${project.title})`,
            sectionTitle: cleanSecTopic,
            department: project.department,
            style: autoStyle,
            aspect: '16:9',
            sourceMode: 'auto',
            withHotspots: true,
            saveToLibrary: false,
            brandKit,
          });
        }),
      ]);

      const illustratedSections = project.sections.map((sec, idx) => {
        const vis = sectionVisuals[idx];
        if (!vis) return sec;
        const cleanSecTopic = sec.title.replace(/^[^·]+·\s*/, '');
        const imgBlock: ContentBlock = {
          id: uid('blk'),
          type: 'image',
          title: `Mapa Interativo · ${cleanSecTopic}`,
          content: `${vis.asset.title} — Clique nos pinos para explorar ou jogue o Quiz Visual`,
          imageUrl: vis.asset.dataUrl,
          imageBackupUrl: vis.backupUrl || vis.asset.backupUrl,
          imagePrompt: `${cleanSecTopic} (${project.title})`,
          imageStyle: autoStyle,
          imageSourceMode: 'auto',
          imageIsDiagram: vis.isDiagram ?? vis.asset.isDiagram,
          imageSourceLabel: vis.sourceLabel || vis.asset.sourceLabel,
          hotspots: vis.hotspots || [],
        };
        // Insert right after initial heading + opening paragraph
        const insertAt = Math.min(2, sec.blocks.length);
        const nextBlocks = [...sec.blocks];
        nextBlocks.splice(insertAt, 0, imgBlock);
        return {
          ...sec,
          blocks: nextBlocks,
        };
      });

      const finalProject: Project = {
        ...project,
        coverImageUrl: coverResult.asset.dataUrl,
        sections: illustratedSections,
      };

      setMediaAssets((prev) => [coverResult.asset, ...prev]);
      setProjects((prev) => [finalProject, ...prev]);
      setUser((u) => ({ ...u, credits: Math.max(0, u.credits - 15) }));
      setWizardOpen(false);
      openProjectInEditor(
        finalProject,
        finalProject.format === 'slides' ? 'slides' : 'document'
      );
      if (fallbackNotice) {
        notify(fallbackNotice);
      } else {
        const engineName =
          usedProvider === 'gemini'
            ? 'Google Gemini'
            : usedProvider === 'openai'
            ? 'OpenAI'
            : 'Motor Híbrido Local';
        notify(`Projeto "${finalProject.title}" e capa IA gerados via ${engineName}!`);
      }
    } finally {
      setIsGenerating(false);
    }
  };

  const handleGenerateClick = () => {
    const clean = prompt.trim();
    if (!clean) {
      notify('Escreva uma ideia ou escolha um departamento para começar.');
      promptInputRef.current?.focus();
      return;
    }

    if (mode === 'interactive') {
      setWizardOpen(true);
      return;
    }

    const blueprint = inferBlueprintFromPrompt(clean, selectedDepartment || undefined);
    void executeGeneration(blueprint);
  };

  const handleUpdateProject = (updated: Project) => {
    setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
  };

  const handleDuplicateProject = (proj: Project) => {
    const copy: Project = {
      ...JSON.parse(JSON.stringify(proj)),
      id: uid('proj'),
      title: `${proj.title} (Cópia)`,
      isDemo: false,
      updatedAt: 'Duplicado agora',
    };
    setProjects((prev) => [copy, ...prev]);
    notify(`Projeto "${copy.title}" duplicado no SQLite.`);
  };

  const handleDeleteProject = (projectId: string) => {
    if (projects.length <= 1) {
      notify('Mantenha pelo menos um projeto no workspace.');
      return;
    }
    setProjects((prev) => prev.filter((p) => p.id !== projectId));
    if (activeProjectId === projectId) {
      const remaining = projects.find((p) => p.id !== projectId);
      setActiveProjectId(remaining ? remaining.id : null);
    }
    notify('Projeto removido da biblioteca.');
  };

  const handleImportProject = (imported: Project) => {
    const normalized: Project = {
      ...imported,
      id: uid('proj'),
      updatedAt: 'Importado via JSON',
      isDemo: false,
    };
    setProjects((prev) => [normalized, ...prev]);
    openProjectInEditor(normalized);
    notify(`Projeto "${normalized.title}" importado com sucesso!`);
  };

  // AI Image Studio Handlers
  const handleGenerateStudioImage = async (params: {
    prompt: string;
    department?: string;
    style: ImageStylePreset;
    aspect: '16:9' | '1:1' | '3:4';
    sourceMode?: ImageSourceMode;
    saveToLibrary?: boolean;
  }): Promise<MediaAsset> => {
    const { asset } = await generateImageViaApi({ ...params, brandKit });
    if (params.saveToLibrary !== false) {
      setMediaAssets((prev) => [asset, ...prev.filter((m) => m.id !== asset.id)]);
    }
    return asset;
  };

  const handleSaveCandidateToLibrary = async (
    cand: VisualCandidate,
    candPrompt: string,
    candStyle: ImageStylePreset
  ) => {
    const saved = await uploadMediaToDb({
      title: cand.title,
      prompt: candPrompt,
      style: candStyle,
      kind: 'image',
      mimeType: 'image/png',
      dataUrl: cand.url,
    });
    const finalAsset: MediaAsset = saved || {
      id: uid('med'),
      title: cand.title,
      prompt: candPrompt,
      style: candStyle,
      kind: 'image',
      mimeType: 'image/png',
      dataUrl: cand.url,
      isDiagram: cand.isDiagram,
      sourceLabel: cand.badge,
      createdAt: new Date().toISOString(),
    };
    setMediaAssets((prev) => [finalAsset, ...prev]);
    notify(`"${cand.title}" salvo na Biblioteca!`);
  };

  const handleUploadMediaFile = async (file: File) => {
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = String(reader.result);
      const kind = file.type.startsWith('audio') ? 'audio' : 'image';
      const saved = await uploadMediaToDb({
        title: file.name,
        prompt: 'Upload local',
        style: 'upload',
        kind,
        mimeType: file.type || 'image/png',
        dataUrl,
      });
      if (saved) {
        setMediaAssets((prev) => [saved, ...prev]);
        notify(`Arquivo "${file.name}" salvo na Biblioteca SQLite!`);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleCopilotQuickAction = (action: CopilotActionId, promptFallback: string) => {
    if (activeNav === 'editor' && activeProject) {
      setUndoSnapshot(JSON.parse(JSON.stringify(activeProject)));
      const { updatedProject, summaryMessage } = applyCopilotActionToProject(
        activeProject,
        activeSectionIndex,
        action
      );
      handleUpdateProject(updatedProject);
      if (action === 'course') setEditorTab('modules');
      setCopilotMessages((prev) => [
        ...prev,
        {
          id: uid('msg'),
          role: 'assistant',
          text: summaryMessage,
          timestamp: 'Agora',
        },
      ]);
      notify(`✦ Copiloto: ${summaryMessage}`);
      return;
    }

    setPrompt((prev) => (prev ? `${prev.trim()}. ${promptFallback}` : `${promptFallback}: `));
    setActiveNav('home');
    promptInputRef.current?.focus();
    notify('Sugestão do Copiloto adicionada à caixa de criação.');
  };

  const handleUndoCopilot = () => {
    if (!undoSnapshot) return;
    handleUpdateProject(undoSnapshot);
    setUndoSnapshot(null);
    notify('Última transformação do Copiloto desfeita.');
  };

  const handleSendCopilotChat = async (text: string) => {
    const userMsg: CopilotMessage = {
      id: uid('msg'),
      role: 'user',
      text,
      timestamp: 'Agora',
    };
    setCopilotMessages((prev) => [...prev, userMsg]);
    setCopilotBusy(true);

    try {
      const { reply, newBlock } = await askCopilotChat(
        text,
        activeNav === 'editor' ? activeProject : null,
        activeSectionIndex,
        engineSettings
      );

      if (newBlock && activeNav === 'editor' && activeProject) {
        setUndoSnapshot(JSON.parse(JSON.stringify(activeProject)));
        const secIdx = Math.max(
          0,
          Math.min(activeProject.sections.length - 1, activeSectionIndex)
        );
        const updatedSections = activeProject.sections.map((s, idx) =>
          idx === secIdx ? { ...s, blocks: [...s.blocks, newBlock] } : s
        );
        handleUpdateProject({
          ...activeProject,
          sections: updatedSections,
          updatedAt: 'Bloco inserido pelo Copiloto',
        });
      }

      setCopilotMessages((prev) => [
        ...prev,
        {
          id: uid('msg'),
          role: 'assistant',
          text: reply,
          timestamp: 'Agora',
        },
      ]);
    } finally {
      setCopilotBusy(false);
    }
  };

  const navLabels: Record<NavSection, string> = {
    home: 'Workspace',
    projects: 'Projetos',
    editor: activeProject ? `Editor / ${activeProject.title}` : 'Editor',
    templates: 'Modelos Prontos',
    media: 'Imagens IA & Biblioteca de Mídia',
    characters: 'Estúdio de Personagens',
    voices: 'Vozes, Audiobook & Trilhas',
    brand: 'Kit de Marca Editorial',
  };

  return (
    <div className="shell">
      {!isOnline && (
        <div className="offline-banner no-print" role="status">
          ⚡ Modo Offline ativo — O Motor Local Inteligente, Síntese de Voz e Edição continuam funcionando normalmente.
        </div>
      )}

      {mobileMenuOpen && (
        <div
          className="mobile-backdrop no-print"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      <Sidebar
        activeNav={activeNav}
        hasActiveProject={Boolean(activeProject)}
        projectCount={projects.length}
        characterCount={characters.length}
        mediaCount={mediaAssets.length}
        user={user}
        brandKit={brandKit}
        backendOnline={backendOnline}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onNavigate={(nav) => setActiveNav(nav)}
        onCreateNew={focusHomePrompt}
        onOpenAccountModal={() => setAccountModalOpen(true)}
      />

      <main className="main">
        <header className="top no-print">
          <div className="top-left-row">
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Abrir menu"
            >
              ☰
            </button>
            <div className="crumb">
              UNIVERSAL CREATOR AI &nbsp; / &nbsp; <b>{navLabels[activeNav]}</b>
            </div>
          </div>

          <div className="top-right">
            {installPromptEvent && (
              <button
                type="button"
                className="top-pill pill-install"
                onClick={async () => {
                  await installPromptEvent.prompt();
                  setInstallPromptEvent(null);
                }}
              >
                ⬇ Instalar App
              </button>
            )}

            <button
              type="button"
              className="top-pill pill-btn"
              onClick={() => setAccountModalOpen(true)}
              title="Status do Banco SQLite e Conta"
            >
              {backendOnline
                ? dbSyncState === 'saving'
                  ? '↻ Salvando no SQLite...'
                  : '☁ Salvo no SQLite'
                : '⚡ Cache Local'}
            </button>

            <button
              type="button"
              className="top-pill pill-btn"
              onClick={() => setEngineModalOpen(true)}
              title="Configurar Cofre de IA no Servidor"
            >
              ⚙{' '}
              {engineSettings.provider === 'local'
                ? 'Motor Híbrido Local'
                : engineSettings.provider === 'gemini'
                ? 'Gemini Proxy'
                : 'OpenAI Proxy'}
            </button>

            <span className="top-pill">✦ {user.credits} créditos</span>

            <button
              type="button"
              className="top-avatar avatar-btn"
              onClick={() => setAccountModalOpen(true)}
              title={user.name}
            >
              {user.name.slice(0, 1).toUpperCase()}
            </button>
          </div>
        </header>

        {activeNav === 'home' && (
          <DashboardView
            prompt={prompt}
            mode={mode}
            selectedDepartment={selectedDepartment}
            isGenerating={isGenerating}
            projects={projects}
            promptInputRef={promptInputRef}
            onPromptChange={setPrompt}
            onModeChange={(m) => {
              setMode(m);
              notify(
                m === 'auto'
                  ? 'Modo automático: geração completa + capa IA em 1 clique.'
                  : 'Modo interativo: personalize formato, público e capítulos antes de gerar.'
              );
            }}
            onGenerateClick={handleGenerateClick}
            onSelectDepartment={(deptName, samplePrompt) => {
              setSelectedDepartment(deptName);
              setPrompt(samplePrompt);
              promptInputRef.current?.focus();
              notify(`Departamento "${deptName}" selecionado. Clique em Gerar!`);
            }}
            onFillSuggestion={(text, deptName) => {
              setPrompt(text);
              setSelectedDepartment(deptName);
              promptInputRef.current?.focus();
            }}
            onOpenProject={openProjectInEditor}
            onViewAllProjects={() => setActiveNav('projects')}
            onViewTemplates={() => setActiveNav('templates')}
          />
        )}

        {activeNav === 'editor' && activeProject && (
          <StructuredEditor
            project={activeProject}
            characters={characters}
            brandKit={brandKit}
            activeTab={editorTab}
            activeSectionIndex={activeSectionIndex}
            onTabChange={setEditorTab}
            onSectionIndexChange={setActiveSectionIndex}
            onUpdateProject={handleUpdateProject}
            onGenerateAiImage={handleGenerateStudioImage}
            onBackHome={() => setActiveNav('home')}
            onNotify={notify}
          />
        )}

        {activeNav === 'projects' && (
          <ProjectsLibraryView
            projects={projects}
            onOpenProject={(p) => openProjectInEditor(p)}
            onDuplicateProject={handleDuplicateProject}
            onDeleteProject={handleDeleteProject}
            onImportProject={handleImportProject}
            onCreateNew={focusHomePrompt}
          />
        )}

        {activeNav === 'templates' && (
          <TemplatesView
            isGenerating={isGenerating}
            onUseTemplateAutomatic={(tplPrompt, dept, fmt: ProjectFormat) => {
              const bp = inferBlueprintFromPrompt(tplPrompt, dept);
              bp.format = fmt;
              void executeGeneration(bp);
            }}
            onUseTemplateInteractive={(tplPrompt, dept) => {
              setPrompt(tplPrompt);
              setSelectedDepartment(dept);
              setWizardOpen(true);
            }}
          />
        )}

        {activeNav === 'media' && (
          <ImageStudioView
            mediaAssets={mediaAssets}
            activeProject={activeProject}
            brandKit={brandKit}
            onGenerateImage={async (params) => {
              await handleGenerateStudioImage({
                ...params,
                department: activeProject?.department,
              });
              notify('Imagem obtida com precisão e salva na Biblioteca!');
            }}
            onSaveCandidateToLibrary={handleSaveCandidateToLibrary}
            onUploadAsset={handleUploadMediaFile}
            onDeleteAsset={async (id) => {
              await deleteMediaFromDb(id);
              setMediaAssets((prev) => prev.filter((m) => m.id !== id));
              notify('Mídia removida da biblioteca.');
            }}
            onSetAsProjectCover={(asset) => {
              if (!activeProject) return;
              handleUpdateProject({ ...activeProject, coverImageUrl: asset.dataUrl });
              openProjectInEditor(activeProject);
              notify(`Imagem aplicada como capa de "${activeProject.title}"!`);
            }}
            onInsertIntoActiveSection={(asset) => {
              if (!activeProject) return;
              const secIdx = Math.max(
                0,
                Math.min(activeProject.sections.length - 1, activeSectionIndex)
              );
              const imgBlock: ContentBlock = {
                id: uid('blk'),
                type: 'image',
                title: asset.title,
                content: asset.prompt,
                imageUrl: asset.dataUrl,
                imagePrompt: asset.prompt,
                imageStyle: (asset.style as ImageStylePreset) || 'editorial',
              };
              const updatedSections = activeProject.sections.map((s, i) =>
                i === secIdx ? { ...s, blocks: [...s.blocks, imgBlock] } : s
              );
              handleUpdateProject({ ...activeProject, sections: updatedSections });
              openProjectInEditor(activeProject, 'document');
              notify(`Imagem inserida no capítulo de "${activeProject.title}"!`);
            }}
          />
        )}

        {activeNav === 'characters' && (
          <CharactersView
            characters={characters}
            activeProject={activeProject}
            onCreateOrUpdateCharacter={async (charData) => {
              const saved = await saveCharacterToDb(charData);
              if (saved) {
                setCharacters((prev) => [
                  saved,
                  ...prev.filter((c) => c.id !== saved.id),
                ]);
                notify(`Personagem "${saved.name}" criado com retrato IA no SQLite!`);
              }
            }}
            onDeleteCharacter={async (id) => {
              await deleteCharacterFromDb(id);
              setCharacters((prev) => prev.filter((c) => c.id !== id));
              notify('Personagem removido.');
            }}
            onSpeakSample={(quote, pitch, rate) => {
              speakSingleText(quote, { pitch, rate });
            }}
            onInsertCharacterDialogue={(ch) => {
              if (!activeProject) return;
              const secIdx = Math.max(
                0,
                Math.min(activeProject.sections.length - 1, activeSectionIndex)
              );
              const dlgBlock: ContentBlock = {
                id: uid('blk'),
                type: 'dialogue',
                characterId: ch.id,
                characterName: ch.name,
                characterRole: ch.role,
                characterAvatar: ch.avatarUrl,
                characterPitch: ch.pitch,
                characterRate: ch.rate,
                content: ch.sampleQuote,
              };
              const updatedSections = activeProject.sections.map((s, i) =>
                i === secIdx ? { ...s, blocks: [...s.blocks, dlgBlock] } : s
              );
              handleUpdateProject({ ...activeProject, sections: updatedSections });
              openProjectInEditor(activeProject, 'document');
              notify(`Fala de "${ch.name}" inserida no projeto!`);
            }}
            onGenerateStoryWithCharacter={(ch) => {
              const bp = inferBlueprintFromPrompt(
                `Crie um material guiado por ${ch.name} (${ch.role}) sobre ${ch.department}`,
                ch.department
              );
              void executeGeneration(bp);
            }}
          />
        )}

        {activeNav === 'voices' && (
          <VoiceStudioView
            projects={projects}
            activeProject={activeProject}
            mediaAssets={mediaAssets}
            hasCloudOpenAiTts={Boolean(engineSettings.hasServerOpenaiKey)}
            onGenerateCloudMp3={async ({ text, voice, title }) => {
              const res = await generateCloudTtsViaApi({ text, voice, title });
              if (res.asset) {
                setMediaAssets((prev) => [res.asset!, ...prev]);
                notify('Arquivo MP3 neural gerado e salvo na Biblioteca de Mídia!');
              } else {
                speakSingleText(text);
                notify(
                  ' Reproduzindo com Síntese Nativa Instantânea (adicione uma chave OpenAI em Configurar para exportar arquivo MP3 neural).'
                );
              }
            }}
          />
        )}

        {activeNav === 'brand' && (
          <BrandKitView
            brandKit={brandKit}
            onSaveBrandKit={async (updated) => {
              setBrandKit(updated);
              await saveBrandKitToDb(updated);
              notify(`Kit de Marca "${updated.brandName}" salvo no banco SQLite e aplicado!`);
            }}
          />
        )}
      </main>

      <RightPanel
        activeNav={activeNav}
        activeProject={activeProject}
        engineSettings={engineSettings}
        backendOnline={backendOnline}
        copilotMessages={copilotMessages}
        copilotBusy={copilotBusy}
        canUndoCopilot={Boolean(undoSnapshot)}
        onCopilotQuickAction={handleCopilotQuickAction}
        onSendCopilotChat={handleSendCopilotChat}
        onUndoCopilot={handleUndoCopilot}
        onOpenEngineConfig={() => setEngineModalOpen(true)}
      />

      <InteractiveWizardModal
        isOpen={wizardOpen}
        initialPrompt={prompt}
        initialDepartment={selectedDepartment || undefined}
        isGenerating={isGenerating}
        onClose={() => setWizardOpen(false)}
        onConfirmGenerate={(bp) => void executeGeneration(bp)}
      />

      <EngineConfigModal
        isOpen={engineModalOpen}
        settings={engineSettings}
        backendOnline={backendOnline}
        onClose={() => setEngineModalOpen(false)}
        onSave={async (newSettings) => {
          const status = await updateServerEngineConfig({
            provider: newSettings.provider,
            geminiKey: newSettings.geminiKey,
            geminiModel: newSettings.geminiModel,
            openaiKey: newSettings.openaiKey,
            openaiModel: newSettings.openaiModel,
            ttsVoice: newSettings.ttsVoice,
          });
          if (status) {
            const merged: AIEngineSettings = {
              ...newSettings,
              geminiKey: '',
              openaiKey: '',
              hasServerGeminiKey: status.hasGeminiKey,
              geminiKeyMasked: status.geminiKeyMasked,
              hasServerOpenaiKey: status.hasOpenaiKey,
              openaiKeyMasked: status.openaiKeyMasked,
            };
            setEngineSettings(merged);
            saveEngineSettings(merged);
            notify('Configuração salva no Cofre SQLite do Servidor!');
          } else {
            setEngineSettings(newSettings);
            notify('Configuração aplicada localmente.');
          }
        }}
      />

      <AuthWorkspaceModal
        isOpen={accountModalOpen}
        user={user}
        backendOnline={backendOnline}
        onClose={() => setAccountModalOpen(false)}
        onLogin={async (email, password) => {
          const res = await authLogin({ email, password });
          if (res.error) return res.error;
          await loadFromBackend();
          notify(`Bem-vindo de volta, ${res.user?.name}!`);
          return null;
        }}
        onRegister={async (name, email, password) => {
          const res = await authRegister({ name, email, password });
          if (res.error) return res.error;
          await loadFromBackend();
          notify(`Novo Workspace "${res.user?.name}" criado no SQLite!`);
          return null;
        }}
        onLogout={async () => {
          await authLogout();
          await loadFromBackend();
          notify('Sessão encerrada. Retornando ao Workspace Padrão.');
        }}
      />

      <div className={`toast no-print ${toastVisible ? 'show' : ''}`} role="status" aria-live="polite">
        {toastMessage}
      </div>
    </div>
  );
};
