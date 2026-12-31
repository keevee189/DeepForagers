import { DIVER_ORDER, DIVER_SPECS } from '../divers.js';
import { EPISODE_CATALOG } from '../episodeData.js';
import type { KameLifeStage } from '../icons.js';
import { passportStore, type ExperienceId } from '../passportStore.js';
import { getAnimalLearningQuiz, getEpisodeQuiz } from '../quizData.js';
import type { OverlaysController } from './controllers.js';
import { PassportModalController } from './passportModal.js';
import { QuizModalController } from './quizModal.js';

export interface PassportWiringHost {
  overlays: OverlaysController;
  getKameStage: () => KameLifeStage;
  isGeminiEnabled: () => boolean;
  isStarted: () => boolean;
  isPaused: () => boolean;
  setPaused: (flag: boolean) => void;
  getActiveExperienceId: () => ExperienceId;
  getExperienceKey: () => string;
  setCompleteOpen: (open: boolean) => void;
  returnToLandingHome: () => void;
  launchExperience: (id: ExperienceId) => void;
  resumeKameChallenge?: (id: ExperienceId) => void;
  kameChallengesEnabled?: () => boolean;
  saveQuizPair: (params: {
    experienceKey: string;
    subjectName: string;
    question: string;
    answer: string;
  }) => Promise<void>;
}

export interface PassportWiringHandle {
  passportModal: PassportModalController;
  quizModal: QuizModalController;
  isExplorerMenuOpen: () => boolean;
  setExplorerMenuOpen: (open: boolean, restoreFocus?: boolean) => void;
  setLandingMenuOpen: (open: boolean, restoreFocus?: boolean) => void;
  openPassport: (triggerEl?: HTMLElement | null) => void;
  openEpisodeQuiz: (id: ExperienceId, triggerEl?: HTMLElement | null) => void;
  syncCompletionActions: (id: ExperienceId) => void;
  handleGlobalKey: (e: KeyboardEvent, inAtlas: boolean) => boolean;
}

function reqEl<T extends HTMLElement = HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Missing required element #${id}`);
  return el as T;
}

export function initPassportAndQuizWiring(host: PassportWiringHost): PassportWiringHandle {
  const isTestMode = new URLSearchParams(window.location.search).get('test') === 'true';

  const btnExplorerMenu = reqEl<HTMLButtonElement>('btn-explorer-menu');
  const explorerMenuPopover = reqEl<HTMLElement>('explorer-menu-popover');
  const btnTopPassport = reqEl<HTMLButtonElement>('btn-top-passport');
  const btnTopSettings = reqEl<HTMLButtonElement>('btn-settings');
  const btnLandingExplorer = reqEl<HTMLButtonElement>('btn-landing-explorer');
  const landingExplorerPopover = reqEl<HTMLElement>('landing-explorer-popover');
  const btnAtlasPassport = reqEl<HTMLButtonElement>('btn-passport');
  const btnAtlasQuickTour = reqEl<HTMLButtonElement>('btn-atlas-quick-tour');
  const btnAtlasShortcuts = reqEl<HTMLButtonElement>('btn-atlas-shortcuts');
  const btnCompleteQuiz = reqEl<HTMLButtonElement>('btn-complete-quiz');
  const btnCompletePassport = reqEl<HTMLButtonElement>('btn-complete-passport');
  const btnFactQuiz = reqEl<HTMLButtonElement>('btn-fact-quiz');

  let explorerMenuOpen = false;
  let landingMenuOpen = false;
  let pausedByModal = false;

  const setExplorerMenuOpen = (open: boolean, restoreFocus = false): void => {
    explorerMenuOpen = open;
    explorerMenuPopover.classList.toggle('hidden', !open);
    btnExplorerMenu.setAttribute('aria-expanded', String(open));
    if (!open && restoreFocus) {
      btnExplorerMenu.focus();
    }
  };

  const setLandingMenuOpen = (open: boolean, restoreFocus = false): void => {
    landingMenuOpen = open;
    landingExplorerPopover.classList.toggle('hidden', !open);
    btnLandingExplorer.setAttribute('aria-expanded', String(open));
    if (!open && restoreFocus) {
      btnLandingExplorer.focus();
    }
  };

  const btnSeedTestStamps = document.getElementById('btn-seed-test-stamps') as HTMLButtonElement | null;
  if (btnSeedTestStamps) {
    btnSeedTestStamps.hidden = !isTestMode;
    btnSeedTestStamps.classList.toggle('hidden', !isTestMode);
    btnSeedTestStamps.style.display = isTestMode ? '' : 'none';
    if (isTestMode) {
      btnSeedTestStamps.addEventListener('click', () => {
        passportStore.seedTestModeIfEmpty();
        setLandingMenuOpen(false);
      });
    }
  }

  const btnClearLocalStorage = document.getElementById('btn-clear-local-storage') as HTMLButtonElement | null;
  const clearStorageConfirm = document.getElementById('landing-clear-storage-confirm');
  const btnCancelClearStorage = document.getElementById('btn-cancel-clear-local-storage') as HTMLButtonElement | null;
  const btnConfirmClearStorage = document.getElementById('btn-confirm-clear-local-storage') as HTMLButtonElement | null;
  const clearStorageStatus = document.getElementById('clear-storage-status');

  if (btnClearLocalStorage) {
    btnClearLocalStorage.hidden = !isTestMode;
    btnClearLocalStorage.classList.toggle('hidden', !isTestMode);
    btnClearLocalStorage.style.display = isTestMode ? '' : 'none';
  }
  if (!isTestMode && clearStorageConfirm) {
    clearStorageConfirm.classList.add('hidden');
  }

  if (isTestMode && btnClearLocalStorage && clearStorageConfirm) {
    btnClearLocalStorage.addEventListener('click', () => {
      clearStorageConfirm.classList.remove('hidden');
      btnCancelClearStorage?.focus();
    });
    btnCancelClearStorage?.addEventListener('click', () => {
      clearStorageConfirm.classList.add('hidden');
      btnClearLocalStorage.focus();
    });
    btnConfirmClearStorage?.addEventListener('click', () => {
      try {
        localStorage.clear();
      } catch {
        // Ignore storage errors.
      }
      passportStore.reset();
      clearStorageConfirm.classList.add('hidden');
      if (clearStorageStatus) {
        clearStorageStatus.textContent = 'Cleared!';
        window.setTimeout(() => {
          clearStorageStatus.textContent = 'Clear Local Storage';
        }, 2500);
      }
    });
  }

  let quizModal: QuizModalController;
  const passportModal = new PassportModalController(reqEl('passport-modal'), {
    getKameStage: host.getKameStage,
    onStartEpisodeQuiz: (id) => openEpisodeQuiz(id),
    onNavigateToExperience: (id) => host.launchExperience(id),
    onResumeKameChallenge: (id) => {
      host.launchExperience(id);
      host.resumeKameChallenge?.(id);
    },
    kameChallengesEnabled: host.kameChallengesEnabled,
    onExploreAtlas: () => {
      if (host.isStarted()) {
        host.returnToLandingHome();
      }
    },
    onClose: () => {
      if (pausedByModal && !quizModal.isOpen()) {
        pausedByModal = false;
        host.setPaused(false);
      }
    },
  });

  quizModal = new QuizModalController(reqEl('quiz-modal'), {
    getKameStage: host.getKameStage,
    isGeminiEnabled: host.isGeminiEnabled,
    onAskKameFromQuiz: (payload) => {
      void host
        .saveQuizPair({
          experienceKey: host.getExperienceKey(),
          subjectName: payload.subjectName,
          question: payload.formattedQuestion,
          answer: payload.formattedAnswer,
        })
        .then(() => {
          host.overlays.openGeminiDrawer(undefined, {
            entityKind: 'diver',
            entityId: payload.experienceId,
            emoji: payload.emoji,
            name: payload.subjectName,
            depthLabel: 'Quiz Q&A',
            desc: payload.question.kameContext,
            interaction: payload.question.explanation,
            portraitTarget: {
              kind: 'diver',
              diver: (DIVER_ORDER as readonly string[]).includes(payload.experienceId)
                ? (payload.experienceId as keyof typeof DIVER_SPECS)
                : 'penguin',
            },
          });
        });
    },
    onOpenPassport: () => openPassport(btnExplorerMenu),
    onClose: () => {
      if (pausedByModal && !passportModal.isOpen()) {
        pausedByModal = false;
        host.setPaused(false);
      }
    },
  });

  const openPassport = (triggerEl?: HTMLElement | null): void => {
    if (host.isStarted() && !host.isPaused()) {
      host.setPaused(true);
      pausedByModal = true;
    }
    passportModal.open(triggerEl);
  };

  const openEpisodeQuiz = (id: ExperienceId, triggerEl?: HTMLElement | null): void => {
    const questions = getEpisodeQuiz(id);
    if (!questions) return;
    if (host.isStarted() && !host.isPaused()) {
      host.setPaused(true);
      pausedByModal = true;
    }
    const isDiver = (DIVER_ORDER as readonly string[]).includes(id);
    const title = isDiver
      ? DIVER_SPECS[id as keyof typeof DIVER_SPECS].chatLabel
      : EPISODE_CATALOG[id as keyof typeof EPISODE_CATALOG].shortTitle;
    const emoji = isDiver
      ? DIVER_SPECS[id as keyof typeof DIVER_SPECS].bioCard.emoji
      : EPISODE_CATALOG[id as keyof typeof EPISODE_CATALOG].emoji;
    quizModal.open({
      mode: 'episode',
      experienceId: id,
      title,
      emoji,
      questions,
      triggerEl,
    });
  };

  btnExplorerMenu.addEventListener('click', (e) => {
    e.stopPropagation();
    setExplorerMenuOpen(!explorerMenuOpen);
  });

  btnLandingExplorer.addEventListener('click', (e) => {
    e.stopPropagation();
    setLandingMenuOpen(!landingMenuOpen);
  });

  document.addEventListener('click', (e: MouseEvent) => {
    if (
      explorerMenuOpen &&
      !explorerMenuPopover.contains(e.target as Node) &&
      !btnExplorerMenu.contains(e.target as Node)
    ) {
      setExplorerMenuOpen(false);
    }
    if (
      landingMenuOpen &&
      !landingExplorerPopover.contains(e.target as Node) &&
      !btnLandingExplorer.contains(e.target as Node)
    ) {
      setLandingMenuOpen(false);
    }
  });

  btnTopPassport.addEventListener('click', () => {
    setExplorerMenuOpen(false);
    openPassport(btnExplorerMenu);
  });

  btnTopSettings.addEventListener('click', () => {
    setExplorerMenuOpen(false);
  });

  btnAtlasPassport.addEventListener('click', () => {
    setLandingMenuOpen(false);
    openPassport(btnLandingExplorer);
  });

  btnAtlasQuickTour.addEventListener('click', () => {
    setLandingMenuOpen(false);
  });

  btnAtlasShortcuts.addEventListener('click', () => {
    setLandingMenuOpen(false);
  });

  btnCompletePassport.addEventListener('click', () => {
    host.setCompleteOpen(false);
    openPassport(btnExplorerMenu);
  });

  btnCompleteQuiz.addEventListener('click', () => {
    const id = host.getActiveExperienceId();
    host.setCompleteOpen(false);
    openEpisodeQuiz(id, btnExplorerMenu);
  });

  btnFactQuiz.addEventListener('click', () => {
    const fact = host.overlays.getActiveFactData();
    if (!fact) return;
    const questions = getAnimalLearningQuiz(fact.entityId);
    if (!questions) return;
    host.overlays.closeFactPopup(false);
    if (host.isStarted() && !host.isPaused()) {
      host.setPaused(true);
      pausedByModal = true;
    }
    quizModal.open({
      mode: 'animal',
      experienceId: host.getActiveExperienceId(),
      title: fact.name,
      emoji: fact.emoji,
      questions,
      triggerEl: btnFactQuiz,
    });
  });

  return {
    passportModal,
    quizModal,
    isExplorerMenuOpen: () => explorerMenuOpen,
    setExplorerMenuOpen,
    setLandingMenuOpen,
    openPassport,
    openEpisodeQuiz,
    syncCompletionActions: (id: ExperienceId) => {
      passportStore.recordEpisodeVisit(id);
      btnCompleteQuiz.classList.toggle('hidden', !getEpisodeQuiz(id));
    },
    handleGlobalKey: (e: KeyboardEvent, inAtlas: boolean) => {
      if (quizModal.isOpen()) return true;
      if (e.key === 'Escape' && explorerMenuOpen) {
        e.preventDefault();
        setExplorerMenuOpen(false, true);
        return true;
      }
      if (e.key === 'Escape' && landingMenuOpen) {
        e.preventDefault();
        setLandingMenuOpen(false, true);
        return true;
      }
      if (!inAtlas && e.key.toLowerCase() === 'p' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        if (passportModal.isOpen()) passportModal.close();
        else openPassport(btnExplorerMenu);
        return true;
      }
      return false;
    },
  };
}
