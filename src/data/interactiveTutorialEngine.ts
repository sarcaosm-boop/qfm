// ============================================================================
// INTERACTIVE BEGINNER TUTORIAL ENGINE (WITH / WITHOUT TUTORIAL CHOICE)
// Game: Quantum Pitch: Football Tactic Sim | Developer: RIP: Rest in Passive
// File: src/data/interactiveTutorialEngine.ts
// ============================================================================

export type TutorialPreferenceChoice = 'WITH_TUTORIAL' | 'WITHOUT_TUTORIAL';

export type TutorialTargetRoute =
  | 'CLUB_SELECT'
  | 'DRAFT_ROOM'
  | 'HOME_AGENDA'
  | 'SQUAD_LINEUP'
  | 'SQUAD_TACTICS'
  | 'SQUAD_RESERVES'
  | 'OFFICE_FINANCE';

export interface InteractiveTutorialStep {
  id: string;
  stepBadge: string;
  title: string;
  instruction: string;
  actionHint: string;
  targetRoute: TutorialTargetRoute;
  highlightElementId: string;
}

export interface InteractiveTutorialSessionState {
  isEnabled: boolean;
  isActive: boolean;
  currentStepIndex: number;
  steps: InteractiveTutorialStep[];
  completedStepIds: string[];
}

const CLUB_SELECT_STEP: InteractiveTutorialStep = {
  id: 'tut_club_select',
  stepBadge: 'Panduan Klub',
  title: 'Pilih Klub Tujuan Karier Anda',
  instruction:
    'Tinjau profil presiden, filosofi bermain, serta atmosfer stadion dari 20 klub. Pilih klub yang paling sesuai dengan gaya manajer Anda.',
  actionHint:
    'Ketuk salah satu kartu klub di bawah ini, lalu tekan tombol mulai karier di bagian bawah layar.',
  targetRoute: 'CLUB_SELECT',
  highlightElementId: 'club-selection-header',
};

const DRAFT_INTRO_STEP: InteractiveTutorialStep = {
  id: 'tut_draft_room',
  stepBadge: 'Panduan Draft',
  title: 'Rekrut Pelatih & 25 Pemain Utama',
  instruction:
    'Gunakan filter posisi spesifik di atas (Semua, Pelatih, GK, CB, hingga ST) untuk menyeimbangkan skuad. Pastikan Anda merekrut 1 Pelatih Kepala dan minimal 2 Kiper (GK).',
  actionHint:
    'Ketuk bar filter posisi berwarna hijau di atas, lalu pilih kandidat saat giliran klub Anda tiba.',
  targetRoute: 'DRAFT_ROOM',
  highlightElementId: 'draft-position-filter-bar',
};

const DASHBOARD_TUTORIAL_STEPS: InteractiveTutorialStep[] = [
  {
    id: 'tut_home_calendar',
    stepBadge: 'Langkah 1',
    title: 'Pantau Agenda Pekan & Jadwal',
    instruction:
      'Kartu utama di Beranda menampilkan laga berikutnya, status Pra-Musim, atau tombol Lanjut ke Pekan Berikutnya saat jeda antarpekan.',
    actionHint:
      'Ketuk tombol utama pada kartu pertandingan untuk menuju persiapan laga atau memajukan pekan.',
    targetRoute: 'HOME_AGENDA',
    highlightElementId: 'home-primary-action-card',
  },
  {
    id: 'tut_squad_lineup',
    stepBadge: 'Langkah 2',
    title: 'Tukar Pemain Inti dalam 1 Ketukan',
    instruction:
      'Ketuk salah satu dari 11 pemain inti di lapangan 2D atau daftar untuk memilih pengganti yang posisinya paling cocok, lengkap dengan OVR dan kebugaran.',
    actionHint:
      'Ketuk pemain inti pada lapangan taktik atau tekan Terbaik untuk menyusun XI otomatis.',
    targetRoute: 'SQUAD_LINEUP',
    highlightElementId: 'squad-starting-eleven-list',
  },
  {
    id: 'tut_squad_tactics',
    stepBadge: 'Langkah 3',
    title: 'Atur Formasi & Gaya Main',
    instruction:
      'Pilih Formasi, Gaya Main tim utama, serta Arahan Cadangan agar gaya bermain klub selaras dengan profil skuad dan pelatih Anda.',
    actionHint:
      'Gunakan tiga sub-tab ini untuk beralih antara Formasi, Gaya Main, dan Arahan Cadangan.',
    targetRoute: 'SQUAD_TACTICS',
    highlightElementId: 'squad-tactics-selector',
  },
  {
    id: 'tut_squad_reserves',
    stepBadge: 'Langkah 4',
    title: 'Kelola Tim Cadangan (25)',
    instruction:
      'Skuad Utama dan Tim Cadangan masing-masing berkapasitas hingga 25 pemain. Pemain muda berkembang sesuai menit bermain mereka di liga cadangan.',
    actionHint:
      'Ketuk sub-tab Tim Cadangan (25) di bilah ini untuk memantau bakat muda dan mempromosikannya.',
    targetRoute: 'SQUAD_RESERVES',
    highlightElementId: 'squad-reserve-switch-tabs',
  },
  {
    id: 'tut_office_finance',
    stepBadge: 'Langkah 5',
    title: 'Jaga Batas Gaji Liga (€85M)',
    instruction:
      'Pantau Meteran Batas Gaji Liga di Kantor Klub agar klub terhindar dari pajak kemewahan berlebih dan tetap leluasa merekrut pemain baru.',
    actionHint:
      'Perhatikan posisi garis batas gaji dan status keuangan klub Anda pada meteran di bawah.',
    targetRoute: 'OFFICE_FINANCE',
    highlightElementId: 'office-salary-cap-meter',
  },
];

export function createInteractiveTutorialSession(
  choice: TutorialPreferenceChoice,
  startMode: 'INAUGURAL_DRAFT' | 'ORIGINAL_ROSTERS' = 'ORIGINAL_ROSTERS',
  includeClubSelectStep: boolean = false
): InteractiveTutorialSessionState {
  if (choice === 'WITHOUT_TUTORIAL') {
    return {
      isEnabled: false,
      isActive: false,
      currentStepIndex: 0,
      steps: [],
      completedStepIds: [],
    };
  }

  const baseSteps =
    startMode === 'INAUGURAL_DRAFT'
      ? [DRAFT_INTRO_STEP, ...DASHBOARD_TUTORIAL_STEPS]
      : [...DASHBOARD_TUTORIAL_STEPS];
  const steps = includeClubSelectStep
    ? [CLUB_SELECT_STEP, ...baseSteps]
    : baseSteps;

  return {
    isEnabled: true,
    isActive: true,
    currentStepIndex: 0,
    steps,
    completedStepIds: [],
  };
}

export function advanceTutorialStep(
  session: InteractiveTutorialSessionState
): InteractiveTutorialSessionState {
  if (!session.isActive || session.steps.length === 0) {
    return session;
  }

  const currentStep = session.steps[session.currentStepIndex];
  const completedStepIds =
    currentStep && !session.completedStepIds.includes(currentStep.id)
      ? [...session.completedStepIds, currentStep.id]
      : session.completedStepIds;

  const nextIndex = session.currentStepIndex + 1;
  if (nextIndex >= session.steps.length) {
    return {
      ...session,
      isActive: false,
      completedStepIds,
    };
  }

  return {
    ...session,
    currentStepIndex: nextIndex,
    completedStepIds,
  };
}

export function previousTutorialStep(
  session: InteractiveTutorialSessionState
): InteractiveTutorialSessionState {
  if (!session.isActive || session.currentStepIndex <= 0) {
    return session;
  }
  return {
    ...session,
    currentStepIndex: session.currentStepIndex - 1,
  };
}

export function dismissInteractiveTutorial(
  session: InteractiveTutorialSessionState
): InteractiveTutorialSessionState {
  return {
    ...session,
    isActive: false,
  };
}

export function restartInteractiveTutorial(
  includeDraftStep: boolean = false
): InteractiveTutorialSessionState {
  return createInteractiveTutorialSession(
    'WITH_TUTORIAL',
    includeDraftStep ? 'INAUGURAL_DRAFT' : 'ORIGINAL_ROSTERS'
  );
}
