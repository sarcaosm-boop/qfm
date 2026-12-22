// ============================================================================
// TAHAP 2: 100 CONDITIONAL EVENTS ENGINE
// (50 Manager Choice Events + 50 Automatic Information Events with Logical Effects)
// Game: Quantum Pitch: Football Tactic Sim | Developer: RIP: Rest in Passive
// File: src/data/conditionalEvents100Engine.ts
// ============================================================================

import { ClubEntity, DynastyPlayerEntity } from '../types/dynasty';
import type { ExtendedClubFinancialSheet } from '../engine/cbaCapAndDraftEngine';

export type ConditionalEventKind = 'CHOICE' | 'INFO';

export type ConditionalEventCategory =
  | 'SQUAD_MORALE'
  | 'TACTICS_FITNESS'
  | 'RESERVE_YOUTH'
  | 'FINANCE_BOARD'
  | 'FANS_COMPETITION';

export interface EventTriggerCondition {
  minWeek?: number; // 1 - 52
  maxWeek?: number; // 1 - 52
  minMorale?: number;
  maxMorale?: number;
  minBoardTrust?: number;
  maxBoardTrust?: number;
  minSupporterMood?: number;
  maxSupporterMood?: number;
  minWinStreak?: number;
  minLossStreak?: number;
  requiresInjuredPlayer?: boolean;
  requiresLowStaminaPlayer?: boolean; // stamina < 76
  requiresYoungReservePlayer?: boolean; // usia <= 21 di Tim Cadangan
  requiresVeteranPlayer?: boolean; // usia >= 31 di Skuad Utama
  requiresTransferWindowOpen?: boolean;
  requiresOverSalaryCap?: boolean; // payroll > 85.0
  minCashBalance?: number;
  minLeagueRank?: number; // 1 = puncak klasemen, misal maxLeagueRank: 4 (4 besar)
  maxLeagueRank?: number;
}

export interface EventLogicalEffect {
  moraleDelta?: number; // -10 s/d +10
  boardTrustDelta?: number; // -10 s/d +10
  supporterMoodDelta?: number; // -10 s/d +10
  cashDeltaMillions?: number; // -3.0 s/d +5.0 (€ Juta)
  squadStaminaDelta?: number; // -8 s/d +10
  targetPlayerStaminaDelta?: number;
  targetPlayerOvrDelta?: number; // -1 s/d +1
  targetPlayerMarketValueDelta?: number; // € Juta
  injuryRecoveryWeeksDelta?: number; // -1 mempercepat sembuh 1 pekan
}

export interface ManagerEventChoiceOption {
  id: 'A' | 'B' | 'C';
  label: string; // Bahasa sepak bola alami tanpa angka dampak mentah
  outcomeSummary: string; // Narasi hasil keputusan yang tampil setelah dipilih
  effect: EventLogicalEffect;
}

export interface ConditionalClubEvent {
  id: string;
  kind: ConditionalEventKind;
  category: ConditionalEventCategory;
  title: string;
  description: string; // Mendukung {club}, {coach}, {player}, {youth}, {veteran}
  trigger: EventTriggerCondition;
  cooldownWeeks: number;
  options?: ManagerEventChoiceOption[]; // Wajib untuk kind === 'CHOICE'
  autoEffect?: EventLogicalEffect; // Wajib untuk kind === 'INFO'
  autoOutcomeSummary?: string;
}

export interface ResolvedTriggeredEvent {
  eventId: string;
  kind: ConditionalEventKind;
  category: ConditionalEventCategory;
  title: string;
  renderedDescription: string;
  targetPlayerId?: string;
  targetPlayerName?: string;
  options?: ManagerEventChoiceOption[];
  autoEffect?: EventLogicalEffect;
  autoOutcomeSummary?: string;
}

export const CONDITIONAL_EVENT_CATEGORY_LABEL: Record<
  ConditionalEventCategory,
  string
> = {
  SQUAD_MORALE: 'Ruang Ganti & Moral',
  TACTICS_FITNESS: 'Taktik & Kebugaran',
  RESERVE_YOUTH: 'Tim Cadangan & Muda',
  FINANCE_BOARD: 'Keuangan & Direksi',
  FANS_COMPETITION: 'Suporter & Kompetisi',
};

export const MASTER_100_CONDITIONAL_EVENTS: ConditionalClubEvent[] = [
  // ==========================================================================
  // BAGIAN 1: 50 EVENT PILIHAN MANAJER (EVT_001 - EVT_050)
  // ==========================================================================

  // --- A. Ruang Ganti, Kepemimpinan, & Konflik Pemain (EVT_001 - EVT_010) ---
  {
    id: 'EVT_001',
    kind: 'CHOICE',
    category: 'SQUAD_MORALE',
    title: 'Permintaan Menit Bermain Pemain Pelapis',
    description:
      '{player} mengetuk pintu kantor Anda dan meminta kejelasan mengenai minimnya menit bermain di Skuad Utama {club} dalam beberapa pekan terakhir.',
    trigger: { minWeek: 10, maxWeek: 44, minMorale: 30 },
    cooldownWeeks: 16,
    options: [
      {
        id: 'A',
        label: 'Janjikan kesempatan tampil secara bertahap di laga berikutnya',
        outcomeSummary:
          '{player} menghargai keterbukaan Anda dan berlatih lebih giat untuk membuktikan kualitasnya.',
        effect: { moraleDelta: 3, targetPlayerStaminaDelta: 4 },
      },
      {
        id: 'B',
        label: 'Sarankan ia menjaga ritme laga bersama Tim Cadangan terlebih dahulu',
        outcomeSummary:
          '{player} menerima keputusan tersebut secara profesional demi menjaga kebugaran bertanding.',
        effect: { moraleDelta: 1, boardTrustDelta: 1 },
      },
      {
        id: 'C',
        label: 'Tegaskan bahwa tempat inti hanya direbut lewat performa latihan',
        outcomeSummary:
          'Sikap tegas Anda menjaga wibawa ruang ganti, meski {player} tampak sedikit kecewa.',
        effect: { moraleDelta: -2, boardTrustDelta: 2 },
      },
    ],
  },
  {
    id: 'EVT_002',
    kind: 'CHOICE',
    category: 'SQUAD_MORALE',
    title: 'Ketegangan di Sesi Latihan Pagi',
    description:
      'Duel keras dalam gim internal memicu adu argumen antara {player} dan rekan setimnya di lapangan latihan {club}.',
    trigger: { maxMorale: 68, minWeek: 6 },
    cooldownWeeks: 14,
    options: [
      {
        id: 'A',
        label: 'Kumpulkan seluruh tim untuk makan siang bersama dan mencairkan suasana',
        outcomeSummary:
          'Suasana ruang ganti kembali hangat dan kedua pemain saling berjabat tangan sebelum pulang.',
        effect: { moraleDelta: 5, cashDeltaMillions: -0.15 },
      },
      {
        id: 'B',
        label: 'Minta kapten tim menengahi secara internal tanpa campur tangan direksi',
        outcomeSummary:
          'Para pemain senior berhasil meredam ketegangan secara dewasa.',
        effect: { moraleDelta: 3, boardTrustDelta: 1 },
      },
      {
        id: 'C',
        label: 'Hentikan latihan lebih awal dan beri evaluasi keras kepada keduanya',
        outcomeSummary:
          'Disiplin tim kembali terkendali, walau atmosfer latihan terasa kaku.',
        effect: { moraleDelta: -1, squadStaminaDelta: 3 },
      },
    ],
  },
  {
    id: 'EVT_003',
    kind: 'CHOICE',
    category: 'SQUAD_MORALE',
    title: 'Inisiatif Pemain Senior Menggelar Pertemuan Tim',
    description:
      'Melihat hasil kurang memuaskan belakangan ini, {veteran} meminta izin mengadakan pertemuan khusus pemain tanpa staf pelatih.',
    trigger: { minLossStreak: 2, requiresVeteranPlayer: true },
    cooldownWeeks: 18,
    options: [
      {
        id: 'A',
        label: 'Restui penuh inisiatif {veteran} untuk membangkitkan tanggung jawab pemain',
        outcomeSummary:
          'Pertemuan internal berjalan jujur dan memicu tekad baru di ruang ganti {club}.',
        effect: { moraleDelta: 5, supporterMoodDelta: 1 },
      },
      {
        id: 'B',
        label: 'Hadiri 5 menit pertama untuk memberi arahan lalu biarkan mereka berdiskusi',
        outcomeSummary:
          'Kombinasi arahan pelatih dan kepemimpinan pemain senior menenangkan situasi.',
        effect: { moraleDelta: 4, boardTrustDelta: 1 },
      },
    ],
  },
  {
    id: 'EVT_004',
    kind: 'CHOICE',
    category: 'SQUAD_MORALE',
    title: 'Perayaan Kemenangan Beruntun',
    description:
      'Rangkaian kemenangan beruntun membuat kepercayaan diri skuad {club} melambung tinggi menjelang pekan berikut.',
    trigger: { minWinStreak: 3 },
    cooldownWeeks: 16,
    options: [
      {
        id: 'A',
        label: 'Beri libur latihan tambahan satu hari sebagai penghargaan',
        outcomeSummary:
          'Skuad kembali dengan energi segar dan semangat kebersamaan yang semakin solid.',
        effect: { moraleDelta: 3, squadStaminaDelta: 5 },
      },
      {
        id: 'B',
        label: 'Pertahankan jadwal latihan normal agar fokus tidak mengendur',
        outcomeSummary:
          'Intensitas tim tetap terjaga dan direksi memuji profesionalisme Anda.',
        effect: { boardTrustDelta: 2, moraleDelta: 1 },
      },
    ],
  },
  {
    id: 'EVT_005',
    kind: 'CHOICE',
    category: 'SQUAD_MORALE',
    title: 'Keluhan Pemain Senior yang Dicadangkan',
    description:
      '{veteran} merasa pengalamannya masih sangat dibutuhkan di Starting XI {club} setelah dua laga beruntun duduk di bangku cadangan.',
    trigger: { requiresVeteranPlayer: true, minWeek: 12 },
    cooldownWeeks: 20,
    options: [
      {
        id: 'A',
        label: 'Jelaskan rencana rotasi dan peran krusialnya pada fase penentuan musim',
        outcomeSummary:
          '{veteran} memahami strategi jangka panjang tim dan siap masuk kapan pun dibutuhkan.',
        effect: { moraleDelta: 3, targetPlayerStaminaDelta: 5 },
      },
      {
        id: 'B',
        label: 'Tawarkan peran mentor tambahan bagi pemain muda di sesi taktik',
        outcomeSummary:
          '{veteran} bangga dipercaya membimbing generasi penerus klub.',
        effect: { moraleDelta: 2, boardTrustDelta: 2 },
      },
    ],
  },
  {
    id: 'EVT_006',
    kind: 'CHOICE',
    category: 'SQUAD_MORALE',
    title: 'Kekompakan Kelompok Pemain Senegara',
    description:
      'Beberapa pemain dari tim nasional yang sama di {club} mengajukan usulan kombinasi bola mati baru hasil latihan mereka.',
    trigger: { minWeek: 8, minMorale: 55 },
    cooldownWeeks: 22,
    options: [
      {
        id: 'A',
        label: 'Adopsi variasi bola mati tersebut ke dalam skema pertandingan pekan ini',
        outcomeSummary:
          'Chemistry antar-pemain semakin menyatu dan variasi serangan terasa lebih hidup.',
        effect: { moraleDelta: 3, supporterMoodDelta: 1 },
      },
      {
        id: 'B',
        label: 'Uji coba lebih dulu dalam sesi simulasi internal bersama seluruh skuad',
        outcomeSummary:
          'Seluruh pemain merasa dilibatkan dalam penyusunan taktik.',
        effect: { moraleDelta: 2, boardTrustDelta: 1 },
      },
    ],
  },
  {
    id: 'EVT_007',
    kind: 'CHOICE',
    category: 'SQUAD_MORALE',
    title: 'Kritik Tajam Pengamat Televisi',
    description:
      'Seorang mantan pemain terkenal mengkritik mentalitas skuad {club} di acara televisi olahraga semalam.',
    trigger: { minLossStreak: 2, maxMorale: 65 },
    cooldownWeeks: 18,
    options: [
      {
        id: 'A',
        label: 'Pasang artikel kritik tersebut di dinding ruang ganti sebagai bahan bakar motivasi',
        outcomeSummary:
          'Para pemain bertekad membungkam keraguan lewat penampilan spartan di lapangan.',
        effect: { moraleDelta: 4, supporterMoodDelta: 2 },
      },
      {
        id: 'B',
        label: 'Minta pemain mengabaikan komentar luar dan fokus pada rencana taktik',
        outcomeSummary:
          'Ketenangan ruang ganti tetap terjaga tanpa terpengaruh opini media.',
        effect: { moraleDelta: 2, boardTrustDelta: 1 },
      },
    ],
  },
  {
    id: 'EVT_008',
    kind: 'CHOICE',
    category: 'SQUAD_MORALE',
    title: 'Usulan Denda Keterlambatan Internal',
    description:
      'Dewan pemain senior mengusulkan aturan denda kas tim bagi siapa pun yang terlambat hadir di rapat taktik.',
    trigger: { minWeek: 5 },
    cooldownWeeks: 35,
    options: [
      {
        id: 'A',
        label: 'Setujui aturan disiplin mandiri tersebut untuk memperkuat komitmen tim',
        outcomeSummary:
          'Ketepatan waktu dan fokus latihan skuad meningkat drastis.',
        effect: { boardTrustDelta: 2, moraleDelta: 2 },
      },
      {
        id: 'B',
        label: 'Ganti sanksi denda dengan tugas merapikan perlengkapan latihan',
        outcomeSummary:
          'Aturan berjalan santai namun tetap efektif menjaga kedisiplinan.',
        effect: { moraleDelta: 3 },
      },
    ],
  },
  {
    id: 'EVT_009',
    kind: 'CHOICE',
    category: 'SQUAD_MORALE',
    title: 'Pemain Kunci Menolak Tawaran Klub Lain',
    description:
      '{player} menegaskan kesetiaannya kepada {club} meski agennya menerima ketertarikan dari klub luar.',
    trigger: { minMorale: 72, minWeek: 15 },
    cooldownWeeks: 28,
    options: [
      {
        id: 'A',
        label: 'Beri pujian terbuka di hadapan seluruh skuad atas komitmennya',
        outcomeSummary:
          'Loyalitas {player} menular positif ke seluruh ruang ganti dan tribun.',
        effect: { moraleDelta: 4, supporterMoodDelta: 4 },
      },
      {
        id: 'B',
        label: 'Ucapkan terima kasih secara pribadi dan jaga fokus pada target liga',
        outcomeSummary:
          '{player} merasa dihargai tanpa menimbulkan tekanan berlebih.',
        effect: { moraleDelta: 2, boardTrustDelta: 2 },
      },
    ],
  },
  {
    id: 'EVT_010',
    kind: 'CHOICE',
    category: 'SQUAD_MORALE',
    title: 'Beban Ekspektasi Puncak Klasemen',
    description:
      'Berada di papan atas membuat beberapa pemain muda {club} mulai merasakan tekanan sorotan media setiap pekan.',
    trigger: { maxLeagueRank: 3, minWeek: 16 },
    cooldownWeeks: 20,
    options: [
      {
        id: 'A',
        label: 'Alihkan tekanan media kepada Anda sebagai manajer di konferensi pers',
        outcomeSummary:
          'Beban mental pemain berkurang dan mereka kembali bermain lepas.',
        effect: { moraleDelta: 4, boardTrustDelta: 1 },
      },
      {
        id: 'B',
        label: 'Ingatkan skuad untuk menikmati posisi ini sebagai buah kerja keras mereka',
        outcomeSummary:
          'Kepercayaan diri tim tetap menyala menghadapi sisa musim.',
        effect: { moraleDelta: 3, supporterMoodDelta: 2 },
      },
    ],
  },

  // --- B. Taktik, Latihan, & Manajemen Kebugaran (EVT_011 - EVT_020) ---
  {
    id: 'EVT_011',
    kind: 'CHOICE',
    category: 'TACTICS_FITNESS',
    title: 'Peringatan Kelelahan Otot dari Tim Medis',
    description:
      'Kepala fisioterapis melaporkan tanda-tanda kelelahan otot pada {player} akibat intensitas laga beruntun.',
    trigger: { requiresLowStaminaPlayer: true, minWeek: 7 },
    cooldownWeeks: 10,
    options: [
      {
        id: 'A',
        label: 'Beri program pemulihan khusus dan kurangi porsi latihan fisiknya pekan ini',
        outcomeSummary:
          'Kebugaran {player} pulih signifikan sehingga siap tampil tanpa risiko cedera.',
        effect: { targetPlayerStaminaDelta: 14, moraleDelta: 1 },
      },
      {
        id: 'B',
        label: 'Turunkan sementara di Tim Cadangan selama 45 menit untuk menjaga kelenturan',
        outcomeSummary:
          'Ritme pertandingan {player} tetap terjaga tanpa beban intensitas liga utama.',
        effect: { targetPlayerStaminaDelta: 8, boardTrustDelta: 1 },
      },
      {
        id: 'C',
        label: 'Pertahankan porsi latihan normal agar tetap siap untuk laga akhir pekan',
        outcomeSummary:
          'Persiapan taktik tidak terganggu, meski kondisi fisik {player} tetap di batas waspada.',
        effect: { targetPlayerStaminaDelta: -3 },
      },
    ],
  },
  {
    id: 'EVT_012',
    kind: 'CHOICE',
    category: 'TACTICS_FITNESS',
    title: 'Sesi Khusus Penyelesaian Akhir',
    description:
      'Asisten pelatih mengusulkan latihan tambahan penyelesaian akhir satu sentuhan menjelang pertandingan akhir pekan.',
    trigger: { minWeek: 4 },
    cooldownWeeks: 14,
    options: [
      {
        id: 'A',
        label: 'Jalankan latihan tembakan intensif untuk seluruh penyerang dan gelandang',
        outcomeSummary:
          'Ketajaman lini depan meningkat, meski menguras sedikit tenaga latihan.',
        effect: { squadStaminaDelta: -2, moraleDelta: 2 },
      },
      {
        id: 'B',
        label: 'Fokuskan pada akurasi umpan silang dan pergerakan tanpa bola',
        outcomeSummary:
          'Aliran serangan sayap terasa lebih rapi tanpa membebani fisik pemain.',
        effect: { moraleDelta: 2, boardTrustDelta: 1 },
      },
    ],
  },
  {
    id: 'EVT_013',
    kind: 'CHOICE',
    category: 'TACTICS_FITNESS',
    title: 'Analisis Video Kelemahan Bola Mati Lawan',
    description:
      'Tim analis video menemukan celah di tiang jauh pada skema bertahan sepak pojok calon lawan berikutnya.',
    trigger: { minWeek: 5 },
    cooldownWeeks: 15,
    options: [
      {
        id: 'A',
        label: 'Latih skema sepak pojok tiang jauh secara tertutup selama dua sesi',
        outcomeSummary:
          'Para eksekutor bola mati dan bek tengah memahami titik target dengan presisi.',
        effect: { moraleDelta: 2, boardTrustDelta: 1 },
      },
      {
        id: 'B',
        label: 'Gunakan waktu latihan untuk memperkuat transisi bertahan tim',
        outcomeSummary:
          'Organisasi pertahanan tim menjadi lebih kokoh menghadapi serangan balik.',
        effect: { squadStaminaDelta: 1, moraleDelta: 1 },
      },
    ],
  },
  {
    id: 'EVT_014',
    kind: 'CHOICE',
    category: 'TACTICS_FITNESS',
    title: 'Terapi Pemulihan Cepat Pemain Cedera',
    description:
      'Dokter tim menawarkan metode fisioterapi intensif untuk mempercepat pemulihan {player} yang sedang cedera.',
    trigger: { requiresInjuredPlayer: true, minCashBalance: 2 },
    cooldownWeeks: 16,
    options: [
      {
        id: 'A',
        label: 'Setujui program pemulihan intensif dari anggaran medis klub (€0,25 Juta)',
        outcomeSummary:
          'Proses pemulihan {player} berjalan lebih cepat satu pekan dari perkiraan awal.',
        effect: { injuryRecoveryWeeksDelta: -1, cashDeltaMillions: -0.25, moraleDelta: 2 },
      },
      {
        id: 'B',
        label: 'Ikuti jadwal pemulihan alami agar jaringan otot pulih sempurna',
        outcomeSummary:
          'Tim medis memantau pemulihan {player} secara bertahap tanpa biaya tambahan.',
        effect: { boardTrustDelta: 1 },
      },
    ],
  },
  {
    id: 'EVT_015',
    kind: 'CHOICE',
    category: 'TACTICS_FITNESS',
    title: 'Hujan Deras & Lapangan Berat Menjelang Laga',
    description:
      'Prakiraan cuaca memperkirakan hujan lebat mengguyur stadion sepanjang akhir pekan sehingga bola sulit mengalir datar.',
    trigger: { minWeek: 8, maxWeek: 45 },
    cooldownWeeks: 18,
    options: [
      {
        id: 'A',
        label: 'Latih umpan langsung dan perebutan bola kedua di lapangan basah',
        outcomeSummary:
          'Skuad siap beradaptasi jika aliran bola pendek terhambat genangan air.',
        effect: { moraleDelta: 2, squadStaminaDelta: -1 },
      },
      {
        id: 'B',
        label: 'Pertahankan prinsip operan pendek cepat dengan kontrol satu sentuhan',
        outcomeSummary:
          'Pemain teknis tetap percaya diri menjaga identitas permainan klub.',
        effect: { moraleDelta: 2, supporterMoodDelta: 1 },
      },
    ],
  },
  {
    id: 'EVT_016',
    kind: 'CHOICE',
    category: 'TACTICS_FITNESS',
    title: 'Uji Coba Skema Pressing Tinggi',
    description:
      '{coach} berdiskusi dengan Anda mengenai penerapan tekanan agresif sejak garis pertahanan lawan.',
    trigger: { minWeek: 3 },
    cooldownWeeks: 20,
    options: [
      {
        id: 'A',
        label: 'Terapkan pemicu pressing terkoordinasi di sesi latihan taktik',
        outcomeSummary:
          'Koordinasi lini depan dan tengah saat menutup ruang operan semakin tajam.',
        effect: { moraleDelta: 2, squadStaminaDelta: -2 },
      },
      {
        id: 'B',
        label: 'Jaga blok pertahanan menengah agar stamina skuad awet hingga menit 90',
        outcomeSummary:
          'Keseimbangan fisik tim terjaga optimal untuk jadwal kompetisi panjang.',
        effect: { squadStaminaDelta: 3, boardTrustDelta: 1 },
      },
    ],
  },
  {
    id: 'EVT_017',
    kind: 'CHOICE',
    category: 'TACTICS_FITNESS',
    title: 'Peningkatan Nutrisi & Pemulihan Pasca-Laga',
    description:
      'Ahli gizi klub mengajukan pembaruan menu pemulihan glikogen bagi pemain setelah pertandingan tandang.',
    trigger: { minCashBalance: 3, minWeek: 6 },
    cooldownWeeks: 30,
    options: [
      {
        id: 'A',
        label: 'Danai paket nutrisi pemulihan modern (€0,30 Juta)',
        outcomeSummary:
          'Pemulihan kebugaran seluruh pemain pasca-laga terasa jauh lebih cepat.',
        effect: { squadStaminaDelta: 6, cashDeltaMillions: -0.30, moraleDelta: 2 },
      },
      {
        id: 'B',
        label: 'Pertahankan standar program kebugaran yang ada saat ini',
        outcomeSummary:
          'Anggaran operasional klub tetap hemat sesuai rencana awal.',
        effect: { boardTrustDelta: 1 },
      },
    ],
  },
  {
    id: 'EVT_018',
    kind: 'CHOICE',
    category: 'TACTICS_FITNESS',
    title: 'Latihan Transisi Bertahan Cepat',
    description:
      'Setelah beberapa kali terkena serangan balik cepat, staf pelatih menyiapkan simulasi transisi 5 detik kehilangan bola.',
    trigger: { minWeek: 9 },
    cooldownWeeks: 18,
    options: [
      {
        id: 'A',
        label: 'Fokuskan latihan pada kecepatan bek sayap dan gelandang bertahan menutup celah',
        outcomeSummary:
          'Struktur pertahanan saat kehilangan bola menjadi jauh lebih rapat.',
        effect: { moraleDelta: 2, boardTrustDelta: 1 },
      },
      {
        id: 'B',
        label: 'Instruksikan pelanggaran taktis cerdas di lini tengah jika kalah jumlah',
        outcomeSummary:
          'Serangan balik lawan lebih mudah diputus sejak awal.',
        effect: { moraleDelta: 1 },
      },
    ],
  },
  {
    id: 'EVT_019',
    kind: 'CHOICE',
    category: 'TACTICS_FITNESS',
    title: 'Sesi Khusus Refleks & Distribusi Kiper',
    description:
      'Pelatih kiper meminta waktu ekstra untuk melatih akurasi umpan panjang dan reaksi jarak dekat penjaga gawang.',
    trigger: { minWeek: 5 },
    cooldownWeeks: 20,
    options: [
      {
        id: 'A',
        label: 'Latih distribusi serangan balik cepat dari tangan dan kaki kiper',
        outcomeSummary:
          'Penjaga gawang kini lebih sigap memulai serangan balik kilat.',
        effect: { moraleDelta: 2 },
      },
      {
        id: 'B',
        label: 'Fokuskan pada antisipasi umpan silang dan duel udara kotak penalti',
        outcomeSummary:
          'Pertahanan menghadapi bola mati lawan terasa lebih tenang.',
        effect: { boardTrustDelta: 1, moraleDelta: 1 },
      },
    ],
  },
  {
    id: 'EVT_020',
    kind: 'CHOICE',
    category: 'TACTICS_FITNESS',
    title: 'Permintaan Posisi Baru dari Pemain',
    description:
      '{player} merasa kemampuan dribel dan umpannya juga sangat cocok dimainkan lebih ke tengah.',
    trigger: { minWeek: 11, minMorale: 60 },
    cooldownWeeks: 24,
    options: [
      {
        id: 'A',
        label: 'Beri kesempatan mencoba peran tersebut di sesi latihan dan rotasi laga',
        outcomeSummary:
          '{player} antusias mempelajari variasi posisi baru demi membantu tim.',
        effect: { moraleDelta: 3, targetPlayerStaminaDelta: 2 },
      },
      {
        id: 'B',
        label: 'Jelaskan bahwa keahliannya di posisi asli saat ini paling vital bagi tim',
        outcomeSummary:
          '{player} memahami peran pentingnya dalam struktur taktik utama.',
        effect: { moraleDelta: 1, boardTrustDelta: 1 },
      },
    ],
  },

  // --- C. Tim Cadangan, Pemain Muda, & Mentor Senior (EVT_021 - EVT_030) ---
  {
    id: 'EVT_021',
    kind: 'CHOICE',
    category: 'RESERVE_YOUTH',
    title: 'Penampilan Memukau Talenta Tim Cadangan',
    description:
      '{youth} tampil luar biasa di Liga Cadangan pekan ini dan staf pelatih menanyakan rencana pengembangan berikutnya.',
    trigger: { requiresYoungReservePlayer: true, minWeek: 6 },
    cooldownWeeks: 14,
    options: [
      {
        id: 'A',
        label: 'Undang {youth} ikut berlatih penuh bersama Skuad Utama sepanjang pekan',
        outcomeSummary:
          'Berlatih bersama pemain senior mempercepat kematangan teknik {youth}.',
        effect: { targetPlayerOvrDelta: 1, moraleDelta: 2, supporterMoodDelta: 2 },
      },
      {
        id: 'B',
        label: 'Biarkan ia terus memimpin Tim Cadangan agar jam terbangnya konsisten',
        outcomeSummary:
          '{youth} menjaga ritme pertandingan penuh setiap pekan di Liga Cadangan.',
        effect: { moraleDelta: 2, boardTrustDelta: 1 },
      },
    ],
  },
  {
    id: 'EVT_022',
    kind: 'CHOICE',
    category: 'RESERVE_YOUTH',
    title: 'Program Bimbingan Senior untuk Pemain Muda',
    description:
      '{veteran} bersedia mendampingi {youth} dalam membaca pergerakan tanpa bola dan ketenangan mengambil keputusan.',
    trigger: { requiresVeteranPlayer: true, requiresYoungReservePlayer: true, minWeek: 8 },
    cooldownWeeks: 22,
    options: [
      {
        id: 'A',
        label: 'Resmikan kelompok mentoring antara {veteran} dan {youth}',
        outcomeSummary:
          '{youth} menyerap pengalaman berharga dan berkembang lebih cepat.',
        effect: { targetPlayerOvrDelta: 1, moraleDelta: 3, boardTrustDelta: 1 },
      },
      {
        id: 'B',
        label: 'Terapkan program mentoring terbuka untuk seluruh pemain U-21',
        outcomeSummary:
          'Ikatan antargenerasi di ruang ganti {club} semakin erat.',
        effect: { moraleDelta: 4, supporterMoodDelta: 1 },
      },
    ],
  },
  {
    id: 'EVT_023',
    kind: 'CHOICE',
    category: 'RESERVE_YOUTH',
    title: 'Uji Tanding Internal Skuad Utama vs Tim Cadangan',
    description:
      'Jeda pertandingan pekan ini memberi kesempatan mengadakan laga latih tanding penuh antara Skuad Utama dan Tim Cadangan.',
    trigger: { requiresYoungReservePlayer: true, minWeek: 4 },
    cooldownWeeks: 18,
    options: [
      {
        id: 'A',
        label: 'Gelar laga latih tanding kompetitif untuk menguji kesiapan pemain cadangan',
        outcomeSummary:
          'Beberapa pemain Tim Cadangan menunjukkan daya saing tinggi di hadapan staf pelatih.',
        effect: { moraleDelta: 3, boardTrustDelta: 2, squadStaminaDelta: -2 },
      },
      {
        id: 'B',
        label: 'Ganti dengan sesi taktik ringan dan pemulihan kebugaran',
        outcomeSummary:
          'Seluruh pemain menjaga kebugaran maksimal tanpa risiko benturan.',
        effect: { squadStaminaDelta: 4 },
      },
    ],
  },
  {
    id: 'EVT_024',
    kind: 'CHOICE',
    category: 'RESERVE_YOUTH',
    title: 'Direksi Memantau Perkembangan Tim Cadangan',
    description:
      'Presiden Klub menanyakan perkembangan proyek pembinaan pemain muda di Liga Cadangan musim ini.',
    trigger: { requiresYoungReservePlayer: true, minWeek: 15 },
    cooldownWeeks: 25,
    options: [
      {
        id: 'A',
        label: 'Presentasikan jalur promosi pemain Tim Cadangan menuju Skuad Utama',
        outcomeSummary:
          'Direksi sangat terkesan dengan perencanaan jangka panjang klub.',
        effect: { boardTrustDelta: 4, supporterMoodDelta: 2 },
      },
      {
        id: 'B',
        label: 'Tekankan keseimbangan antara prestasi Skuad Utama dan pematangan bertahap',
        outcomeSummary:
          'Manajemen mendukung pendekatan realistis Anda.',
        effect: { boardTrustDelta: 2, moraleDelta: 1 },
      },
    ],
  },
  {
    id: 'EVT_025',
    kind: 'CHOICE',
    category: 'RESERVE_YOUTH',
    title: 'Pemain Muda Mengalami Penurunan Kepercayaan Diri',
    description:
      'Setelah gagal memanfaatkan peluang emas di laga sebelumnya, {youth} terlihat murung saat latihan.',
    trigger: { requiresYoungReservePlayer: true, minWeek: 7 },
    cooldownWeeks: 16,
    options: [
      {
        id: 'A',
        label: 'Beri dukungan moral pribadi dan tunjukkan cuplikan pergerakan bagusnya',
        outcomeSummary:
          'Kepercayaan diri {youth} kembali pulih dan ia tersenyum lagi di lapangan.',
        effect: { moraleDelta: 3, targetPlayerStaminaDelta: 4 },
      },
      {
        id: 'B',
        label: 'Beri waktu tampil tanpa beban di Liga Cadangan pekan ini',
        outcomeSummary:
          '{youth} kembali menemukan ketajamannya tanpa tekanan sorotan utama.',
        effect: { moraleDelta: 2 },
      },
    ],
  },
  {
    id: 'EVT_026',
    kind: 'CHOICE',
    category: 'RESERVE_YOUTH',
    title: 'Evaluasi Kebugaran Pemain Senior di Tim Cadangan',
    description:
      'Staf pelatih menanyakan arahan taktik khusus untuk Tim Cadangan menjelang laga Liga Cadangan pekan ini.',
    trigger: { requiresYoungReservePlayer: true, minWeek: 5 },
    cooldownWeeks: 16,
    options: [
      {
        id: 'A',
        label: 'Instruksikan gaya bermain menyerang agresif agar pemain muda berani berkreasi',
        outcomeSummary:
          'Pemain muda tampil percaya diri dan produktif di Liga Cadangan.',
        effect: { moraleDelta: 2, supporterMoodDelta: 1 },
      },
      {
        id: 'B',
        label: 'Selaraskan taktik Tim Cadangan 100% dengan formasi Skuad Utama',
        outcomeSummary:
          'Pemain cadangan lebih siap langsung menyatu saat dipanggil ke Skuad Utama.',
        effect: { boardTrustDelta: 2 },
      },
    ],
  },
  {
    id: 'EVT_027',
    kind: 'CHOICE',
    category: 'RESERVE_YOUTH',
    title: 'Pembaruan Peralatan Analisis Tim Cadangan',
    description:
      'Pelatih Tim Cadangan mengajukan anggaran kecil untuk perangkat pelacak GPS latihan pemain muda.',
    trigger: { minCashBalance: 3, requiresYoungReservePlayer: true },
    cooldownWeeks: 36,
    options: [
      {
        id: 'A',
        label: 'Setujui investasi teknologi pembinaan (€0,20 Juta)',
        outcomeSummary:
          'Pemantauan fisik dan teknik pemain muda menjadi jauh lebih presisi.',
        effect: { cashDeltaMillions: -0.20, boardTrustDelta: 2, moraleDelta: 2 },
      },
      {
        id: 'B',
        label: 'Gunakan sistem pemantauan manual staf pelatih yang sudah berjalan',
        outcomeSummary:
          'Anggaran klub tetap terjaga tanpa pengeluaran tambahan.',
        effect: { boardTrustDelta: 1 },
      },
    ],
  },
  {
    id: 'EVT_028',
    kind: 'CHOICE',
    category: 'RESERVE_YOUTH',
    title: 'Undangan Turnamen Persahabatan U-21',
    description:
      'Tim Cadangan {club} mendapat undangan laga persahabatan bergengsi di tengah jeda kompetisi.',
    trigger: { requiresYoungReservePlayer: true, minWeek: 12 },
    cooldownWeeks: 26,
    options: [
      {
        id: 'A',
        label: 'Ikutsertakan Tim Cadangan untuk menambah pengalaman bertanding',
        outcomeSummary:
          'Talenta muda mendapat pengalaman berharga dan pemasukan komersial kecil.',
        effect: { cashDeltaMillions: 0.25, moraleDelta: 2 },
      },
      {
        id: 'B',
        label: 'Fokuskan seluruh pemain pada persiapan Liga Cadangan domestik',
        outcomeSummary: 'Kebugaran pemain muda tetap terjaga penuh.',
        effect: { targetPlayerStaminaDelta: 5 },
      },
    ],
  },
  {
    id: 'EVT_029',
    kind: 'CHOICE',
    category: 'RESERVE_YOUTH',
    title: 'Penyesuaian Beban Fisik Pemain Remaja',
    description:
      'Tim medis menyarankan program penguatan otot bertahap bagi {youth} yang baru naik ke lingkungan profesional.',
    trigger: { requiresYoungReservePlayer: true, minWeek: 9 },
    cooldownWeeks: 24,
    options: [
      {
        id: 'A',
        label: 'Terapkan program penguatan fisik bertahap selama satu bulan',
        outcomeSummary:
          'Daya tahan duel fisik {youth} meningkat tanpa mengurangi kelincahannya.',
        effect: { targetPlayerOvrDelta: 1, targetPlayerStaminaDelta: 3 },
      },
      {
        id: 'B',
        label: 'Biarkan ia fokus pada latihan kelincahan dan kontrol bola',
        outcomeSummary: 'Sentuhan pertama {youth} semakin halus di lapangan.',
        effect: { moraleDelta: 2 },
      },
    ],
  },
  {
    id: 'EVT_030',
    kind: 'CHOICE',
    category: 'RESERVE_YOUTH',
    title: 'Pujian Suporter untuk Lulusan Binaan Klub',
    description:
      'Komunitas suporter meminta agar pemain muda binaan klub lebih sering diperkenalkan dalam acara jumpa fans.',
    trigger: { requiresYoungReservePlayer: true, minSupporterMood: 55 },
    cooldownWeeks: 24,
    options: [
      {
        id: 'A',
        label: 'Libatkan pemain Skuad Utama dan Tim Cadangan dalam sesi tanda tangan terbuka',
        outcomeSummary:
          'Antusiasme suporter melonjak dan pemain muda merasa bangga membela lambang klub.',
        effect: { supporterMoodDelta: 4, moraleDelta: 2 },
      },
      {
        id: 'B',
        label: 'Jadwalkan acara setelah rangkaian pertandingan penting selesai',
        outcomeSummary: 'Fokus latihan tim tetap menjadi prioritas utama.',
        effect: { boardTrustDelta: 1 },
      },
    ],
  },

  // --- D. Keuangan, Sponsor, Batas Gaji, & Direksi (EVT_031 - EVT_040) ---
  {
    id: 'EVT_031',
    kind: 'CHOICE',
    category: 'FINANCE_BOARD',
    title: 'Peringatan Direksi Soal Batas Gaji Liga',
    description:
      'Direktur keuangan mengingatkan bahwa total gaji Skuad Utama {club} mendekati atau melewati zona pajak kemewahan (€85,0 Juta).',
    trigger: { requiresOverSalaryCap: true },
    cooldownWeeks: 12,
    options: [
      {
        id: 'A',
        label: 'Komitmenkan penataan ulang gaji melalui rotasi pemain muda di bursa berikutnya',
        outcomeSummary:
          'Direksi mengapresiasi kesadaran finansial Anda dalam menjaga kesehatan klub.',
        effect: { boardTrustDelta: 3 },
      },
      {
        id: 'B',
        label: 'Jelaskan bahwa kualitas skuad saat ini diperlukan demi mengejar trofi liga',
        outcomeSummary:
          'Presiden Klub menerima argumen Anda, namun ekspektasi kemenangan kini lebih tinggi.',
        effect: { moraleDelta: 2, boardTrustDelta: -1 },
      },
    ],
  },
  {
    id: 'EVT_032',
    kind: 'CHOICE',
    category: 'FINANCE_BOARD',
    title: 'Tawaran Mitra Sponsor Regional Baru',
    description:
      'Sebuah perusahaan teknologi regional menawarkan kontrak sponsor papan iklan stadion untuk sisa musim ini.',
    trigger: { minLeagueRank: 1, maxLeagueRank: 10, minWeek: 6 },
    cooldownWeeks: 26,
    options: [
      {
        id: 'A',
        label: 'Terima kerja sama sponsor untuk memperkuat kas klub (+€1,20 Juta)',
        outcomeSummary:
          'Kas klub bertambah signifikan dan manajemen menyambut baik pemasukan tambahan ini.',
        effect: { cashDeltaMillions: 1.20, boardTrustDelta: 2 },
      },
      {
        id: 'B',
        label: 'Minta klausul tanpa kewajiban sesi pemotretan pemain di tengah pekan (+€0,75 Juta)',
        outcomeSummary:
          'Klub tetap mendapat pemasukan bersih tanpa mengganggu waktu istirahat skuad.',
        effect: { cashDeltaMillions: 0.75, squadStaminaDelta: 2, boardTrustDelta: 1 },
      },
    ],
  },
  {
    id: 'EVT_033',
    kind: 'CHOICE',
    category: 'FINANCE_BOARD',
    title: 'Rapat Evaluasi Tengah Musim Bersama Presiden Klub',
    description:
      'Presiden Klub mengundang Anda membahas pencapaian paruh pertama musim dan arah kebijakan {club}.',
    trigger: { minWeek: 22, maxWeek: 28 },
    cooldownWeeks: 40,
    options: [
      {
        id: 'A',
        label: 'Paparkan rencana peningkatan performa dan target finis papan atas',
        outcomeSummary:
          'Presiden Klub terkesan dengan keyakinan dan kesiapan data Anda.',
        effect: { boardTrustDelta: 4, moraleDelta: 2 },
      },
      {
        id: 'B',
        label: 'Ajukan penambahan dukungan anggaran operasional untuk menjaga kedalaman tim',
        outcomeSummary:
          'Manajemen menyetujui suntikan dana segar untuk menjaga daya saing.',
        effect: { cashDeltaMillions: 1.50, boardTrustDelta: 1 },
      },
    ],
  },
  {
    id: 'EVT_034',
    kind: 'CHOICE',
    category: 'FINANCE_BOARD',
    title: 'Insentif Bonus Lolos Zona Eropa / Papan Atas',
    description:
      'Jajaran direksi menanyakan struktur bonus tim jika {club} mampu bertahan di 4 besar klasemen.',
    trigger: { maxLeagueRank: 5, minWeek: 18, minCashBalance: 5 },
    cooldownWeeks: 28,
    options: [
      {
        id: 'A',
        label: 'Alokasikan bonus motivasi skuad dari kas klub (€0,60 Juta)',
        outcomeSummary:
          'Para pemain semakin termotivasi mengamankan posisi papan atas.',
        effect: { cashDeltaMillions: -0.60, moraleDelta: 5, supporterMoodDelta: 2 },
      },
      {
        id: 'B',
        label: 'Pertahankan struktur kontrak standar agar kas klub tetap aman',
        outcomeSummary:
          'Direksi memuji kehati-hatian Anda mengelola keuangan klub.',
        effect: { boardTrustDelta: 2 },
      },
    ],
  },
  {
    id: 'EVT_035',
    kind: 'CHOICE',
    category: 'FINANCE_BOARD',
    title: 'Permintaan Peningkatan Rumput & Drainase Stadion',
    description:
      'Kepala pengelola stadion menyarankan peremajaan rumput lapangan agar aliran bola lebih cepat dan mulus.',
    trigger: { minCashBalance: 4, minWeek: 10 },
    cooldownWeeks: 38,
    options: [
      {
        id: 'A',
        label: 'Setujui peremajaan kualitas rumput stadion (€0,50 Juta)',
        outcomeSummary:
          'Permukaan lapangan kini mulus seperti karpet dan memanjakan permainan teknis tim.',
        effect: { cashDeltaMillions: -0.50, moraleDelta: 2, supporterMoodDelta: 2 },
      },
      {
        id: 'B',
        label: 'Tunda perbaikan besar hingga jeda akhir musim',
        outcomeSummary:
          'Perawatan rutin tetap berjalan tanpa membebani kas saat ini.',
        effect: { boardTrustDelta: 1 },
      },
    ],
  },
  {
    id: 'EVT_036',
    kind: 'CHOICE',
    category: 'FINANCE_BOARD',
    title: 'Penawaran Hak Siar Dokumenter Singkat Klub',
    description:
      'Saluran olahraga menawarkan kerja sama liputan di balik layar persiapan pertandingan {club}.',
    trigger: { minSupporterMood: 60, minWeek: 14 },
    cooldownWeeks: 30,
    options: [
      {
        id: 'A',
        label: 'Izinkan liputan terbatas di area publik stadion (+€0,90 Juta)',
        outcomeSummary:
          'Klub meraih pemasukan tambahan dan popularitas global meningkat.',
        effect: { cashDeltaMillions: 0.90, supporterMoodDelta: 3 },
      },
      {
        id: 'B',
        label: 'Tolak kamera masuk agar privasi ruang ganti terjaga penuh',
        outcomeSummary:
          'Pemain merasa terlindungi dan fokus penuh pada pertandingan.',
        effect: { moraleDelta: 3 },
      },
    ],
  },
  {
    id: 'EVT_037',
    kind: 'CHOICE',
    category: 'FINANCE_BOARD',
    title: 'Evaluasi Kinerja Saat Posisi Klasemen Menurun',
    description:
      'Direksi meminta penjelasan atas tren hasil kurang memuaskan yang membuat posisi {club} melorot.',
    trigger: { minLeagueRank: 12, minWeek: 12, maxBoardTrust: 62 },
    cooldownWeeks: 16,
    options: [
      {
        id: 'A',
        label: 'Sampaikan rencana penyesuaian taktik konkret untuk 5 laga ke depan',
        outcomeSummary:
          'Sikap tenang dan terukur Anda meyakinkan direksi untuk memberi dukungan penuh.',
        effect: { boardTrustDelta: 4, moraleDelta: 1 },
      },
      {
        id: 'B',
        label: 'Minta kesabaran karena proses adaptasi pemain baru sedang berjalan',
        outcomeSummary:
          'Manajemen memahami situasi transisi skuad meski tetap menuntut perbaikan.',
        effect: { boardTrustDelta: 2, moraleDelta: 2 },
      },
    ],
  },
  {
    id: 'EVT_038',
    kind: 'CHOICE',
    category: 'FINANCE_BOARD',
    title: 'Program Amal & Klinik Sepak Bola Komunitas',
    description:
      'Yayasan sosial klub mengajak pemain utama hadir dalam kegiatan amal bersama anak-anak kota.',
    trigger: { minWeek: 9 },
    cooldownWeeks: 26,
    options: [
      {
        id: 'A',
        label: 'Dukung penuh acara sosial dengan kehadiran perwakilan skuad',
        outcomeSummary:
          'Citra klub di mata publik dan suporter semakin harum.',
        effect: { supporterMoodDelta: 4, boardTrustDelta: 2, moraleDelta: 1 },
      },
      {
        id: 'B',
        label: 'Kirimkan sumbangan perlengkapan resmi klub tanpa mengurangi jam istirahat pemain',
        outcomeSummary:
          'Kontribusi sosial tetap terlaksana dengan jadwal tim tetap terjaga.',
        effect: { supporterMoodDelta: 2, cashDeltaMillions: -0.10 },
      },
    ],
  },
  {
    id: 'EVT_039',
    kind: 'CHOICE',
    category: 'FINANCE_BOARD',
    title: 'Negosiasi Ulang Kemitraan Perlengkapan Latihan',
    description:
      'Pemasok perlengkapan olahraga menawarkan perpanjangan kemitraan dengan opsi dana tunai atau fasilitas ekstra.',
    trigger: { minWeek: 16 },
    cooldownWeeks: 36,
    options: [
      {
        id: 'A',
        label: 'Pilih pembayaran tunai langsung ke kas klub (+€1,00 Juta)',
        outcomeSummary:
          'Saldo kas operasional klub langsung bertambah €1,00 Juta.',
        effect: { cashDeltaMillions: 1.00, boardTrustDelta: 2 },
      },
      {
        id: 'B',
        label: 'Pilih paket perlengkapan pemulihan fisik dan analisis lapangan',
        outcomeSummary:
          'Kualitas pemulihan kebugaran skuad meningkat sepanjang musim.',
        effect: { squadStaminaDelta: 4, moraleDelta: 2 },
      },
    ],
  },
  {
    id: 'EVT_040',
    kind: 'CHOICE',
    category: 'FINANCE_BOARD',
    title: 'Surplus Keuangan Kuartal Klub',
    description:
      'Disiplin menjaga batas gaji menghasilkan surplus keuangan yang sehat bagi {club}.',
    trigger: { minCashBalance: 10, minWeek: 20 },
    cooldownWeeks: 32,
    options: [
      {
        id: 'A',
        label: 'Simpan surplus sebagai cadangan strategis bursa transfer berikutnya',
        outcomeSummary:
          'Posisi keuangan klub sangat kokoh menjelang jendela transfer.',
        effect: { boardTrustDelta: 3 },
      },
      {
        id: 'B',
        label: 'Gunakan sebagian kecil untuk meningkatkan kenyamanan fasilitas latihan',
        outcomeSummary:
          'Para pemain menikmati peningkatan fasilitas latihan harian.',
        effect: { cashDeltaMillions: -0.40, moraleDelta: 3, squadStaminaDelta: 2 },
      },
    ],
  },

  // --- E. Suporter, Laga Derbi, & Dinamika Bursa Transfer (EVT_041 - EVT_050) ---
  {
    id: 'EVT_041',
    kind: 'CHOICE',
    category: 'FANS_COMPETITION',
    title: 'Permintaan Koreografi Besar Tribun Ultras',
    description:
      'Perwakilan suporter {club} menyiapkan koreografi raksasa untuk laga kandang besar pekan ini.',
    trigger: { minSupporterMood: 62, minWeek: 7 },
    cooldownWeeks: 20,
    options: [
      {
        id: 'A',
        label: 'Bantu dukungan logistik tribun agar koreografi tampil spektakuler (€0,15 Juta)',
        outcomeSummary:
          'Atmosfer stadion bergemuruh luar biasa dan membakar semangat pemain.',
        effect: { cashDeltaMillions: -0.15, supporterMoodDelta: 5, moraleDelta: 3 },
      },
      {
        id: 'B',
        label: 'Sampaikan apresiasi lewat pesan resmi pelatih sebelum pertandingan',
        outcomeSummary:
          'Suporter merasa dihargai dan memenuhi tribun sejak pemanasan.',
        effect: { supporterMoodDelta: 3, moraleDelta: 1 },
      },
    ],
  },
  {
    id: 'EVT_042',
    kind: 'CHOICE',
    category: 'FANS_COMPETITION',
    title: 'Sesi Latihan Terbuka untuk Pemegang Tiket Musiman',
    description:
      'Departemen hubungan suporter mengusulkan pembukaan tribun latihan selama 45 menit akhir pekan ini.',
    trigger: { minWeek: 5 },
    cooldownWeeks: 22,
    options: [
      {
        id: 'A',
        label: 'Buka sesi latihan ringan agar suporter bisa memberi dukungan langsung',
        outcomeSummary:
          'Nyanyian suporter di pinggir lapangan mengangkat moral seluruh skuad.',
        effect: { supporterMoodDelta: 4, moraleDelta: 2 },
      },
      {
        id: 'B',
        label: 'Tutup sesi latihan demi menjaga kerahasiaan variasi taktik pekan ini',
        outcomeSummary:
          'Rencana taktik tim terjaga rapat dari pantauan lawan.',
        effect: { boardTrustDelta: 1 },
      },
    ],
  },
  {
    id: 'EVT_043',
    kind: 'CHOICE',
    category: 'FANS_COMPETITION',
    title: 'Rumor Ketertarikan Klub Rival pada Pemain Kunci',
    description:
      'Media memberitakan bahwa klub pesaing sedang memantau situasi {player} menjelang bursa transfer.',
    trigger: { minWeek: 18, maxWeek: 34 },
    cooldownWeeks: 24,
    options: [
      {
        id: 'A',
        label: 'Tegaskan bahwa {player} adalah bagian tak tergantikan dari proyek klub',
        outcomeSummary:
          'Suporter lega dan {player} merasa menjadi pilar utama tim.',
        effect: { supporterMoodDelta: 3, moraleDelta: 3 },
      },
      {
        id: 'B',
        label: 'Tetap tenang dan nyatakan bahwa semua keputusan diambil demi kebaikan klub',
        outcomeSummary:
          'Manajemen memiliki fleksibilitas penuh tanpa memicu kegaduhan.',
        effect: { boardTrustDelta: 2 },
      },
    ],
  },
  {
    id: 'EVT_044',
    kind: 'CHOICE',
    category: 'FANS_COMPETITION',
    title: 'Keresahan Suporter Akibat Hasil Tandang Minor',
    description:
      'Kelompok suporter tandang berharap tim tampil lebih berani setelah hasil kurang memuaskan di markas lawan.',
    trigger: { maxSupporterMood: 55, minWeek: 10 },
    cooldownWeeks: 18,
    options: [
      {
        id: 'A',
        label: 'Akui bahwa tim harus lebih berani menekan dan berjanji memperbaiki performa',
        outcomeSummary:
          'Kejujuran Anda meredam kekecewaan tribun dan memulihkan dukungan.',
        effect: { supporterMoodDelta: 4, moraleDelta: 1 },
      },
      {
        id: 'B',
        label: 'Jelaskan bahwa menjaga struktur pertahanan adalah fondasi meraih poin tandang',
        outcomeSummary:
          'Sebagian pengamat memahami pendekatan taktis Anda.',
        effect: { boardTrustDelta: 1, supporterMoodDelta: 1 },
      },
    ],
  },
  {
    id: 'EVT_045',
    kind: 'CHOICE',
    category: 'FANS_COMPETITION',
    title: 'Strategi Menjelang Pembukaan Bursa Transfer',
    description:
      'Bursa transfer segera dibuka. Tim pemandu bakat meminta arahan prioritas pergerakan klub.',
    trigger: { requiresTransferWindowOpen: true },
    cooldownWeeks: 20,
    options: [
      {
        id: 'A',
        label: 'Prioritaskan pemain bebas transfer dan talenta hemat gaji agar neraca sehat',
        outcomeSummary:
          'Pemandu bakat menyaring kandidat efisien tanpa membebani batas gaji.',
        effect: { boardTrustDelta: 3 },
      },
      {
        id: 'B',
        label: 'Siapkan skema pertukaran pemain untuk menyegarkan posisi yang kurang dalam',
        outcomeSummary:
          'Staf manajemen memetakan peluang barter dengan klub lain.',
        effect: { supporterMoodDelta: 2, boardTrustDelta: 1 },
      },
    ],
  },
  {
    id: 'EVT_046',
    kind: 'CHOICE',
    category: 'FANS_COMPETITION',
    title: 'Penghormatan untuk Legenda Klub di Stadion',
    description:
      'Klub berencana mengundang mantan kapten legendaris untuk menyapa penonton sebelum sepak mula.',
    trigger: { minWeek: 11 },
    cooldownWeeks: 34,
    options: [
      {
        id: 'A',
        label: 'Undang sang legenda ke ruang ganti sebelum laga untuk menyemangati skuad',
        outcomeSummary:
          'Pesan singkat sang legenda membangkitkan kebanggaan mengenakan seragam klub.',
        effect: { moraleDelta: 3, supporterMoodDelta: 3 },
      },
      {
        id: 'B',
        label: 'Adakan seremoni singkat di tepi lapangan agar persiapan taktik tidak terpotong',
        outcomeSummary:
          'Acara berlangsung khidmat dan pemain tetap fokus pada pemanasan.',
        effect: { supporterMoodDelta: 2, boardTrustDelta: 1 },
      },
    ],
  },
  {
    id: 'EVT_047',
    kind: 'CHOICE',
    category: 'FANS_COMPETITION',
    title: 'Persiapan Mental Menjelang Duel Papan Atas',
    description:
      'Atmosfer kota terasa memanas menjelang pertandingan krusial melawan pesaing langsung di papan klasemen.',
    trigger: { maxLeagueRank: 6, minWeek: 14 },
    cooldownWeeks: 20,
    options: [
      {
        id: 'A',
        label: 'Fokuskan briefing pada ketenangan menguasai bola di bawah tekanan lawan',
        outcomeSummary:
          'Para pemain tampil percaya diri dan tidak mudah panik.',
        effect: { moraleDelta: 3, boardTrustDelta: 1 },
      },
      {
        id: 'B',
        label: 'Kobarkan semangat bertarung memperebutkan setiap bola sejak detik pertama',
        outcomeSummary:
          'Intensitas dan daya juang skuad berada pada titik tertinggi.',
        effect: { moraleDelta: 4, supporterMoodDelta: 3 },
      },
    ],
  },
  {
    id: 'EVT_048',
    kind: 'CHOICE',
    category: 'FANS_COMPETITION',
    title: 'Kunjungan Media Olahraga Internasional',
    description:
      'Wartawan internasional meliput metode kepelatihan Anda dan perkembangan taktik {club}.',
    trigger: { minWinStreak: 2, minWeek: 10 },
    cooldownWeeks: 28,
    options: [
      {
        id: 'A',
        label: 'Soroti kerja kolektif seluruh pemain dan staf pelatih di balik laju positif tim',
        outcomeSummary:
          'Liputan positif mengangkat reputasi klub dan keharmonisan tim.',
        effect: { moraleDelta: 2, supporterMoodDelta: 2, boardTrustDelta: 2 },
      },
      {
        id: 'B',
        label: 'Bahas filosofi taktik dan pembinaan pemain muda klub secara mendalam',
        outcomeSummary:
          'Reputasi taktik Anda mendapat pujian luas dari pengamat sepak bola.',
        effect: { boardTrustDelta: 3, cashDeltaMillions: 0.25 },
      },
    ],
  },
  {
    id: 'EVT_049',
    kind: 'CHOICE',
    category: 'FANS_COMPETITION',
    title: 'Permintaan Kuota Tiket Tambahan Suporter Tandang',
    description:
      'Antusiasme suporter untuk laga tandang pekan ini membuat kuota tiket habis dalam hitungan menit.',
    trigger: { minSupporterMood: 68, minWeek: 8 },
    cooldownWeeks: 24,
    options: [
      {
        id: 'A',
        label: 'Bantu subsidi transportasi sebagian rombongan suporter tandang (€0,10 Juta)',
        outcomeSummary:
          'Dukungan nyanyian di stadion lawan terasa seperti bermain di kandang sendiri.',
        effect: { cashDeltaMillions: -0.10, supporterMoodDelta: 4, moraleDelta: 2 },
      },
      {
        id: 'B',
        label: 'Kirimkan video ucapan terima kasih dari kapten tim untuk para pendukung',
        outcomeSummary:
          'Suporter merasa sangat dihargai oleh seluruh elemen tim.',
        effect: { supporterMoodDelta: 3 },
      },
    ],
  },
  {
    id: 'EVT_050',
    kind: 'CHOICE',
    category: 'FANS_COMPETITION',
    title: 'Evaluasi Akhir Musim & Arah Skuad Berikutnya',
    description:
      'Menjelang penutupan musim kompetisi, staf pelatih merangkum kinerja Skuad Utama dan Tim Cadangan.',
    trigger: { minWeek: 46, maxWeek: 51 },
    cooldownWeeks: 45,
    options: [
      {
        id: 'A',
        label: 'Apresiasi seluruh anggota klub atas perjuangan sepanjang 52 pekan',
        outcomeSummary:
          'Musim ditutup dengan suasana positif dan semangat menyambut tantangan baru.',
        effect: { moraleDelta: 4, supporterMoodDelta: 3, boardTrustDelta: 2 },
      },
      {
        id: 'B',
        label: 'Tegaskan standar lebih tinggi agar musim depan tampil lebih konsisten',
        outcomeSummary:
          'Mentalitas pemenang tertanam kuat menjelang masa transisi musim.',
        effect: { boardTrustDelta: 3, moraleDelta: 1 },
      },
    ],
  },

  // ==========================================================================
  // BAGIAN 2: 50 EVENT INFORMASI OTOMATIS (EVT_051 - EVT_100)
  // ==========================================================================

  // --- F. Pencapaian Pemain, Rekor Tim, & Tonggak Statistik (EVT_051 - EVT_060) ---
  {
    id: 'EVT_051',
    kind: 'INFO',
    category: 'FANS_COMPETITION',
    title: 'Rekor Rangkaian Kemenangan Klub',
    description:
      '{club} mencatatkan tren kemenangan beruntun yang memicu antusiasme tinggi di kalangan suporter dan media nasional.',
    trigger: { minWinStreak: 4 },
    cooldownWeeks: 18,
    autoOutcomeSummary:
      'Moral skuad dan dukungan tribun meningkat berkat laju kemenangan beruntun.',
    autoEffect: { moraleDelta: 3, supporterMoodDelta: 3, boardTrustDelta: 2 },
  },
  {
    id: 'EVT_052',
    kind: 'INFO',
    category: 'SQUAD_MORALE',
    title: 'Dominasi Penguasaan Bola Dipuji Pengamat',
    description:
      'Statistik mencatat akurasi operan lini tengah {club} menjadi salah satu yang paling rapi di kompetisi bulan ini.',
    trigger: { minWeek: 10, minMorale: 65 },
    cooldownWeeks: 20,
    autoOutcomeSummary:
      'Kepercayaan diri para gelandang meningkat setelah mendapat pengakuan pengamat.',
    autoEffect: { moraleDelta: 2, boardTrustDelta: 1 },
  },
  {
    id: 'EVT_053',
    kind: 'INFO',
    category: 'FANS_COMPETITION',
    title: 'Tembok Kokoh Lini Pertahanan',
    description:
      'Koordinasi kuartet bek dan penjaga gawang {club} menuai pujian berkat disiplin menjaga area kotak penalti.',
    trigger: { minWeek: 9, maxLeagueRank: 8 },
    cooldownWeeks: 20,
    autoOutcomeSummary:
      'Ketenangan lini belakang menumbuhkan rasa aman di seluruh tim.',
    autoEffect: { moraleDelta: 2, supporterMoodDelta: 2 },
  },
  {
    id: 'EVT_054',
    kind: 'INFO',
    category: 'SQUAD_MORALE',
    title: 'Lonjakan Nilai Pasar Bintang Utama',
    description:
      'Performa konsisten {player} bersama {club} membuat estimasi nilai pasarnya naik di bursa Eropa.',
    trigger: { minWeek: 14, minMorale: 60 },
    cooldownWeeks: 24,
    autoOutcomeSummary:
      'Nilai pasar {player} meningkat +€1,50 Juta berkat penampilan impresif.',
    autoEffect: { targetPlayerMarketValueDelta: 1.5, boardTrustDelta: 1 },
  },
  {
    id: 'EVT_055',
    kind: 'INFO',
    category: 'FANS_COMPETITION',
    title: 'Pesaing Papan Atas Terpeleset',
    description:
      'Hasil imbang yang dialami pesaing di klasemen membuka peluang {club} memperbaiki peringkat pekan ini.',
    trigger: { maxLeagueRank: 6, minWeek: 12 },
    cooldownWeeks: 16,
    autoOutcomeSummary:
      'Semangat juang ruang ganti terpacu melihat peta persaingan klasemen yang terbuka.',
    autoEffect: { moraleDelta: 2, supporterMoodDelta: 2 },
  },
  {
    id: 'EVT_056',
    kind: 'INFO',
    category: 'SQUAD_MORALE',
    title: 'Harmoni Ruang Ganti di Titik Tertinggi',
    description:
      'Laporan staf kepelatihan mencatat suasana latihan {club} dipenuhi canda sehat dan fokus tinggi.',
    trigger: { minMorale: 82 },
    cooldownWeeks: 22,
    autoOutcomeSummary:
      'Kekompakan ruang ganti membantu pemulihan fisik dan ketajaman taktik.',
    autoEffect: { squadStaminaDelta: 2, boardTrustDelta: 1 },
  },
  {
    id: 'EVT_057',
    kind: 'INFO',
    category: 'FANS_COMPETITION',
    title: 'Gol Indah {club} Masuk Nominasi Bulan Ini',
    description:
      'Proses gol kombinasi umpan cepat {club} terpilih menjadi salah satu gol terbaik pilihan pemirsa liga.',
    trigger: { minWeek: 8 },
    cooldownWeeks: 22,
    autoOutcomeSummary:
      'Popularitas klub meningkat dan mendongkrak antusiasme suporter.',
    autoEffect: { supporterMoodDelta: 3, cashDeltaMillions: 0.20 },
  },
  {
    id: 'EVT_058',
    kind: 'INFO',
    category: 'SQUAD_MORALE',
    title: 'Keteladanan Pemain Senior di Latihan',
    description:
      '{veteran} mencatatkan skor kebugaran dan disiplin latihan tertinggi di antara seluruh skuad pekan ini.',
    trigger: { requiresVeteranPlayer: true, minWeek: 7 },
    cooldownWeeks: 24,
    autoOutcomeSummary:
      'Profesionalisme {veteran} memberi contoh positif bagi seluruh rekan setim.',
    autoEffect: { moraleDelta: 2, targetPlayerStaminaDelta: 3 },
  },
  {
    id: 'EVT_059',
    kind: 'INFO',
    category: 'FANS_COMPETITION',
    title: 'Konsistensi Kandang Menuai Pujian',
    description:
      'Stadion kandang {club} kembali menjadi tempat yang menyulitkan bagi setiap tim tamu.',
    trigger: { minSupporterMood: 70, minWeek: 11 },
    cooldownWeeks: 22,
    autoOutcomeSummary:
      'Kepercayaan diri tim saat tampil di hadapan publik sendiri semakin kokoh.',
    autoEffect: { moraleDelta: 2, supporterMoodDelta: 2 },
  },
  {
    id: 'EVT_060',
    kind: 'INFO',
    category: 'FINANCE_BOARD',
    title: 'Pengakuan Taktik Pelatih oleh Asosiasi',
    description:
      'Pendekatan taktik fleksibel {coach} bersama {club} mendapat ulasan positif dalam buletin kepelatihan bulan ini.',
    trigger: { minBoardTrust: 68, minWeek: 15 },
    cooldownWeeks: 28,
    autoOutcomeSummary:
      'Kepercayaan direksi terhadap proyek kepelatihan semakin menguat.',
    autoEffect: { boardTrustDelta: 3 },
  },

  // --- G. Laporan Otomatis Liga Cadangan & Talenta Muda (EVT_061 - EVT_070) ---
  {
    id: 'EVT_061',
    kind: 'INFO',
    category: 'RESERVE_YOUTH',
    title: 'Lonjakan Kemampuan Talenta Tim Cadangan',
    description:
      'Penampilan konsisten {youth} di Liga Cadangan membuahkan peningkatan nyata pada kematangan permainannya.',
    trigger: { requiresYoungReservePlayer: true, minWeek: 10 },
    cooldownWeeks: 18,
    autoOutcomeSummary:
      'Kemampuan {youth} meningkat +1 OVR berkat jam terbang reguler di Liga Cadangan.',
    autoEffect: { targetPlayerOvrDelta: 1, boardTrustDelta: 1 },
  },
  {
    id: 'EVT_062',
    kind: 'INFO',
    category: 'RESERVE_YOUTH',
    title: 'Pemandu Bakat Memuji Lini Tengah Tim Cadangan',
    description:
      'Laporan pemandu bakat menyoroti rapi dan agresifnya permainan Tim Cadangan {club} di Liga Cadangan pekan ini.',
    trigger: { requiresYoungReservePlayer: true, minWeek: 8 },
    cooldownWeeks: 20,
    autoOutcomeSummary:
      'Reputasi pembinaan pemain muda {club} meningkat di mata direksi dan publik.',
    autoEffect: { boardTrustDelta: 2, supporterMoodDelta: 1 },
  },
  {
    id: 'EVT_063',
    kind: 'INFO',
    category: 'RESERVE_YOUTH',
    title: 'Kenaikan Nilai Pasar Prospek U-21',
    description:
      'Statistik apik {youth} di Liga Cadangan menarik perhatian pengamat bakat muda Eropa.',
    trigger: { requiresYoungReservePlayer: true, minWeek: 16 },
    cooldownWeeks: 24,
    autoOutcomeSummary: 'Nilai pasar {youth} bertambah +€0,80 Juta.',
    autoEffect: { targetPlayerMarketValueDelta: 0.8 },
  },
  {
    id: 'EVT_064',
    kind: 'INFO',
    category: 'RESERVE_YOUTH',
    title: 'Tim Cadangan Menjaga Ritme Pemain Pelapis',
    description:
      'Kompetisi Liga Cadangan terbukti efektif menjaga sentuhan bola pemain yang menunggu giliran di Skuad Utama.',
    trigger: { requiresYoungReservePlayer: true, minWeek: 6 },
    cooldownWeeks: 22,
    autoOutcomeSummary:
      'Kesiapan bertanding seluruh kedalaman skuad terjaga dengan baik.',
    autoEffect: { moraleDelta: 1, boardTrustDelta: 1 },
  },
  {
    id: 'EVT_065',
    kind: 'INFO',
    category: 'RESERVE_YOUTH',
    title: 'Laporan Ketajaman Penyerang Muda Cadangan',
    description:
      'Lini depan Tim Cadangan {club} tampil produktif dalam rangkaian pertandingan Liga Cadangan bulan ini.',
    trigger: { requiresYoungReservePlayer: true, minWeek: 12 },
    cooldownWeeks: 22,
    autoOutcomeSummary:
      'Semangat para penyerang muda di Tim Cadangan meningkat pesat.',
    autoEffect: { moraleDelta: 2, supporterMoodDelta: 1 },
  },
  {
    id: 'EVT_066',
    kind: 'INFO',
    category: 'RESERVE_YOUTH',
    title: 'Sinergi Taktik Skuad Utama & Tim Cadangan',
    description:
      'Staf pelatih melaporkan transisi pemain yang dipanggil dari Tim Cadangan berjalan mulus karena kesamaan pola latihan.',
    trigger: { requiresYoungReservePlayer: true, minWeek: 14 },
    cooldownWeeks: 26,
    autoOutcomeSummary:
      'Kedalaman rotasi klub semakin solid tanpa penurunan struktur permainan.',
    autoEffect: { boardTrustDelta: 2 },
  },
  {
    id: 'EVT_067',
    kind: 'INFO',
    category: 'RESERVE_YOUTH',
    title: 'Kiper Muda Tim Cadangan Catat Rangkaian Penyelamatan',
    description:
      'Penjaga gawang muda di Tim Cadangan {club} tampil gemilang mengamankan poin pada laga tandang Liga Cadangan.',
    trigger: { requiresYoungReservePlayer: true, minWeek: 11 },
    cooldownWeeks: 24,
    autoOutcomeSummary:
      'Masa depan sektor penjaga gawang klub terlihat sangat menjanjikan.',
    autoEffect: { moraleDelta: 1, boardTrustDelta: 1 },
  },
  {
    id: 'EVT_068',
    kind: 'INFO',
    category: 'RESERVE_YOUTH',
    title: 'Peningkatan Daya Tahan Fisik Pemain U-20',
    description:
      'Program latihan fisik terpadu membuat pemain muda di Tim Cadangan mampu menjaga tempo hingga akhir laga.',
    trigger: { requiresYoungReservePlayer: true, minWeek: 9 },
    cooldownWeeks: 24,
    autoOutcomeSummary: 'Kebugaran pemain muda di Tim Cadangan meningkat.',
    autoEffect: { targetPlayerStaminaDelta: 4 },
  },
  {
    id: 'EVT_069',
    kind: 'INFO',
    category: 'RESERVE_YOUTH',
    title: 'Apresiasi Presiden Klub untuk Jalur Pembinaan',
    description:
      'Presiden Klub menyampaikan kepuasan melihat kesiapan pemain Tim Cadangan menopang kebutuhan rotasi.',
    trigger: { requiresYoungReservePlayer: true, minBoardTrust: 65 },
    cooldownWeeks: 28,
    autoOutcomeSummary: 'Kepercayaan jajaran direksi bertambah +2 poin.',
    autoEffect: { boardTrustDelta: 2 },
  },
  {
    id: 'EVT_070',
    kind: 'INFO',
    category: 'RESERVE_YOUTH',
    title: 'Evaluasi Paruh Musim Liga Cadangan',
    description:
      'Laporan paruh musim Liga Cadangan mencatat perkembangan positif pada akurasi operan dan disiplin taktik pemain muda {club}.',
    trigger: { requiresYoungReservePlayer: true, minWeek: 24, maxWeek: 30 },
    cooldownWeeks: 38,
    autoOutcomeSummary:
      'Talenta muda siap memberikan kontribusi lebih besar pada paruh kedua musim.',
    autoEffect: { moraleDelta: 2, boardTrustDelta: 1 },
  },

  // --- H. Laporan Medis, Pemulihan Fisik, & Kondisi Lapangan (EVT_071 - EVT_080) ---
  {
    id: 'EVT_071',
    kind: 'INFO',
    category: 'TACTICS_FITNESS',
    title: 'Pemulihan Stamina Cepat Skuad Utama',
    description:
      'Program pendinginan dan fisioterapi pasca-laga membuat tingkat kebugaran pemain {club} pulih lebih cepat dari jadwal.',
    trigger: { minWeek: 5 },
    cooldownWeeks: 16,
    autoOutcomeSummary: 'Kebugaran seluruh pemain Skuad Utama bertambah +3%.',
    autoEffect: { squadStaminaDelta: 3 },
  },
  {
    id: 'EVT_072',
    kind: 'INFO',
    category: 'TACTICS_FITNESS',
    title: 'Pemain Cedera Memasuki Tahap Akhir Rehabilitasi',
    description:
      'Tim medis mengabarkan {player} sudah mulai berlari ringan di tepi lapangan latihan dan segera siap kembali.',
    trigger: { requiresInjuredPlayer: true },
    cooldownWeeks: 14,
    autoOutcomeSummary:
      'Kabar baik dari ruang medis mengangkat semangat rekan-rekan setim.',
    autoEffect: { moraleDelta: 2 },
  },
  {
    id: 'EVT_073',
    kind: 'INFO',
    category: 'TACTICS_FITNESS',
    title: 'Peringatan Jadwal Padat Tiga Pekan ke Depan',
    description:
      'Staf kebugaran mengingatkan pentingnya rotasi cerdas di Skuad Utama agar tidak terjadi akumulasi kelelahan.',
    trigger: { requiresLowStaminaPlayer: true },
    cooldownWeeks: 15,
    autoOutcomeSummary:
      'Tim medis menyarankan pemeriksaan kebugaran sebelum menyusun Starting XI.',
    autoEffect: { boardTrustDelta: 1 },
  },
  {
    id: 'EVT_074',
    kind: 'INFO',
    category: 'TACTICS_FITNESS',
    title: 'Hasil Tes Kebugaran Pra-Musim Memuaskan',
    description:
      'Seluruh skuad {club} mencatatkan indeks VO2 Max yang prima pada pekan persiapan kompetisi.',
    trigger: { minWeek: 1, maxWeek: 5 },
    cooldownWeeks: 45,
    autoOutcomeSummary:
      'Fondasi fisik skuad siap menghadapi panjangnya musim kompetisi.',
    autoEffect: { squadStaminaDelta: 4, moraleDelta: 2 },
  },
  {
    id: 'EVT_075',
    kind: 'INFO',
    category: 'TACTICS_FITNESS',
    title: 'Bebas Cedera Selama Satu Bulan Penuh',
    description:
      'Manajemen beban latihan yang presisi membuat {club} melewati empat pekan terakhir tanpa cedera baru.',
    trigger: { minWeek: 12 },
    cooldownWeeks: 22,
    autoOutcomeSummary:
      'Ketersediaan penuh skuad memberi keleluasaan maksimal dalam menyusun taktik.',
    autoEffect: { moraleDelta: 2, boardTrustDelta: 2 },
  },
  {
    id: 'EVT_076',
    kind: 'INFO',
    category: 'TACTICS_FITNESS',
    title: 'Kondisi Rumput Stadion dalam Kualitas Terbaik',
    description:
      'Cuaca cerah sepanjang pekan membuat lapangan latihan dan stadion utama berada dalam kondisi ideal.',
    trigger: { minWeek: 6 },
    cooldownWeeks: 24,
    autoOutcomeSummary:
      'Latihan kombinasi umpan cepat berjalan mulus dan menyenangkan.',
    autoEffect: { moraleDelta: 1, squadStaminaDelta: 1 },
  },
  {
    id: 'EVT_077',
    kind: 'INFO',
    category: 'TACTICS_FITNESS',
    title: 'Sesi Pemulihan Mental & Fisik Jeda Kompetisi',
    description:
      'Jeda pertandingan pekan ini dimanfaatkan staf pelatih untuk menyegarkan kembali kaki-kaki pemain inti.',
    trigger: { minWeek: 25, maxWeek: 32 },
    cooldownWeeks: 35,
    autoOutcomeSummary:
      'Stamina skuad pulih +4% menjelang fase penentuan paruh kedua musim.',
    autoEffect: { squadStaminaDelta: 4 },
  },
  {
    id: 'EVT_078',
    kind: 'INFO',
    category: 'TACTICS_FITNESS',
    title: 'Peningkatan Kecepatan Transisi Latihan',
    description:
      'Data pelacak latihan menunjukkan waktu reaksi transisi bertahan pemain {club} membaik 12% bulan ini.',
    trigger: { minWeek: 15 },
    cooldownWeeks: 26,
    autoOutcomeSummary: 'Koordinasi antarlini semakin kompak.',
    autoEffect: { moraleDelta: 2 },
  },
  {
    id: 'EVT_079',
    kind: 'INFO',
    category: 'TACTICS_FITNESS',
    title: 'Pemain Pulih Total Siap Kembali Bersaing',
    description:
      'Setelah menjalani pemulihan disiplin, {player} dinyatakan bugar penuh oleh dokter tim.',
    trigger: { minWeek: 10 },
    cooldownWeeks: 20,
    autoOutcomeSummary:
      'Kedalaman opsi pemain di bangku cadangan kembali bertambah.',
    autoEffect: { moraleDelta: 2 },
  },
  {
    id: 'EVT_080',
    kind: 'INFO',
    category: 'TACTICS_FITNESS',
    title: 'Efisiensi Pergantian Pemain Babak Kedua',
    description:
      'Analisis pertandingan mencatat pemain pengganti {club} selalu memberi energi baru di 25 menit terakhir.',
    trigger: { minWeek: 13 },
    cooldownWeeks: 24,
    autoOutcomeSummary:
      'Pemain pelapis merasa kontribusi mereka sangat menentukan hasil akhir.',
    autoEffect: { moraleDelta: 2, supporterMoodDelta: 1 },
  },

  // --- I. Pemasukan Komersial, Tiket, & Audit Keuangan (EVT_081 - EVT_090) ---
  {
    id: 'EVT_081',
    kind: 'INFO',
    category: 'FINANCE_BOARD',
    title: 'Tiket Laga Kandang Ludes Terjual',
    description:
      'Seluruh kursi stadion kandang {club} terjual habis menjelang pertandingan akhir pekan ini.',
    trigger: { minSupporterMood: 65, minWeek: 5 },
    cooldownWeeks: 14,
    autoOutcomeSummary:
      'Pemasukan tiket kandang menambah kas klub +€0,65 Juta.',
    autoEffect: { cashDeltaMillions: 0.65, supporterMoodDelta: 2 },
  },
  {
    id: 'EVT_082',
    kind: 'INFO',
    category: 'FINANCE_BOARD',
    title: 'Lonjakan Penjualan Jersey Resmi Klub',
    description:
      'Performa menarik tim di lapangan mendongkrak penjualan seragam resmi {club} di toko stadion dan daring.',
    trigger: { minSupporterMood: 72, minWeek: 12 },
    cooldownWeeks: 22,
    autoOutcomeSummary:
      'Divisi komersial mencatat pemasukan tambahan +€0,80 Juta.',
    autoEffect: { cashDeltaMillions: 0.80, boardTrustDelta: 1 },
  },
  {
    id: 'EVT_083',
    kind: 'INFO',
    category: 'FINANCE_BOARD',
    title: 'Lolos Audit Kesehatan Finansial Liga',
    description:
      'Otoritas liga mengesahkan laporan keuangan {club} yang mematuhi batas gaji dan keberlanjutan anggaran.',
    trigger: { minWeek: 20, minCashBalance: 2 },
    cooldownWeeks: 40,
    autoOutcomeSummary:
      'Reputasi tata kelola klub dipuji dan direksi menambah kepercayaan +3 poin.',
    autoEffect: { boardTrustDelta: 3 },
  },
  {
    id: 'EVT_084',
    kind: 'INFO',
    category: 'FINANCE_BOARD',
    title: 'Bonus Performa dari Mitra Sponsor Utama',
    description:
      'Sponsor utama mencairkan bonus klausul prestasi karena {club} bertahan di papan atas klasemen.',
    trigger: { maxLeagueRank: 4, minWeek: 16 },
    cooldownWeeks: 24,
    autoOutcomeSummary: 'Kas klub bertambah +€1,10 Juta dari bonus sponsor.',
    autoEffect: { cashDeltaMillions: 1.10, boardTrustDelta: 2 },
  },
  {
    id: 'EVT_085',
    kind: 'INFO',
    category: 'FINANCE_BOARD',
    title: 'Peningkatan Pendapatan Hak Siar Televisi',
    description:
      'Tingginya minat penonton menyaksikan laga-laga {club} menghasilkan pembagian hak siar tambahan.',
    trigger: { minWeek: 18 },
    cooldownWeeks: 28,
    autoOutcomeSummary: 'Saldo kas klub bertambah +€0,95 Juta.',
    autoEffect: { cashDeltaMillions: 0.95 },
  },
  {
    id: 'EVT_086',
    kind: 'INFO',
    category: 'FINANCE_BOARD',
    title: 'Efisiensi Anggaran Operasional Bulan Ini',
    description:
      'Pengelolaan kontrak yang cermat membuat beban gaji {club} tetap berada di zona aman di bawah €85,0 Juta.',
    trigger: { minWeek: 14, minBoardTrust: 55 },
    cooldownWeeks: 26,
    autoOutcomeSummary:
      'Direktur keuangan memberi laporan positif kepada Presiden Klub.',
    autoEffect: { boardTrustDelta: 2, cashDeltaMillions: 0.35 },
  },
  {
    id: 'EVT_087',
    kind: 'INFO',
    category: 'FINANCE_BOARD',
    title: 'Pendapatan Tur & Acara Komersial Jeda Musim',
    description:
      'Rangkaian kegiatan komersial selama jeda kompetisi berjalan sukses dan menarik sponsor baru.',
    trigger: { minWeek: 26, maxWeek: 33 },
    cooldownWeeks: 40,
    autoOutcomeSummary:
      'Pemasukan jeda musim menambah kas klub +€0,85 Juta.',
    autoEffect: { cashDeltaMillions: 0.85, supporterMoodDelta: 1 },
  },
  {
    id: 'EVT_088',
    kind: 'INFO',
    category: 'FINANCE_BOARD',
    title: 'Perpanjangan Kontrak Mitra Resmi Stadion',
    description:
      'Salah satu mitra bisnis lama {club} memperpanjang kerja sama untuk musim kompetisi berjalan.',
    trigger: { minWeek: 22 },
    cooldownWeeks: 34,
    autoOutcomeSummary:
      'Stabilitas pemasukan komersial klub terjaga (+€0,70 Juta).',
    autoEffect: { cashDeltaMillions: 0.70, boardTrustDelta: 1 },
  },
  {
    id: 'EVT_089',
    kind: 'INFO',
    category: 'FINANCE_BOARD',
    title: 'Antusiasme Pembaruan Paket Anggota Suporter',
    description:
      'Jumlah anggota resmi klub meningkat 15% menyusul permainan atraktif {club} musim ini.',
    trigger: { minSupporterMood: 68, minWeek: 15 },
    cooldownWeeks: 28,
    autoOutcomeSummary:
      'Kas klub bertambah +€0,55 Juta dan dukungan tribun semakin solid.',
    autoEffect: { cashDeltaMillions: 0.55, supporterMoodDelta: 2 },
  },
  {
    id: 'EVT_090',
    kind: 'INFO',
    category: 'FINANCE_BOARD',
    title: 'Distribusi Hadiah Peringkat Akhir Musim',
    description:
      'Kompetisi merilis rincian distribusi hadiah peringkat liga menjelang pekan penutup musim.',
    trigger: { minWeek: 48, maxWeek: 52 },
    cooldownWeeks: 48,
    autoOutcomeSummary:
      'Manajemen bersiap mengalokasikan dana hadiah untuk penguatan musim depan.',
    autoEffect: { boardTrustDelta: 2, moraleDelta: 2 },
  },

  // --- J. Panggilan Timnas, Sorotan Kompetisi, & Jadwal (EVT_091 - EVT_100) ---
  {
    id: 'EVT_091',
    kind: 'INFO',
    category: 'FANS_COMPETITION',
    title: 'Panggilan Tim Nasional untuk Pemain Kunci',
    description:
      '{player} resmi dipanggil memperkuat tim nasional negaranya berkat performa konsisten bersama {club}.',
    trigger: { minWeek: 10 },
    cooldownWeeks: 20,
    autoOutcomeSummary:
      'Pengalaman internasional menaikkan nilai pasar {player} (+€1,00 Juta) dan kebanggaan klub.',
    autoEffect: { targetPlayerMarketValueDelta: 1.0, moraleDelta: 2, supporterMoodDelta: 1 },
  },
  {
    id: 'EVT_092',
    kind: 'INFO',
    category: 'FANS_COMPETITION',
    title: 'Koneksi Timnas {club} Disorot Media Internasional',
    description:
      'Media olahraga menyoroti bagaimana kekompakan pemain senegara di {club} mempercepat pemahaman taktik.',
    trigger: { minWeek: 12, minMorale: 62 },
    cooldownWeeks: 24,
    autoOutcomeSummary: 'Identitas permainan kolektif tim semakin diakui.',
    autoEffect: { moraleDelta: 2, supporterMoodDelta: 2 },
  },
  {
    id: 'EVT_093',
    kind: 'INFO',
    category: 'FANS_COMPETITION',
    title: 'Bursa Transfer Resmi Dibuka',
    description:
      'Jendela pendaftaran pemain resmi dibuka. Anda dapat merekrut pemain bebas atau mengajukan pertukaran di Kantor Klub.',
    trigger: { requiresTransferWindowOpen: true },
    cooldownWeeks: 18,
    autoOutcomeSummary:
      'Manajemen siap mendukung pergerakan skuad sesuai batas gaji liga.',
    autoEffect: { supporterMoodDelta: 2 },
  },
  {
    id: 'EVT_094',
    kind: 'INFO',
    category: 'FANS_COMPETITION',
    title: 'Hitung Mundur Penutupan Bursa Transfer',
    description:
      'Jendela transfer memasuki pekan-pekan terakhir sebelum pendaftaran skuad dikunci hingga periode berikutnya.',
    trigger: { requiresTransferWindowOpen: true, minWeek: 7 },
    cooldownWeeks: 18,
    autoOutcomeSummary:
      'Pastikan komposisi 25 Skuad Utama dan maksimal 25 Tim Cadangan sudah ideal.',
    autoEffect: { boardTrustDelta: 1 },
  },
  {
    id: 'EVT_095',
    kind: 'INFO',
    category: 'FANS_COMPETITION',
    title: 'Dua Pemain {club} Masuk Tim Terbaik Pekan Ini',
    description:
      'Panel statistik liga memasukkan dua penggawa {club} dalam susunan pemain terbaik pekan pertandingan terakhir.',
    trigger: { minWinStreak: 2, minWeek: 6 },
    cooldownWeeks: 16,
    autoOutcomeSummary:
      'Pengakuan liga mengangkat moral seluruh anggota skuad.',
    autoEffect: { moraleDelta: 3, supporterMoodDelta: 2 },
  },
  {
    id: 'EVT_096',
    kind: 'INFO',
    category: 'FANS_COMPETITION',
    title: 'Persaingan Papan Klasemen Semakin Ketat',
    description:
      'Selisih poin tipis di papan klasemen membuat setiap pertandingan pada bulan ini bernilai krusial.',
    trigger: { minWeek: 28, maxWeek: 44 },
    cooldownWeeks: 22,
    autoOutcomeSummary:
      'Konsentrasi pemain meningkat menjelang fase akhir kompetisi.',
    autoEffect: { moraleDelta: 2 },
  },
  {
    id: 'EVT_097',
    kind: 'INFO',
    category: 'FANS_COMPETITION',
    title: 'Dukungan Fanatik Suporter di Media Sosial Klub',
    description:
      'Tagar dukungan untuk {club} dan {coach} menjadi perbincangan hangat menjelang laga akhir pekan.',
    trigger: { minSupporterMood: 64, minWeek: 9 },
    cooldownWeeks: 20,
    autoOutcomeSummary:
      'Energi positif dari suporter terasa hingga ke ruang ganti.',
    autoEffect: { moraleDelta: 2, supporterMoodDelta: 2 },
  },
  {
    id: 'EVT_098',
    kind: 'INFO',
    category: 'FANS_COMPETITION',
    title: 'Laporan Statistik Lini Serang Paling Efisien',
    description:
      'Analis liga mencatat rasio konversi peluang menjadi gol milik {club} berada di jajaran teratas bulan ini.',
    trigger: { maxLeagueRank: 6, minWeek: 14 },
    cooldownWeeks: 24,
    autoOutcomeSummary:
      'Ketajaman para penyerang mendapat sorotan positif dari media.',
    autoEffect: { moraleDelta: 2, boardTrustDelta: 1 },
  },
  {
    id: 'EVT_099',
    kind: 'INFO',
    category: 'FANS_COMPETITION',
    title: 'Kesiapan Penuh Memasuki Pekan Pembuka Liga',
    description:
      'Seluruh persiapan pra-musim telah rampung dan 20 klub bersiap memulai persaingan 38 pertandingan liga.',
    trigger: { minWeek: 5, maxWeek: 7 },
    cooldownWeeks: 48,
    autoOutcomeSummary:
      'Antusiasme suporter dan manajemen memuncak menyambut sepak mula musim baru.',
    autoEffect: { moraleDelta: 3, supporterMoodDelta: 3, boardTrustDelta: 2 },
  },
  {
    id: 'EVT_100',
    kind: 'INFO',
    category: 'FANS_COMPETITION',
    title: 'Penghargaan Fair Play & Disiplin Klub',
    description:
      '{club} tercatat sebagai salah satu tim paling sportif dengan minim pelanggaran keras sepanjang paruh musim.',
    trigger: { minWeek: 20, minBoardTrust: 60 },
    cooldownWeeks: 36,
    autoOutcomeSummary:
      'Citra positif klub mendatangkan apresiasi dari federasi dan mitra komersial.',
    autoEffect: { boardTrustDelta: 2, supporterMoodDelta: 2, cashDeltaMillions: 0.30 },
  },
];

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function round2(val: number): number {
  return Math.round(val * 100) / 100;
}

/**
 * 1. MENGEVALUASI SYARAT PEMICU MINGGUAN & MEMILIH MAKSIMAL 1 CHOICE + 2 INFO EVENT
 */
export function evaluateWeeklyConditionalEvents(params: {
  userClub: ClubEntity;
  leagueRank: number;
  calendarWeek: number; // 1 - 52
  totalWeeksElapsed?: number; // Monotonic week index across seasons for cooldowns
  winStreak: number;
  lossStreak: number;
  isTransferWindowOpen: boolean;
  lastTriggeredWeekByEventId: Record<string, number>;
}): {
  choiceEvent: ResolvedTriggeredEvent | null;
  infoEvents: ResolvedTriggeredEvent[];
} {
  const {
    userClub,
    leagueRank,
    calendarWeek,
    totalWeeksElapsed,
    winStreak,
    lossStreak,
    isTransferWindowOpen,
    lastTriggeredWeekByEventId,
  } = params;

  const monotonicWeek = totalWeeksElapsed ?? calendarWeek;
  const morale = userClub.atmosphere?.squadMorale ?? 72;
  const boardConfidence = userClub.atmosphere?.boardConfidence ?? 70;
  const supporterMood = userClub.atmosphere?.supporterMood ?? 75;
  const cashBalance = userClub.finances?.treasuryCash ?? 10;
  const payroll = userClub.roster.reduce(
    (s, p) => s + (p.contract?.annualSalary ?? 0),
    0
  );

  const injuredPlayer = userClub.roster.find(
    (p) => (p.injuryMatchesRemaining ?? 0) > 0
  );
  const lowStaminaPlayer = userClub.roster.find((p) => p.stamina < 76);
  const youngReservePlayer = (userClub.reserveAcademyRoster ?? []).find(
    (p) => p.age <= 21
  );
  const veteranPlayer = userClub.roster.find((p) => p.age >= 31);
  const keyPlayer = [...userClub.roster].sort(
    (a, b) => b.overall - a.overall
  )[0];

  const eligible = MASTER_100_CONDITIONAL_EVENTS.filter((ev) => {
    const lastWeek = lastTriggeredWeekByEventId[ev.id];
    if (lastWeek !== undefined) {
      const elapsed =
        totalWeeksElapsed !== undefined
          ? monotonicWeek - lastWeek
          : (calendarWeek - lastWeek + 52) % 52;
      if (elapsed >= 0 && elapsed < ev.cooldownWeeks) {
        return false;
      }
    }

    const t = ev.trigger;
    if (t.minWeek !== undefined && calendarWeek < t.minWeek) return false;
    if (t.maxWeek !== undefined && calendarWeek > t.maxWeek) return false;
    if (t.minMorale !== undefined && morale < t.minMorale) return false;
    if (t.maxMorale !== undefined && morale > t.maxMorale) return false;
    if (t.minBoardTrust !== undefined && boardConfidence < t.minBoardTrust)
      return false;
    if (t.maxBoardTrust !== undefined && boardConfidence > t.maxBoardTrust)
      return false;
    if (t.minSupporterMood !== undefined && supporterMood < t.minSupporterMood)
      return false;
    if (t.maxSupporterMood !== undefined && supporterMood > t.maxSupporterMood)
      return false;
    if (t.minWinStreak !== undefined && winStreak < t.minWinStreak) return false;
    if (t.minLossStreak !== undefined && lossStreak < t.minLossStreak) return false;
    if (t.requiresInjuredPlayer && !injuredPlayer) return false;
    if (t.requiresLowStaminaPlayer && !lowStaminaPlayer) return false;
    if (t.requiresYoungReservePlayer && !youngReservePlayer) return false;
    if (t.requiresVeteranPlayer && !veteranPlayer) return false;
    if (t.requiresTransferWindowOpen && !isTransferWindowOpen) return false;
    if (t.requiresOverSalaryCap && payroll <= 85.0) return false;
    if (t.minCashBalance !== undefined && cashBalance < t.minCashBalance) {
      return false;
    }
    if (t.minLeagueRank !== undefined && leagueRank < t.minLeagueRank) return false;
    if (t.maxLeagueRank !== undefined && leagueRank > t.maxLeagueRank) return false;

    return true;
  });

  const renderEventText = (
    ev: ConditionalClubEvent
  ): ResolvedTriggeredEvent => {
    const chosenPlayer: DynastyPlayerEntity | undefined = ev.trigger
      .requiresInjuredPlayer
      ? injuredPlayer
      : ev.trigger.requiresLowStaminaPlayer
        ? lowStaminaPlayer
        : keyPlayer;

    const replaceTokens = (txt: string) =>
      txt
        .replace(/\{club\}/g, userClub.name)
        .replace(/\{coach\}/g, userClub.coach?.name ?? 'Pelatih Kepala')
        .replace(/\{player\}/g, chosenPlayer?.name ?? 'Pemain Inti')
        .replace(/\{youth\}/g, youngReservePlayer?.name ?? 'Talenta Muda')
        .replace(/\{veteran\}/g, veteranPlayer?.name ?? 'Pemain Senior');

    return {
      eventId: ev.id,
      kind: ev.kind,
      category: ev.category,
      title: ev.title,
      renderedDescription: replaceTokens(ev.description),
      targetPlayerId: ev.trigger.requiresYoungReservePlayer
        ? youngReservePlayer?.id
        : chosenPlayer?.id,
      targetPlayerName: ev.trigger.requiresYoungReservePlayer
        ? youngReservePlayer?.name
        : chosenPlayer?.name,
      options: ev.options?.map((opt) => ({
        ...opt,
        label: replaceTokens(opt.label),
        outcomeSummary: replaceTokens(opt.outcomeSummary),
      })),
      autoEffect: ev.autoEffect,
      autoOutcomeSummary: ev.autoOutcomeSummary
        ? replaceTokens(ev.autoOutcomeSummary)
        : undefined,
    };
  };

  const choiceCandidates = eligible.filter((e) => e.kind === 'CHOICE');
  const infoCandidates = eligible.filter((e) => e.kind === 'INFO');

  // Pilih maksimal 1 event pilihan manajer agar alur permainan tetap ringkas
  const freshChoices = choiceCandidates.filter(
    (e) => lastTriggeredWeekByEventId[e.id] === undefined
  );
  const choicePool = freshChoices.length > 0 ? freshChoices : choiceCandidates;
  const pickedChoice =
    choicePool.length > 0 && calendarWeek % 2 === 1
      ? renderEventText(
          choicePool[(monotonicWeek * 7) % choicePool.length]
        )
      : null;

  // Pilih maksimal 2 event informasi otomatis dengan rotasi agar bervariasi tiap pekan
  const freshInfos = infoCandidates.filter(
    (e) => lastTriggeredWeekByEventId[e.id] === undefined
  );
  const infoPool = freshInfos.length >= 2 ? freshInfos : infoCandidates;
  const pickedInfos: ResolvedTriggeredEvent[] = [];
  if (infoPool.length > 0) {
    const startIdx = (monotonicWeek * 3) % infoPool.length;
    const maxCount = Math.min(2, infoPool.length);
    for (let i = 0; i < maxCount; i++) {
      pickedInfos.push(renderEventText(infoPool[(startIdx + i) % infoPool.length]));
    }
  }

  return {
    choiceEvent: pickedChoice,
    infoEvents: pickedInfos,
  };
}

/**
 * 2. MENERAPKAN KONSEKUENSI LOGIS EVENT KE DATA KLUB & PEMAIN
 */
export function applyEventConsequenceToClub(params: {
  club: ClubEntity;
  effect?: EventLogicalEffect;
  targetPlayerId?: string;
  eventTitle?: string;
  ledgerWeek?: number;
}): ClubEntity {
  const { club, effect, targetPlayerId, eventTitle, ledgerWeek } = params;
  if (!effect) return club;

  const updatePlayer = (p: DynastyPlayerEntity): DynastyPlayerEntity => {
    let nextStamina = p.stamina + (effect.squadStaminaDelta ?? 0);
    let nextOvr = p.overall;
    const baseEstimatedValue = Math.max(
      0.5,
      round2(
        p.marketValue ??
          Math.max(1.0, (p.overall - 62) * 1.45 + (p.age <= 24 ? 3 : 0))
      )
    );
    let nextVal = p.marketValue ?? baseEstimatedValue;
    let nextInjury = p.injuryMatchesRemaining ?? 0;

    if (targetPlayerId && p.id === targetPlayerId) {
      nextStamina += effect.targetPlayerStaminaDelta ?? 0;
      if (effect.targetPlayerOvrDelta) {
        nextOvr = clamp(
          p.overall + effect.targetPlayerOvrDelta,
          50,
          p.potential ?? 99
        );
      }
      if (effect.targetPlayerMarketValueDelta) {
        nextVal = Math.max(
          0.2,
          round2(baseEstimatedValue + effect.targetPlayerMarketValueDelta)
        );
      }
      if (effect.injuryRecoveryWeeksDelta && nextInjury > 0) {
        nextInjury = Math.max(0, nextInjury + effect.injuryRecoveryWeeksDelta);
      }
    }

    return {
      ...p,
      stamina: clamp(Math.round(nextStamina), 20, 100),
      overall: nextOvr,
      marketValue: nextVal,
      injuryMatchesRemaining: nextInjury,
    };
  };

  const currentFinances = club.finances as ExtendedClubFinancialSheet;
  const cashDelta = effect.cashDeltaMillions ?? 0;
  const nextTreasury = round2(
    Math.max(0.5, (currentFinances?.treasuryCash ?? 10) + cashDelta)
  );
  const existingLedger = Array.isArray(currentFinances?.ledgerHistory)
    ? currentFinances.ledgerHistory
    : null;
  const nextLedger =
    existingLedger && cashDelta !== 0
      ? [
          ...existingLedger,
          {
            week: ledgerWeek ?? 0,
            label: eventTitle ? `Peristiwa Klub: ${eventTitle}` : 'Peristiwa Klub',
            amount: round2(cashDelta),
          },
        ]
      : existingLedger;

  return {
    ...club,
    finances: {
      ...club.finances,
      treasuryCash: nextTreasury,
      ...(nextLedger ? { ledgerHistory: nextLedger } : {}),
    },
    atmosphere: {
      ...club.atmosphere,
      squadMorale: clamp(
        Math.round(
          (club.atmosphere?.squadMorale ?? 72) + (effect.moraleDelta ?? 0)
        ),
        15,
        98
      ),
      boardConfidence: clamp(
        Math.round(
          (club.atmosphere?.boardConfidence ?? 70) +
            (effect.boardTrustDelta ?? 0)
        ),
        15,
        98
      ),
      supporterMood: clamp(
        Math.round(
          (club.atmosphere?.supporterMood ?? 75) +
            (effect.supporterMoodDelta ?? 0)
        ),
        20,
        98
      ),
    },
    roster: club.roster.map(updatePlayer),
    reserveAcademyRoster: (club.reserveAcademyRoster ?? []).map(updatePlayer),
  };
}
