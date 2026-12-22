// ============================================================================
// TAHAP 3: 100 UNIQUE MEDIA & NEWS ARTICLES WITH LOGICAL CONSEQUENCES
// (Post-Match Media Phase + News Tab Feed Integration)
// Game: Quantum Pitch: Football Tactic Sim | Developer: RIP: Rest in Passive
// File: src/data/mediaNews100Catalog.ts
// ============================================================================

import type { ExtendedClubFinancialSheet } from '../engine/cbaCapAndDraftEngine';
import type { ClubEntity, DynastyPlayerEntity } from '../types/dynasty';

export type MediaOutletType =
  | 'KORAN_NASIONAL'
  | 'ANALIS_TAKTIK'
  | 'BURSA_TRANSFER'
  | 'SUARA_TRIBUN'
  | 'BULETIN_LIGA';

export type NewsTopicCategory =
  | 'MATCH_VICTORY'
  | 'MATCH_CRISIS'
  | 'PLAYER_SPOTLIGHT'
  | 'RESERVE_YOUTH'
  | 'TRANSFER_CONTRACT'
  | 'BOARD_FINANCE'
  | 'SUPPORTER_DERBY';

export const NEWS_TOPIC_CATEGORY_LABEL: Record<NewsTopicCategory, string> = {
  MATCH_VICTORY: 'Kemenangan & Taktik',
  MATCH_CRISIS: 'Evaluasi & Krisis',
  PLAYER_SPOTLIGHT: 'Sorotan Bintang',
  RESERVE_YOUTH: 'Tim Cadangan & U-21',
  TRANSFER_CONTRACT: 'Bursa & Kontrak',
  BOARD_FINANCE: 'Direksi & Keuangan',
  SUPPORTER_DERBY: 'Tribun & Suporter',
};

export interface NewsTriggerCondition {
  matchOutcome?: 'WIN' | 'DRAW' | 'LOSS' | 'ANY';
  minGoalDiff?: number; // misal 2 untuk menang selisih >= 2 gol
  maxGoalDiff?: number; // misal -2 untuk kalah selisih >= 2 gol
  requiresCleanSheet?: boolean;
  requiresHighScoringMatch?: boolean; // total gol >= 4
  minLeagueRank?: number;
  maxLeagueRank?: number; // misal 4 untuk papan atas
  minWinStreak?: number;
  minLossStreak?: number;
  minMorale?: number;
  maxMorale?: number;
  minSupporterMood?: number;
  maxSupporterMood?: number;
  minBoardTrust?: number;
  maxBoardTrust?: number;
  requiresTransferWindowOpen?: boolean;
  requiresUnderSalaryCap?: boolean; // payroll <= 85.0
  requiresOverSalaryCap?: boolean; // payroll > 85.0
  requiresYoungReservePlayer?: boolean;
  requiresVeteranPlayer?: boolean;
  minWeek?: number;
  maxWeek?: number;
}

export interface LogicalNewsEffect {
  moraleDelta?: number; // -6 s/d +6
  boardTrustDelta?: number; // -6 s/d +6
  supporterMoodDelta?: number; // -6 s/d +6
  cashDeltaMillions?: number; // -0.5 s/d +1.5 (€ Juta)
  targetPlayerMarketValueDelta?: number; // € Juta
  targetPlayerStaminaDelta?: number; // -3 s/d +4
}

export interface MediaNewsTemplate {
  id: string;
  outlet: MediaOutletType;
  outletLabel: string;
  category: NewsTopicCategory;
  headline: string;
  body: string;
  consequenceNote: string;
  trigger: NewsTriggerCondition;
  effect: LogicalNewsEffect;
}

export interface PublishedMediaNewsItem {
  id: string;
  templateId: string;
  week: number;
  outlet: MediaOutletType;
  outletLabel: string;
  category: NewsTopicCategory;
  headline: string;
  body: string;
  consequenceNote: string;
  effect: LogicalNewsEffect;
  targetPlayerId?: string;
}

export const MASTER_100_MEDIA_NEWS: MediaNewsTemplate[] = [
  // ==========================================================================
  // A. KEMENANGAN, PESTA GOL, & COMEBACK DRAMATIS (NWS_001 - NWS_015)
  // ==========================================================================
  {
    id: 'NWS_001',
    outlet: 'KORAN_NASIONAL',
    outletLabel: 'Gazetta Sportiva',
    category: 'MATCH_VICTORY',
    headline: 'Pesta Gol {club}! {opponent} Tak Berdaya Dibungkam {score}',
    body: '{club} menampilkan sepak bola menyerang tanpa kompromi saat melibas {opponent} dengan skor meyakinkan {score}. Racikan taktik {coach} membuat lini pertahanan lawan kewalahan sepanjang 90 menit.',
    consequenceNote: 'Antusiasme suporter dan moral ruang ganti melonjak tajam berkat kemenangan telak.',
    trigger: { matchOutcome: 'WIN', minGoalDiff: 3 },
    effect: { moraleDelta: 4, supporterMoodDelta: 5, boardTrustDelta: 3 },
  },
  {
    id: 'NWS_002',
    outlet: 'ANALIS_TAKTIK',
    outletLabel: 'Tactical Board Review',
    category: 'MATCH_VICTORY',
    headline: 'Klinis dan Disiplin: Bedah Kemenangan {club} Atas {opponent}',
    body: 'Keseimbangan jarak antarlini menjadi kunci {club} menundukkan {opponent} ({score}). Transisi cepat dari bertahan ke menyerang memaksa lawan terus tertekan di area sendiri.',
    consequenceNote: 'Reputasi taktik staf pelatih meningkat dan direksi memberi apresiasi positif.',
    trigger: { matchOutcome: 'WIN', minGoalDiff: 1 },
    effect: { boardTrustDelta: 3, moraleDelta: 2 },
  },
  {
    id: 'NWS_003',
    outlet: 'KORAN_NASIONAL',
    outletLabel: 'Continental Football Daily',
    category: 'MATCH_VICTORY',
    headline: 'Tembok Baja {club} Kembali Catat Nirbobol Melawan {opponent}',
    body: 'Organisasi pertahanan rapat mengantar {club} meraih kemenangan bersih {score} atas {opponent}. Koordinasi kuartet bek dan penjaga gawang nyaris tak memberi celah tembakan bersih.',
    consequenceNote: 'Kepercayaan diri lini belakang meningkat dan direksi puas dengan soliditas tim.',
    trigger: { matchOutcome: 'WIN', requiresCleanSheet: true },
    effect: { moraleDelta: 3, boardTrustDelta: 2, supporterMoodDelta: 2 },
  },
  {
    id: 'NWS_004',
    outlet: 'SUARA_TRIBUN',
    outletLabel: 'Curva & Tribun',
    category: 'MATCH_VICTORY',
    headline: 'Mentalitas Pantang Menyerah! {club} Menangkan Drama Hujan Gol {score}',
    body: 'Pertandingan penuh tensi tinggi berakhir manis bagi {club} setelah menaklukkan {opponent} dengan skor {score}. Suporter merayakan kemenangan dramatis hingga peluit akhir berbunyi.',
    consequenceNote: 'Atmosfer tribun membara dan moral pemain terangkat drastis.',
    trigger: { matchOutcome: 'WIN', requiresHighScoringMatch: true },
    effect: { moraleDelta: 4, supporterMoodDelta: 4 },
  },
  {
    id: 'NWS_005',
    outlet: 'BULETIN_LIGA',
    outletLabel: 'Buletin Resmi Liga',
    category: 'MATCH_VICTORY',
    headline: 'Laju Kemenangan Beruntun Antarkan {club} ke Jalur Juara',
    body: 'Hasil positif melawan {opponent} memperpanjang tren kemenangan beruntun {club}. Konsistensi pekan demi pekan menjadikan skuad asuhan {coach} penantang serius di papan atas.',
    consequenceNote: 'Kepercayaan direksi dan antusiasme publik terus menanjak.',
    trigger: { matchOutcome: 'WIN', minWinStreak: 3 },
    effect: { boardTrustDelta: 3, supporterMoodDelta: 3, moraleDelta: 2 },
  },
  {
    id: 'NWS_006',
    outlet: 'ANALIS_TAKTIK',
    outletLabel: 'Tactical Board Review',
    category: 'MATCH_VICTORY',
    headline: 'Dominasi Lini Tengah {club} Matikan Aliran Bola {opponent}',
    body: 'Trio gelandang {club} memenangkan pertarungan ruang dan tempo saat menundukkan {opponent} {score}. Tekanan terkoordinasi membuat lawan kesulitan keluar dari tekanan.',
    consequenceNote: 'Kekompakan antarlini memperkuat moral seluruh anggota skuad.',
    trigger: { matchOutcome: 'WIN', minMorale: 65 },
    effect: { moraleDelta: 3, boardTrustDelta: 1 },
  },
  {
    id: 'NWS_007',
    outlet: 'KORAN_NASIONAL',
    outletLabel: 'Gazetta Sportiva',
    category: 'MATCH_VICTORY',
    headline: 'Kemenangan Krusial Papan Atas: {club} Tundukkan {opponent} {score}',
    body: 'Tiga poin berharga berhasil diamankan {club} dalam duel sengit melawan {opponent}. Kemenangan ini memperkokoh posisi klub di jajaran elite klasemen liga.',
    consequenceNote: 'Direksi dan suporter merayakan posisi papan atas klub.',
    trigger: { matchOutcome: 'WIN', maxLeagueRank: 4 },
    effect: { boardTrustDelta: 3, supporterMoodDelta: 3, cashDeltaMillions: 0.35 },
  },
  {
    id: 'NWS_008',
    outlet: 'SUARA_TRIBUN',
    outletLabel: 'Curva & Tribun',
    category: 'MATCH_VICTORY',
    headline: 'Gol Penentu Akhir Laga Bikin Stadion {club} Bergemuruh!',
    body: 'Kesabaran membongkar pertahanan {opponent} berbuah manis lewat kemenangan {score}. Ketajaman {player} di momen krusial memicu euforia luar biasa di tribun.',
    consequenceNote: 'Hubungan emosional pemain dan suporter semakin erat.',
    trigger: { matchOutcome: 'WIN', minGoalDiff: 1 },
    effect: { supporterMoodDelta: 4, moraleDelta: 2 },
  },
  {
    id: 'NWS_009',
    outlet: 'ANALIS_TAKTIK',
    outletLabel: 'Tactical Board Review',
    category: 'MATCH_VICTORY',
    headline: 'Skema Bola Mati {club} Jadi Mimpi Buruk Pertahanan {opponent}',
    body: 'Eksekusi tendangan bebas dan sepak pojok terukur menjadi pembeda dalam kemenangan {club} atas {opponent} ({score}). Latihan situasi bola mati membuahkan hasil nyata.',
    consequenceNote: 'Staf pelatih mendapat pujian atas detail persiapan pertandingan.',
    trigger: { matchOutcome: 'WIN' },
    effect: { boardTrustDelta: 2, moraleDelta: 2 },
  },
  {
    id: 'NWS_010',
    outlet: 'KORAN_NASIONAL',
    outletLabel: 'Continental Football Daily',
    category: 'MATCH_VICTORY',
    headline: '{club} Bangkit dari Tekanan dan Balikkan Keadaan Kontra {opponent}',
    body: 'Sempat mendapat perlawanan sengit, {club} menunjukkan karakter juara untuk menutup laga melawan {opponent} dengan skor {score}. Perubahan taktik di babak kedua berjalan jitu.',
    consequenceNote: 'Ketangguhan mental skuad meningkat signifikan.',
    trigger: { matchOutcome: 'WIN', minWeek: 8 },
    effect: { moraleDelta: 4, boardTrustDelta: 2 },
  },
  {
    id: 'NWS_011',
    outlet: 'BULETIN_LIGA',
    outletLabel: 'Buletin Resmi Liga',
    category: 'MATCH_VICTORY',
    headline: 'Efisiensi Serangan {club} Terbukti Ampuh Bungkam {opponent}',
    body: 'Tidak butuh puluhan peluang untuk memastikan kemenangan {score} atas {opponent}. Penyerang {club} tampil dingin memanfaatkan ruang sekecil apa pun di kotak penalti.',
    consequenceNote: 'Nilai pasar penyerang utama terdongkrak oleh ketajaman di depan gawang.',
    trigger: { matchOutcome: 'WIN', minGoalDiff: 2 },
    effect: { targetPlayerMarketValueDelta: 0.8, moraleDelta: 2 },
  },
  {
    id: 'NWS_012',
    outlet: 'KORAN_NASIONAL',
    outletLabel: 'Gazetta Sportiva',
    category: 'MATCH_VICTORY',
    headline: 'Pesan Tegas {club} untuk Para Pesaing Usai Libas {opponent}',
    body: 'Kemenangan meyakinkan {score} atas {opponent} mengirim sinyal bahaya bagi rival-rival {club}. Permainan kolektif dan determinasi tinggi terlihat sejak menit pertama.',
    consequenceNote: 'Antusiasme pendukung dan kepercayaan manajemen ikut terangkat.',
    trigger: { matchOutcome: 'WIN', minGoalDiff: 2, maxLeagueRank: 6 },
    effect: { supporterMoodDelta: 3, boardTrustDelta: 2, moraleDelta: 2 },
  },
  {
    id: 'NWS_013',
    outlet: 'ANALIS_TAKTIK',
    outletLabel: 'Tactical Board Review',
    category: 'MATCH_VICTORY',
    headline: 'Transisi Kilat {club} Hancurkan Garis Pertahanan Tinggi {opponent}',
    body: 'Memanfaatkan ruang kosong di belakang bek {opponent}, {club} melancarkan serangan balik mematikan dan menang {score}. Kecepatan sayap menjadi senjata utama.',
    consequenceNote: 'Moral lini serang meningkat setelah eksekusi taktik berjalan sempurna.',
    trigger: { matchOutcome: 'WIN' },
    effect: { moraleDelta: 3 },
  },
  {
    id: 'NWS_014',
    outlet: 'SUARA_TRIBUN',
    outletLabel: 'Curva & Tribun',
    category: 'MATCH_VICTORY',
    headline: 'Malam Sempurna bagi Pendukung {club} Usai Atasi {opponent}',
    body: 'Nyanyian kemenangan menggema lama setelah peluit panjang pertandingan melawan {opponent} ({score}). Penampilan penuh semangat para pemain membuat suporter pulang dengan bangga.',
    consequenceNote: 'Dukungan suporter bertambah dan pemasukan tiket pekan depan diprediksi meningkat.',
    trigger: { matchOutcome: 'WIN', minSupporterMood: 60 },
    effect: { supporterMoodDelta: 4, cashDeltaMillions: 0.30 },
  },
  {
    id: 'NWS_015',
    outlet: 'BULETIN_LIGA',
    outletLabel: 'Buletin Resmi Liga',
    category: 'MATCH_VICTORY',
    headline: '{club} Pertahankan Rekor Positif di Fase Krusial Musim',
    body: 'Kemenangan {score} atas {opponent} menjaga momentum {club} di tengah jadwal kompetisi yang padat. Kedalaman skuad kembali terbukti menjadi aset penting.',
    consequenceNote: 'Direksi mengapresiasi stabilitas performa tim.',
    trigger: { matchOutcome: 'WIN', minWeek: 20 },
    effect: { boardTrustDelta: 2, moraleDelta: 2 },
  },

  // ==========================================================================
  // B. KEKALAHAN, KRITIK TAKTIK, & EVALUASI PERFORMA (NWS_016 - NWS_030)
  // ==========================================================================
  {
    id: 'NWS_016',
    outlet: 'KORAN_NASIONAL',
    outletLabel: 'Gazetta Sportiva',
    category: 'MATCH_CRISIS',
    headline: 'Malam Kelam {club}: Takluk Telak {score} di Tangan {opponent}',
    body: 'Celah menganga di lini pertahanan harus dibayar mahal oleh {club} saat menyerah {score} dari {opponent}. Evaluasi menyeluruh dinanti sebelum pertandingan pekan depan.',
    consequenceNote: 'Moral ruang ganti dan kepercayaan direksi menurun akibat kekalahan telak.',
    trigger: { matchOutcome: 'LOSS', maxGoalDiff: -3 },
    effect: { moraleDelta: -5, boardTrustDelta: -4, supporterMoodDelta: -4 },
  },
  {
    id: 'NWS_017',
    outlet: 'ANALIS_TAKTIK',
    outletLabel: 'Tactical Board Review',
    category: 'MATCH_CRISIS',
    headline: 'Dominasi Tanpa Ketajaman: {club} Dihukum Efektivitas {opponent}',
    body: 'Meski menguasai jalannya aliran bola, {club} gagal mengonversi peluang menjadi gol dan akhirnya kalah {score} dari {opponent}. Penyelesaian akhir menjadi pekerjaan rumah utama.',
    consequenceNote: 'Moral penyerang sedikit menurun setelah membuang banyak peluang.',
    trigger: { matchOutcome: 'LOSS', maxGoalDiff: -1 },
    effect: { moraleDelta: -2, boardTrustDelta: -1 },
  },
  {
    id: 'NWS_018',
    outlet: 'SUARA_TRIBUN',
    outletLabel: 'Curva & Tribun',
    category: 'MATCH_CRISIS',
    headline: 'Suporter {club} Kecewa Usai Tim Kembali Kehilangan Poin',
    body: 'Kekalahan {score} melawan {opponent} memicu gelombang kekecewaan di kalangan pendukung {club}. Tribun menuntut respons cepat dan semangat juang lebih tinggi.',
    consequenceNote: 'Antusiasme suporter menurun dan tekanan menjelang laga berikut meningkat.',
    trigger: { matchOutcome: 'LOSS', minLossStreak: 2 },
    effect: { supporterMoodDelta: -4, moraleDelta: -2 },
  },
  {
    id: 'NWS_019',
    outlet: 'KORAN_NASIONAL',
    outletLabel: 'Continental Football Daily',
    category: 'MATCH_CRISIS',
    headline: 'Rentetan Hasil Buruk Mulai Uji Kesabaran Direksi {club}',
    body: 'Kegagalan meraih poin saat menghadapi {opponent} ({score}) memperpanjang tren negatif {club}. Jajaran manajemen dikabarkan memantau ketat perkembangan taktik tim.',
    consequenceNote: 'Kepercayaan direksi berkurang akibat tren kekalahan beruntun.',
    trigger: { matchOutcome: 'LOSS', minLossStreak: 3 },
    effect: { boardTrustDelta: -5, moraleDelta: -3 },
  },
  {
    id: 'NWS_020',
    outlet: 'ANALIS_TAKTIK',
    outletLabel: 'Tactical Board Review',
    category: 'MATCH_CRISIS',
    headline: 'Rapuh Antisipasi Bola Mati Buat {club} Tersungkur Kontra {opponent}',
    body: 'Kurangnya konsentrasi mengawal pergerakan pemain {opponent} saat situasi bola mati membuat {club} harus mengakui keunggulan lawan {score}.',
    consequenceNote: 'Staf pelatih perlu membenahi koordinasi bertahan kotak penalti.',
    trigger: { matchOutcome: 'LOSS' },
    effect: { boardTrustDelta: -2, moraleDelta: -2 },
  },
  {
    id: 'NWS_021',
    outlet: 'BULETIN_LIGA',
    outletLabel: 'Buletin Resmi Liga',
    category: 'MATCH_CRISIS',
    headline: 'Posisi {club} Melorot di Klasemen Usai Ditekuk {opponent}',
    body: 'Kehilangan tiga poin melawan {opponent} ({score}) membuat peringkat {club} tergeser oleh para pesaing langsung. Konsistensi menjadi masalah yang belum terpecahkan.',
    consequenceNote: 'Tekanan klasemen menekan suasana ruang ganti dan manajemen.',
    trigger: { matchOutcome: 'LOSS', minLeagueRank: 10 },
    effect: { boardTrustDelta: -3, supporterMoodDelta: -2 },
  },
  {
    id: 'NWS_022',
    outlet: 'ANALIS_TAKTIK',
    outletLabel: 'Tactical Board Review',
    category: 'MATCH_CRISIS',
    headline: 'Kelelahan Fisik Terlihat Jelas di Babak Kedua Laga {club}',
    body: 'Intensitas pressing {club} menurun drastis selepas menit ke-65 sehingga {opponent} leluasa membalikkan keadaan dan menang {score}. Rotasi skuad menjadi sorotan.',
    consequenceNote: 'Kebugaran skuad perlu segera dipulihkan sebelum jadwal berikutnya.',
    trigger: { matchOutcome: 'LOSS', minWeek: 10 },
    effect: { moraleDelta: -2, targetPlayerStaminaDelta: -2 },
  },
  {
    id: 'NWS_023',
    outlet: 'KORAN_NASIONAL',
    outletLabel: 'Gazetta Sportiva',
    category: 'MATCH_CRISIS',
    headline: 'Dua Poin Terbuang! {club} Ditahan Imbang {opponent} {score}',
    body: '{club} gagal mengamankan kemenangan penuh setelah {opponent} memaksakan hasil imbang {score}. Kurangnya kreativitas di sepertiga akhir menjadi sorotan pengamat.',
    consequenceNote: 'Suporter sedikit kecewa karena tim gagal memaksimalkan peluang menang.',
    trigger: { matchOutcome: 'DRAW', maxLeagueRank: 6 },
    effect: { supporterMoodDelta: -2, moraleDelta: -1 },
  },
  {
    id: 'NWS_024',
    outlet: 'SUARA_TRIBUN',
    outletLabel: 'Curva & Tribun',
    category: 'MATCH_CRISIS',
    headline: 'Permainan Terlalu Pasif {club} Undang Kritik Pengamat',
    body: 'Pendekatan terlalu berhati-hati saat melawan {opponent} ({score}) dinilai menghambat potensi serangan {club}. Penggemar berharap tim tampil lebih berani.',
    consequenceNote: 'Antusiasme tribun sedikit meredup akibat minimnya peluang berbahaya.',
    trigger: { matchOutcome: 'DRAW', maxSupporterMood: 65 },
    effect: { supporterMoodDelta: -3 },
  },
  {
    id: 'NWS_025',
    outlet: 'ANALIS_TAKTIK',
    outletLabel: 'Tactical Board Review',
    category: 'MATCH_CRISIS',
    headline: 'Kesalahan Transisi Lini Tengah Hukum {club} Saat Hadapi {opponent}',
    body: 'Kehilangan bola di area vital memicu serangan balik cepat {opponent} yang berujung kekalahan {score} bagi {club}. Jarak antar-gelandang dinilai terlalu renggang.',
    consequenceNote: 'Evaluasi taktik diperlukan untuk merapatkan kembali lini tengah.',
    trigger: { matchOutcome: 'LOSS' },
    effect: { moraleDelta: -2, boardTrustDelta: -2 },
  },
  {
    id: 'NWS_026',
    outlet: 'KORAN_NASIONAL',
    outletLabel: 'Continental Football Daily',
    category: 'MATCH_CRISIS',
    headline: 'Paceklik Gol Lini Depan {club} Berlanjut Kontra {opponent}',
    body: 'Kegagalan membobol gawang {opponent} ({score}) memperpanjang sorotan terhadap ketajaman barisan penyerang {club}.',
    consequenceNote: 'Kepercayaan diri para penyerang mengalami penurunan ringan.',
    trigger: { matchOutcome: 'LOSS', maxGoalDiff: -1 },
    effect: { moraleDelta: -2 },
  },
  {
    id: 'NWS_027',
    outlet: 'BULETIN_LIGA',
    outletLabel: 'Buletin Resmi Liga',
    category: 'MATCH_CRISIS',
    headline: 'Poin Berharga Melayang di Menit Akhir untuk {club}',
    body: 'Konsentrasi yang goyah menjelang bubaran membuat {club} harus puas dengan skor {score} melawan {opponent}.',
    consequenceNote: 'Moral tim sedikit terpukul akibat kebobolan di momen krusial.',
    trigger: { matchOutcome: 'DRAW' },
    effect: { moraleDelta: -2, supporterMoodDelta: -1 },
  },
  {
    id: 'NWS_028',
    outlet: 'SUARA_TRIBUN',
    outletLabel: 'Curva & Tribun',
    category: 'MATCH_CRISIS',
    headline: 'Pendukung {club} Tuntut Kebangkitan Segera Pekan Depan',
    body: 'Meski tetap memberikan tepuk tangan dukungan, kelompok suporter {club} menegaskan bahwa hasil {score} melawan {opponent} tidak boleh terulang.',
    consequenceNote: 'Ekspektasi suporter menuntut kemenangan di laga berikutnya.',
    trigger: { matchOutcome: 'LOSS', minSupporterMood: 50 },
    effect: { supporterMoodDelta: -2, boardTrustDelta: -1 },
  },
  {
    id: 'NWS_029',
    outlet: 'ANALIS_TAKTIK',
    outletLabel: 'Tactical Board Review',
    category: 'MATCH_CRISIS',
    headline: 'Duet Bek Tengah {club} Kesulitan Redam Kecepatan {opponent}',
    body: 'Garis pertahanan {club} beberapa kali terekspos umpan terobosan {opponent} dalam kekalahan {score}. Penyesuaian perlindungan gelandang bertahan sangat dibutuhkan.',
    consequenceNote: 'Direksi berharap perbaikan sektor pertahanan pada pekan latihan berikut.',
    trigger: { matchOutcome: 'LOSS', maxGoalDiff: -2 },
    effect: { boardTrustDelta: -2, moraleDelta: -2 },
  },
  {
    id: 'NWS_030',
    outlet: 'KORAN_NASIONAL',
    outletLabel: 'Gazetta Sportiva',
    category: 'MATCH_CRISIS',
    headline: 'Ujian Mentalitas Menanti {coach} Setelah {club} Terpeleset',
    body: 'Kekalahan {score} dari {opponent} menjadi ujian kepemimpinan bagi {coach} untuk segera mengembalikan kepercayaan diri ruang ganti {club}.',
    consequenceNote: 'Suasana ruang ganti membutuhkan dorongan motivasi sebelum pekan depan.',
    trigger: { matchOutcome: 'LOSS', maxMorale: 62 },
    effect: { moraleDelta: -3, boardTrustDelta: -2 },
  },

  // ==========================================================================
  // C. SOROTAN PERFORMA INDIVIDU, BINTANG LAGA, & REKOR PEMAIN (NWS_031 - NWS_045)
  // ==========================================================================
  {
    id: 'NWS_031',
    outlet: 'KORAN_NASIONAL',
    outletLabel: 'Gazetta Sportiva',
    category: 'PLAYER_SPOTLIGHT',
    headline: 'Penampilan Bintang Lima {player} Bawa {club} Berjaya!',
    body: '{player} menjadi pusat perhatian lewat aksi gemilangnya saat {club} menghadapi {opponent} ({score}). Visi bermain dan ketajamannya membuat lawan tak berkutik.',
    consequenceNote: 'Nilai pasar {player} meningkat +€1,50 Juta dan moral skuad ikut terangkat.',
    trigger: { matchOutcome: 'WIN' },
    effect: { targetPlayerMarketValueDelta: 1.5, moraleDelta: 3, supporterMoodDelta: 2 },
  },
  {
    id: 'NWS_032',
    outlet: 'ANALIS_TAKTIK',
    outletLabel: 'Tactical Board Review',
    category: 'PLAYER_SPOTLIGHT',
    headline: 'Metronom Lini Tengah: {player} Kuasai Tempo Permainan {club}',
    body: 'Hampir setiap alur serangan {club} melewati kaki {player} dalam duel kontra {opponent}. Ketepatan operan dan ketenangannya menjaga kendali tim sepanjang laga.',
    consequenceNote: 'Reputasi dan nilai pasar {player} naik di bursa pemain.',
    trigger: { minMorale: 55 },
    effect: { targetPlayerMarketValueDelta: 1.0, moraleDelta: 2 },
  },
  {
    id: 'NWS_033',
    outlet: 'BULETIN_LIGA',
    outletLabel: 'Buletin Resmi Liga',
    category: 'PLAYER_SPOTLIGHT',
    headline: 'Aksi Penyelamatan Heroik Kiper {club} Gagalkan Peluang {opponent}',
    body: 'Refleks luar biasa di bawah mistar gawang menyelamatkan {club} dari kebobolan saat meladeni {opponent} ({score}). Penampilan kokoh ini menuai pujian luas.',
    consequenceNote: 'Ketenangan pertahanan meningkat dan suporter memberi apresiasi besar.',
    trigger: { requiresCleanSheet: true },
    effect: { moraleDelta: 3, supporterMoodDelta: 2 },
  },
  {
    id: 'NWS_034',
    outlet: 'KORAN_NASIONAL',
    outletLabel: 'Continental Football Daily',
    category: 'PLAYER_SPOTLIGHT',
    headline: 'Kepemimpinan {veteran} Jadi Jangkar Ketenangan Skuad {club}',
    body: 'Pengalaman matang {veteran} kembali terbukti vital menjaga fokus rekan-rekannya di momen penuh tekanan melawan {opponent}.',
    consequenceNote: 'Moral ruang ganti meningkat berkat teladan pemain senior.',
    trigger: { requiresVeteranPlayer: true },
    effect: { moraleDelta: 3, boardTrustDelta: 1 },
  },
  {
    id: 'NWS_035',
    outlet: 'SUARA_TRIBUN',
    outletLabel: 'Curva & Tribun',
    category: 'PLAYER_SPOTLIGHT',
    headline: 'Nyanyian Khusus Tribun Menggema untuk {player}',
    body: 'Suporter {club} terus mengelu-elukan nama {player} berkat dedikasi dan kerja keras tanpa lelah di setiap jengkal lapangan.',
    consequenceNote: 'Dukungan suporter dan semangat bertanding {player} berada pada puncak terbaik.',
    trigger: { minSupporterMood: 62 },
    effect: { supporterMoodDelta: 3, moraleDelta: 2, targetPlayerStaminaDelta: 2 },
  },
  {
    id: 'NWS_036',
    outlet: 'ANALIS_TAKTIK',
    outletLabel: 'Tactical Board Review',
    category: 'PLAYER_SPOTLIGHT',
    headline: 'Duet Sayap {club} Eksploitasi Ruang Terbuka {opponent}',
    body: 'Pergerakan melebar dan tusukan tajam ke kotak penalti membuat pertahanan {opponent} kewalahan membendung variasi serangan {club}.',
    consequenceNote: 'Kepercayaan diri pemain ofensif meningkat menjelang laga berikutnya.',
    trigger: { matchOutcome: 'WIN' },
    effect: { moraleDelta: 2, supporterMoodDelta: 2 },
  },
  {
    id: 'NWS_037',
    outlet: 'BULETIN_LIGA',
    outletLabel: 'Buletin Resmi Liga',
    category: 'PLAYER_SPOTLIGHT',
    headline: '{player} Masuk Radar Pemanggilan Tim Nasional Bulan Ini',
    body: 'Konsistensi performa {player} bersama {club} menarik perhatian staf pelatih tim nasional negaranya menjelang agenda internasional.',
    consequenceNote: 'Nilai pasar {player} naik +€1,20 Juta dan kebanggaan klub meningkat.',
    trigger: { minWeek: 8, minMorale: 60 },
    effect: { targetPlayerMarketValueDelta: 1.2, moraleDelta: 2, boardTrustDelta: 1 },
  },
  {
    id: 'NWS_038',
    outlet: 'KORAN_NASIONAL',
    outletLabel: 'Gazetta Sportiva',
    category: 'PLAYER_SPOTLIGHT',
    headline: 'Spesialis Laga Besar! {player} Kembali Jadi Pembeda {club}',
    body: 'Di saat pertandingan berjalan ketat melawan {opponent}, ketenangan {player} kembali menjadi faktor penentu bagi {club}.',
    consequenceNote: 'Nilai pasar {player} bertambah +€1,00 Juta dan moral tim melonjak.',
    trigger: { maxLeagueRank: 6, matchOutcome: 'WIN' },
    effect: { targetPlayerMarketValueDelta: 1.0, moraleDelta: 3 },
  },
  {
    id: 'NWS_039',
    outlet: 'ANALIS_TAKTIK',
    outletLabel: 'Tactical Board Review',
    category: 'PLAYER_SPOTLIGHT',
    headline: 'Statistik Intersep & Tekel Bersih Lini Belakang {club} Tertinggi Pekan Ini',
    body: 'Kedisiplinan membaca arah umpan lawan membuat kuartet bek {club} mematahkan puluhan serangan sebelum memasuki kotak penalti.',
    consequenceNote: 'Direksi memuji organisasi pertahanan yang dibangun staf pelatih.',
    trigger: { matchOutcome: 'WIN' },
    effect: { boardTrustDelta: 2, moraleDelta: 2 },
  },
  {
    id: 'NWS_040',
    outlet: 'SUARA_TRIBUN',
    outletLabel: 'Curva & Tribun',
    category: 'PLAYER_SPOTLIGHT',
    headline: 'Dampak Instan Pemain Pengganti Ubah Alur Laga {club}',
    body: 'Keputusan rotasi babak kedua membuahkan hasil manis setelah pemain pengganti {club} menyuntikkan energi segar dan kecepatan baru.',
    consequenceNote: 'Pemain pelapis semakin termotivasi memberikan kontribusi maksimal.',
    trigger: { matchOutcome: 'WIN', minWeek: 5 },
    effect: { moraleDelta: 3, supporterMoodDelta: 1 },
  },
  {
    id: 'NWS_041',
    outlet: 'KORAN_NASIONAL',
    outletLabel: 'Continental Football Daily',
    category: 'PLAYER_SPOTLIGHT',
    headline: 'Penjualan Jersey {player} Pimpin Statistik Toko Resmi {club}',
    body: 'Aksi memukau di lapangan membuat seragam bernomor punggung {player} paling diburu suporter {club} bulan ini.',
    consequenceNote: 'Kas komersial klub bertambah +€0,45 Juta dari penjualan merchandise.',
    trigger: { minSupporterMood: 65, minWeek: 10 },
    effect: { cashDeltaMillions: 0.45, supporterMoodDelta: 2 },
  },
  {
    id: 'NWS_042',
    outlet: 'BULETIN_LIGA',
    outletLabel: 'Buletin Resmi Liga',
    category: 'PLAYER_SPOTLIGHT',
    headline: 'Koneksi Timnas di Skuad {club} Hasilkan Kombinasi Gol Indah',
    body: 'Pemahaman naluriah antar-pemain senegara di {club} kembali terlihat jelas lewat umpan satu-dua cepat yang membelah pertahanan {opponent}.',
    consequenceNote: 'Kekompakan tim dan antusiasme publik meningkat.',
    trigger: { matchOutcome: 'WIN' },
    effect: { moraleDelta: 2, supporterMoodDelta: 2 },
  },
  {
    id: 'NWS_043',
    outlet: 'ANALIS_TAKTIK',
    outletLabel: 'Tactical Board Review',
    category: 'PLAYER_SPOTLIGHT',
    headline: 'Daya Jelajah Tanpa Lelah Gelandang {club} Jadi Kunci Pressing',
    body: 'Catatan jarak tempuh dan intensitas perebutan bola lini tengah {club} membuat {opponent} kesulitan mengembangkan permainan.',
    consequenceNote: 'Staf kebugaran memuji kondisi fisik prima para pemain inti.',
    trigger: { minMorale: 60 },
    effect: { moraleDelta: 2, boardTrustDelta: 1 },
  },
  {
    id: 'NWS_044',
    outlet: 'KORAN_NASIONAL',
    outletLabel: 'Gazetta Sportiva',
    category: 'PLAYER_SPOTLIGHT',
    headline: 'Eksekusi Bola Mati Mematikan {player} Buat Kiper Lawan Terpaku',
    body: 'Akurasi lengkungan bola mati {player} kembali menjadi senjata rahasia {club} memecah kebuntuan pertandingan.',
    consequenceNote: 'Nilai pasar {player} naik +€0,90 Juta dan kepercayaan diri tim terjaga.',
    trigger: { matchOutcome: 'WIN' },
    effect: { targetPlayerMarketValueDelta: 0.9, moraleDelta: 2 },
  },
  {
    id: 'NWS_045',
    outlet: 'SUARA_TRIBUN',
    outletLabel: 'Curva & Tribun',
    category: 'PLAYER_SPOTLIGHT',
    headline: 'Komitmen Penuh {player} Raih Simpati Luas Penggemar {club}',
    body: 'Sikap profesional {player} di dalam dan luar lapangan menjadikannya panutan baru di ruang ganti {club}.',
    consequenceNote: 'Moral skuad dan keharmonisan tim bertambah.',
    trigger: { minMorale: 68 },
    effect: { moraleDelta: 3, supporterMoodDelta: 2 },
  },

  // ==========================================================================
  // D. TIM CADANGAN, PROMOSI TALENTA MUDA, & AKADEMI (NWS_046 - NWS_058)
  // ==========================================================================
  {
    id: 'NWS_046',
    outlet: 'BULETIN_LIGA',
    outletLabel: 'Buletin Resmi Liga',
    category: 'RESERVE_YOUTH',
    headline: 'Permata Baru {club}: {youth} Bersinar di Liga Cadangan',
    body: 'Penampilan matang {youth} bersama Tim Cadangan {club} mencuri perhatian pengamat bakat muda. Ketenangan dan kontrol bolanya dinilai siap menembus Skuad Utama.',
    consequenceNote: 'Nilai pasar {youth} naik +€1,00 Juta dan direksi mengapresiasi pembinaan klub.',
    trigger: { requiresYoungReservePlayer: true, minWeek: 6 },
    effect: { targetPlayerMarketValueDelta: 1.0, boardTrustDelta: 2, supporterMoodDelta: 2 },
  },
  {
    id: 'NWS_047',
    outlet: 'ANALIS_TAKTIK',
    outletLabel: 'Tactical Board Review',
    category: 'RESERVE_YOUTH',
    headline: 'Keselarasan Taktik Tim Cadangan {club} Permudah Promosi Pemain',
    body: 'Penerapan pola permainan yang seragam antara Skuad Utama dan Tim Cadangan membuat para pemain muda {club} cepat beradaptasi saat diberi kesempatan.',
    consequenceNote: 'Kepercayaan direksi terhadap proyek jangka panjang klub meningkat.',
    trigger: { requiresYoungReservePlayer: true, minWeek: 10 },
    effect: { boardTrustDelta: 3, moraleDelta: 1 },
  },
  {
    id: 'NWS_048',
    outlet: 'KORAN_NASIONAL',
    outletLabel: 'Gazetta Sportiva',
    category: 'RESERVE_YOUTH',
    headline: 'Investasi Masa Depan: Tim Cadangan {club} Tampil Impresif Pekan Ini',
    body: 'Generasi muda {club} memperagakan permainan agresif dan terorganisasi di kompetisi Liga Cadangan. Jalur pembinaan klub dinilai berada di trek yang tepat.',
    consequenceNote: 'Suporter bangga melihat regenerasi talenta muda klub.',
    trigger: { requiresYoungReservePlayer: true, minWeek: 8 },
    effect: { supporterMoodDelta: 3, boardTrustDelta: 2 },
  },
  {
    id: 'NWS_049',
    outlet: 'SUARA_TRIBUN',
    outletLabel: 'Curva & Tribun',
    category: 'RESERVE_YOUTH',
    headline: 'Tribun Antusias Sambut Potensi Promosi {youth} ke Skuad Utama',
    body: 'Para pendukung {club} menyuarakan dukungan penuh agar talenta muda seperti {youth} terus mendapat kesempatan berkembang bersama tim senior.',
    consequenceNote: 'Antusiasme tribun meningkat dan {youth} mendapat suntikan kepercayaan diri.',
    trigger: { requiresYoungReservePlayer: true, minSupporterMood: 55 },
    effect: { supporterMoodDelta: 3, moraleDelta: 2 },
  },
  {
    id: 'NWS_050',
    outlet: 'BULETIN_LIGA',
    outletLabel: 'Buletin Resmi Liga',
    category: 'RESERVE_YOUTH',
    headline: 'Liga Cadangan Terbukti Jaga Kebugaran Seluruh Kedalaman Skuad {club}',
    body: 'Kompetisi reguler Tim Cadangan memastikan para pemain muda dan pelapis {club} selalu memiliki ritme pertandingan optimal sepanjang musim.',
    consequenceNote: 'Kesiapan rotasi skuad diapresiasi staf manajemen.',
    trigger: { requiresYoungReservePlayer: true, minWeek: 12 },
    effect: { boardTrustDelta: 2, moraleDelta: 1 },
  },
  {
    id: 'NWS_051',
    outlet: 'ANALIS_TAKTIK',
    outletLabel: 'Tactical Board Review',
    category: 'RESERVE_YOUTH',
    headline: 'Bimbingan Pemain Senior Percepat Kematangan {youth}',
    body: 'Kehadiran sosok berpengalaman seperti {veteran} di sesi latihan membantu {youth} memahami pengambilan keputusan di level profesional.',
    consequenceNote: 'Harmoni antargenerasi memperkuat ruang ganti dan nilai pasar {youth}.',
    trigger: { requiresYoungReservePlayer: true, requiresVeteranPlayer: true },
    effect: { targetPlayerMarketValueDelta: 0.7, moraleDelta: 2 },
  },
  {
    id: 'NWS_052',
    outlet: 'KORAN_NASIONAL',
    outletLabel: 'Continental Football Daily',
    category: 'RESERVE_YOUTH',
    headline: 'Pemandu Bakat Eropa Pantau Perkembangan Talenta U-21 {club}',
    body: 'Statistik apik para pemain muda {club} di Liga Cadangan mulai menarik perhatian pengamat sepak bola internasional.',
    consequenceNote: 'Nilai pasar prospek muda klub meningkat +€0,90 Juta.',
    trigger: { requiresYoungReservePlayer: true, minWeek: 16 },
    effect: { targetPlayerMarketValueDelta: 0.9, boardTrustDelta: 1 },
  },
  {
    id: 'NWS_053',
    outlet: 'BULETIN_LIGA',
    outletLabel: 'Buletin Resmi Liga',
    category: 'RESERVE_YOUTH',
    headline: 'Produktivitas Gol Lini Depan Tim Cadangan {club} Jadi Sorotan',
    body: 'Variasi serangan cepat membuat Tim Cadangan {club} menjadi salah satu tim tersubur di Liga Cadangan bulan ini.',
    consequenceNote: 'Semangat para pemain muda di Tim Cadangan melonjak.',
    trigger: { requiresYoungReservePlayer: true, minWeek: 14 },
    effect: { moraleDelta: 2, supporterMoodDelta: 1 },
  },
  {
    id: 'NWS_054',
    outlet: 'ANALIS_TAKTIK',
    outletLabel: 'Tactical Board Review',
    category: 'RESERVE_YOUTH',
    headline: 'Disiplin Bertahan Tim Cadangan {club} Tuai Pujian Staf Kepelatihan',
    body: 'Tidak hanya tajam menyerang, para pemain muda {club} juga menunjukkan kedisiplinan tinggi saat melakukan transisi bertahan.',
    consequenceNote: 'Kepercayaan direksi terhadap program pembinaan klub bertambah.',
    trigger: { requiresYoungReservePlayer: true, minWeek: 18 },
    effect: { boardTrustDelta: 2 },
  },
  {
    id: 'NWS_055',
    outlet: 'KORAN_NASIONAL',
    outletLabel: 'Gazetta Sportiva',
    category: 'RESERVE_YOUTH',
    headline: 'Kebijakan Promosi Berjenjang {club} Jadi Model Klub Modern',
    body: 'Kemampuan {club} menjaga keseimbangan antara bintang utama dan lulusan Tim Cadangan dinilai sangat sehat bagi masa depan klub.',
    consequenceNote: 'Direksi dan suporter sama-sama mendukung arah pengembangan skuad.',
    trigger: { requiresYoungReservePlayer: true, requiresUnderSalaryCap: true },
    effect: { boardTrustDelta: 3, supporterMoodDelta: 2 },
  },
  {
    id: 'NWS_056',
    outlet: 'SUARA_TRIBUN',
    outletLabel: 'Curva & Tribun',
    category: 'RESERVE_YOUTH',
    headline: 'Lulusan Binaan Klub Bawa Kebanggaan Tersendiri bagi Publik {club}',
    body: 'Suporter menilai pemain yang tumbuh dari Tim Cadangan {club} memiliki ikatan emosional lebih kuat saat membela lambang klub.',
    consequenceNote: 'Antusiasme suporter dan moral ruang ganti terangkat.',
    trigger: { requiresYoungReservePlayer: true },
    effect: { supporterMoodDelta: 2, moraleDelta: 2 },
  },
  {
    id: 'NWS_057',
    outlet: 'BULETIN_LIGA',
    outletLabel: 'Buletin Resmi Liga',
    category: 'RESERVE_YOUTH',
    headline: 'Evaluasi Tengah Musim: Skuad Muda {club} Lampaui Target Perkembangan',
    body: 'Laporan perkembangan paruh musim mencatat peningkatan signifikan pada atribut teknik dan fisik mayoritas pemain muda {club}.',
    consequenceNote: 'Nilai pasar talenta muda bertambah dan direksi puas.',
    trigger: { requiresYoungReservePlayer: true, minWeek: 24, maxWeek: 30 },
    effect: { targetPlayerMarketValueDelta: 0.8, boardTrustDelta: 2 },
  },
  {
    id: 'NWS_058',
    outlet: 'ANALIS_TAKTIK',
    outletLabel: 'Tactical Board Review',
    category: 'RESERVE_YOUTH',
    headline: 'Kedalaman Bangku Cadangan {club} Terjaga Berkat Rotasi Muda',
    body: 'Kesiapan pemain U-21 menopang Skuad Utama membantu {coach} menjaga kebugaran tim di fase jadwal padat.',
    consequenceNote: 'Moral tim terjaga dengan persaingan posisi yang sehat.',
    trigger: { requiresYoungReservePlayer: true, minWeek: 20 },
    effect: { moraleDelta: 2, boardTrustDelta: 1 },
  },

  // ==========================================================================
  // E. BURSA TRANSFER, RUMOR PASAR, KONTRAK, & BATAS GAJI (NWS_059 - NWS_073)
  // ==========================================================================
  {
    id: 'NWS_059',
    outlet: 'BURSA_TRANSFER',
    outletLabel: 'Mercato Insider',
    category: 'TRANSFER_CONTRACT',
    headline: 'Bursa Transfer Dibuka! {club} Siapkan Langkah Strategis Skuad',
    body: 'Dengan dibukanya jendela pendaftaran pemain, manajemen {club} memantau peluang rekrutan bebas transfer maupun pertukaran pemain untuk menambal celah skuad.',
    consequenceNote: 'Antusiasme suporter meningkat menantikan pergerakan tim di bursa.',
    trigger: { requiresTransferWindowOpen: true },
    effect: { supporterMoodDelta: 3, moraleDelta: 1 },
  },
  {
    id: 'NWS_060',
    outlet: 'BURSA_TRANSFER',
    outletLabel: 'Mercato Insider',
    category: 'TRANSFER_CONTRACT',
    headline: 'Disiplin Batas Gaji €85,0 Juta {club} Dipuji Analis Keuangan',
    body: 'Di tengah persaingan liga yang ketat, {club} mampu menjaga total belanja gaji Skuad Utama tetap berada di bawah ambang pajak kemewahan.',
    consequenceNote: 'Direksi sangat menghargai ketertiban struktur gaji klub.',
    trigger: { requiresUnderSalaryCap: true, minWeek: 10 },
    effect: { boardTrustDelta: 3, cashDeltaMillions: 0.40 },
  },
  {
    id: 'NWS_061',
    outlet: 'BURSA_TRANSFER',
    outletLabel: 'Mercato Insider',
    category: 'TRANSFER_CONTRACT',
    headline: 'Beban Gaji {club} Masuk Zona Pajak Kemewahan Liga',
    body: 'Laporan finansial mencatat total gaji Skuad Utama {club} melampaui batas €85,0 Juta sehingga berpotensi memicu potongan pajak akhir musim.',
    consequenceNote: 'Direksi mengingatkan perlunya efisiensi kontrak di jendela berikutnya.',
    trigger: { requiresOverSalaryCap: true },
    effect: { boardTrustDelta: -3 },
  },
  {
    id: 'NWS_062',
    outlet: 'BURSA_TRANSFER',
    outletLabel: 'Mercato Insider',
    category: 'TRANSFER_CONTRACT',
    headline: 'Klub-Klub Papan Atas Pantau Situasi Kontrak {player}',
    body: 'Performa impresif {player} bersama {club} mengundang ketertarikan sejumlah klub Eropa. Suporter berharap manajemen segera mengamankan masa depannya.',
    consequenceNote: 'Nilai pasar {player} meningkat +€1,30 Juta di bursa transfer.',
    trigger: { minWeek: 14, minMorale: 62 },
    effect: { targetPlayerMarketValueDelta: 1.3, supporterMoodDelta: 1 },
  },
  {
    id: 'NWS_063',
    outlet: 'KORAN_NASIONAL',
    outletLabel: 'Gazetta Sportiva',
    category: 'TRANSFER_CONTRACT',
    headline: 'Strategi Perekrutan Bebas Transfer {club} Dinilai Cerdas dan Efisien',
    body: 'Memanfaatkan pasar pemain bebas transfer tanpa biaya tebusan memungkinkan {club} menjaga likuiditas kas sekaligus memperkuat kedalaman tim.',
    consequenceNote: 'Kepercayaan direksi terhadap kebijakan transfer meningkat.',
    trigger: { requiresTransferWindowOpen: true, requiresUnderSalaryCap: true },
    effect: { boardTrustDelta: 3, moraleDelta: 1 },
  },
  {
    id: 'NWS_064',
    outlet: 'BURSA_TRANSFER',
    outletLabel: 'Mercato Insider',
    category: 'TRANSFER_CONTRACT',
    headline: 'Skema Pertukaran Pemain Jadi Opsi Favorit di Bursa Musim Ini',
    body: 'Aturan bursa transfer mendorong banyak klub menempuh kesepakatan barter pemain yang adil demi menyegarkan komposisi tanpa membebani kas.',
    consequenceNote: 'Staf manajemen siap memfasilitasi negosiasi pertukaran yang menguntungkan.',
    trigger: { requiresTransferWindowOpen: true },
    effect: { boardTrustDelta: 1, supporterMoodDelta: 2 },
  },
  {
    id: 'NWS_065',
    outlet: 'KORAN_NASIONAL',
    outletLabel: 'Continental Football Daily',
    category: 'TRANSFER_CONTRACT',
    headline: 'Stabilitas Skuad {club} Jadi Kunci Kekompakan Permainan',
    body: 'Keputusan mempertahankan inti pemain yang sudah saling memahami peran membuat aliran bola {club} terlihat jauh lebih padu dibanding rival yang merombak total tim.',
    consequenceNote: 'Moral dan kekompakan ruang ganti semakin solid.',
    trigger: { minMorale: 70, minWeek: 12 },
    effect: { moraleDelta: 3, boardTrustDelta: 1 },
  },
  {
    id: 'NWS_066',
    outlet: 'BURSA_TRANSFER',
    outletLabel: 'Mercato Insider',
    category: 'TRANSFER_CONTRACT',
    headline: 'Pekan Penentuan Bursa Transfer: Tim Pemandu Bakat Bekerja Lembur',
    body: 'Menjelang penutupan periode transfer, ruang negosiasi {club} sibuk meninjau keseimbangan 25 pemain Skuad Utama dan Tim Cadangan.',
    consequenceNote: 'Suporter menantikan kejutan manis sebelum jendela transfer ditutup.',
    trigger: { requiresTransferWindowOpen: true, minWeek: 6 },
    effect: { supporterMoodDelta: 2 },
  },
  {
    id: 'NWS_067',
    outlet: 'BULETIN_LIGA',
    outletLabel: 'Buletin Resmi Liga',
    category: 'TRANSFER_CONTRACT',
    headline: 'Daftar Registrasi Skuad {club} Dinyatakan Memenuhi Regulasi Liga',
    body: 'Otoritas kompetisi mengonfirmasi bahwa komposisi registrasi pemain Skuad Utama dan Tim Cadangan {club} telah sesuai ketentuan musim ini.',
    consequenceNote: 'Administrasi klub berjalan lancar tanpa kendala regulasi.',
    trigger: { minWeek: 5, maxWeek: 10 },
    effect: { boardTrustDelta: 2 },
  },
  {
    id: 'NWS_068',
    outlet: 'BURSA_TRANSFER',
    outletLabel: 'Mercato Insider',
    category: 'TRANSFER_CONTRACT',
    headline: 'Agen {player} Puji Lingkungan Kompetitif di {club}',
    body: 'Perwakilan {player} menyatakan kliennya sangat menikmati perkembangan karier dan proyek taktik di bawah arahan {coach}.',
    consequenceNote: 'Suasana ruang ganti positif dan negosiasi kontrak ke depan lebih kondusif.',
    trigger: { minMorale: 72 },
    effect: { moraleDelta: 2, supporterMoodDelta: 2 },
  },
  {
    id: 'NWS_069',
    outlet: 'ANALIS_TAKTIK',
    outletLabel: 'Tactical Board Review',
    category: 'TRANSFER_CONTRACT',
    headline: 'Keseimbangan Usia Skuad {club} Ideal untuk Kompetisi Panjang',
    body: 'Perpaduan pemain senior berpengalaman, bintang usia emas, dan talenta muda U-21 memberi {club} fleksibilitas menghadapi berbagai tipe lawan.',
    consequenceNote: 'Direksi mengapresiasi perencanaan komposisi skuad.',
    trigger: { minWeek: 15 },
    effect: { boardTrustDelta: 2, moraleDelta: 1 },
  },
  {
    id: 'NWS_070',
    outlet: 'BURSA_TRANSFER',
    outletLabel: 'Mercato Insider',
    category: 'TRANSFER_CONTRACT',
    headline: 'Valuasi Total Skuad {club} Meningkat Seiring Performa Liga',
    body: 'Laporan pasar sepak bola mencatat kenaikan nilai aset pemain {club} berkat performa konsisten di kompetisi resmi.',
    consequenceNote: 'Posisi tawar klub di bursa transfer semakin kuat.',
    trigger: { maxLeagueRank: 8, minWeek: 18 },
    effect: { boardTrustDelta: 2, targetPlayerMarketValueDelta: 0.7 },
  },
  {
    id: 'NWS_071',
    outlet: 'SUARA_TRIBUN',
    outletLabel: 'Curva & Tribun',
    category: 'TRANSFER_CONTRACT',
    headline: 'Suporter Apresiasi Kebijakan Klub Pertahankan Pilar Utama',
    body: 'Keputusan {club} menolak melepas pemain kunci ke pesaing langsung mendapat sambutan hangat dari seluruh basis penggemar.',
    consequenceNote: 'Dukungan suporter dan loyalitas pemain menguat.',
    trigger: { minSupporterMood: 65, minWeek: 20 },
    effect: { supporterMoodDelta: 3, moraleDelta: 2 },
  },
  {
    id: 'NWS_072',
    outlet: 'BURSA_TRANSFER',
    outletLabel: 'Mercato Insider',
    category: 'TRANSFER_CONTRACT',
    headline: 'Bursa Transfer Ditutup: {club} Fokus Penuh ke Lapangan Hijau',
    body: 'Dengan berakhirnya jendela pendaftaran pemain, seluruh elemen {club} kini mengalihkan konsentrasi 100% pada perburuan poin di liga.',
    consequenceNote: 'Ketenangan ruang ganti kembali pulih tanpa gangguan rumor transfer.',
    trigger: { minWeek: 9, maxWeek: 11 },
    effect: { moraleDelta: 3, boardTrustDelta: 1 },
  },
  {
    id: 'NWS_073',
    outlet: 'KORAN_NASIONAL',
    outletLabel: 'Gazetta Sportiva',
    category: 'TRANSFER_CONTRACT',
    headline: 'Manajemen Kontrak Proaktif {club} Hindarkan Krisis Pemain Habis Kontrak',
    body: 'Langkah sigap manajemen memperbarui masa bakti pemain inti lebih dini dinilai mencegah potensi kerugian finansial klub.',
    consequenceNote: 'Kepercayaan direksi terhadap tata kelola skuad meningkat.',
    trigger: { minBoardTrust: 65, minWeek: 22 },
    effect: { boardTrustDelta: 2, moraleDelta: 1 },
  },

  // ==========================================================================
  // F. DIREKSI KLUB, KEUANGAN, SPONSOR, & KEBIJAKAN PRESIDEN (NWS_074 - NWS_086)
  // ==========================================================================
  {
    id: 'NWS_074',
    outlet: 'BULETIN_LIGA',
    outletLabel: 'Buletin Resmi Liga',
    category: 'BOARD_FINANCE',
    headline: 'Presiden {club} Nyatakan Dukungan Penuh untuk Proyek {coach}',
    body: 'Dalam wawancara resmi pekan ini, Presiden Klub memuji etos kerja dan arah perkembangan taktik yang dibangun {coach} bersama skuad {club}.',
    consequenceNote: 'Kepercayaan direksi dan stabilitas ruang ganti menguat signifikan.',
    trigger: { minBoardTrust: 68 },
    effect: { boardTrustDelta: 3, moraleDelta: 2 },
  },
  {
    id: 'NWS_075',
    outlet: 'KORAN_NASIONAL',
    outletLabel: 'Continental Football Daily',
    category: 'BOARD_FINANCE',
    headline: 'Pemasukan Komersial {club} Tumbuh Pesat Berkat Performa Atraktif',
    body: 'Gaya bermain menghibur yang diperagakan {club} menarik minat mitra komersial dan meningkatkan pendapatan hari pertandingan.',
    consequenceNote: 'Kas klub bertambah +€0,90 Juta dari pendapatan komersial.',
    trigger: { maxLeagueRank: 6, minWeek: 12 },
    effect: { cashDeltaMillions: 0.90, boardTrustDelta: 2 },
  },
  {
    id: 'NWS_076',
    outlet: 'BULETIN_LIGA',
    outletLabel: 'Buletin Resmi Liga',
    category: 'BOARD_FINANCE',
    headline: 'Laporan Keuangan Kuartal: {club} Catat Neraca Positif',
    body: 'Pengendalian gaji dan optimalisasi pendapatan stadion membuat {club} mencatatkan laporan keuangan yang sehat dan berkelanjutan.',
    consequenceNote: 'Kas klub bertambah +€0,75 Juta dan kepercayaan direksi naik.',
    trigger: { requiresUnderSalaryCap: true, minWeek: 16 },
    effect: { cashDeltaMillions: 0.75, boardTrustDelta: 3 },
  },
  {
    id: 'NWS_077',
    outlet: 'KORAN_NASIONAL',
    outletLabel: 'Gazetta Sportiva',
    category: 'BOARD_FINANCE',
    headline: 'Mitra Sponsor Utama Perpanjang Komitmen Bersama {club}',
    body: 'Kepuasan terhadap eksposur media dan prestasi tim mendorong sponsor utama memperpanjang kerja sama komersial dengan {club}.',
    consequenceNote: 'Suntikan dana segar +€1,10 Juta masuk ke kas klub.',
    trigger: { minBoardTrust: 62, minWeek: 20 },
    effect: { cashDeltaMillions: 1.10, boardTrustDelta: 2 },
  },
  {
    id: 'NWS_078',
    outlet: 'BULETIN_LIGA',
    outletLabel: 'Buletin Resmi Liga',
    category: 'BOARD_FINANCE',
    headline: 'Fasilitas Pusat Latihan {club} Mendapat Sertifikasi Standar Eropa',
    body: 'Pemeliharaan berkala pada fasilitas medis dan pemulihan kebugaran membuat kompleks latihan {club} mendapat penilaian tinggi.',
    consequenceNote: 'Kebugaran pemain terbantu oleh fasilitas pemulihan yang prima.',
    trigger: { minWeek: 14 },
    effect: { boardTrustDelta: 2, targetPlayerStaminaDelta: 3 },
  },
  {
    id: 'NWS_079',
    outlet: 'KORAN_NASIONAL',
    outletLabel: 'Continental Football Daily',
    category: 'BOARD_FINANCE',
    headline: 'Direksi {club} Tetapkan Target Finis Papan Atas Musim Ini',
    body: 'Melihat potensi skuad yang ada, jajaran pimpinan {club} optimistis tim mampu bersaing memperebutkan tiket kompetisi tertinggi.',
    consequenceNote: 'Motivasi skuad terpacu memenuhi target ambisius manajemen.',
    trigger: { maxLeagueRank: 8, minWeek: 10 },
    effect: { moraleDelta: 2, boardTrustDelta: 1 },
  },
  {
    id: 'NWS_080',
    outlet: 'BULETIN_LIGA',
    outletLabel: 'Buletin Resmi Liga',
    category: 'BOARD_FINANCE',
    headline: 'Lonjakan Penjualan Tiket Musiman Perkuat Kas Operasional {club}',
    body: 'Kepercayaan publik terhadap perjalanan tim musim ini tercermin dari tingginya tingkat pembaruan tiket musiman {club}.',
    consequenceNote: 'Pemasukan tiket menambah saldo kas klub +€0,80 Juta.',
    trigger: { minSupporterMood: 68, minWeek: 8 },
    effect: { cashDeltaMillions: 0.80, supporterMoodDelta: 2 },
  },
  {
    id: 'NWS_081',
    outlet: 'KORAN_NASIONAL',
    outletLabel: 'Gazetta Sportiva',
    category: 'BOARD_FINANCE',
    headline: 'Direksi {club} Minta Evaluasi Menyeluruh Setelah Tren Posisi Turun',
    body: 'Sumber internal menyebutkan jajaran pimpinan {club} menginginkan perbaikan hasil segera agar target klasemen musim ini tidak menjauh.',
    consequenceNote: 'Tekanan dari ruang direksi meningkat menjelang pertandingan berikutnya.',
    trigger: { maxBoardTrust: 52, minWeek: 12 },
    effect: { boardTrustDelta: -2, moraleDelta: -1 },
  },
  {
    id: 'NWS_082',
    outlet: 'BULETIN_LIGA',
    outletLabel: 'Buletin Resmi Liga',
    category: 'BOARD_FINANCE',
    headline: 'Program Komunitas Sosial {club} Raih Penghargaan Federasi',
    body: 'Keterlibatan aktif pemain dan manajemen {club} dalam kegiatan pembinaan olahraga lokal mendapat penghargaan resmi.',
    consequenceNote: 'Citra klub meningkat dan dukungan publik menguat.',
    trigger: { minWeek: 18 },
    effect: { supporterMoodDelta: 3, boardTrustDelta: 2 },
  },
  {
    id: 'NWS_083',
    outlet: 'KORAN_NASIONAL',
    outletLabel: 'Continental Football Daily',
    category: 'BOARD_FINANCE',
    headline: 'Bonus Hak Siar Televisi Mengalir ke Kas {club}',
    body: 'Tingginya rating siaran laga-laga {club} memberikan pemasukan tambahan signifikan bagi kas klub pada paruh musim.',
    consequenceNote: 'Kas klub bertambah +€0,95 Juta.',
    trigger: { minWeek: 24 },
    effect: { cashDeltaMillions: 0.95 },
  },
  {
    id: 'NWS_084',
    outlet: 'BULETIN_LIGA',
    outletLabel: 'Buletin Resmi Liga',
    category: 'BOARD_FINANCE',
    headline: 'Model Bisnis Berkelanjutan {club} Jadi Sorotan Seminar Olahraga',
    body: 'Kombinasi pembinaan Tim Cadangan, disiplin batas gaji, dan dukungan tribun menjadikan {club} contoh manajemen klub modern.',
    consequenceNote: 'Kepercayaan direksi dan nilai komersial klub meningkat.',
    trigger: { requiresUnderSalaryCap: true, minBoardTrust: 65 },
    effect: { boardTrustDelta: 3, cashDeltaMillions: 0.50 },
  },
  {
    id: 'NWS_085',
    outlet: 'KORAN_NASIONAL',
    outletLabel: 'Gazetta Sportiva',
    category: 'BOARD_FINANCE',
    headline: 'Insentif Khusus Menanti Skuad {club} Jika Amankan Posisi 4 Besar',
    body: 'Manajemen klub menyiapkan skema penghargaan internal apabila {club} berhasil menuntaskan musim di zona empat besar klasemen.',
    consequenceNote: 'Semangat juang ruang ganti bertambah menjelang pekan-pekan penentuan.',
    trigger: { maxLeagueRank: 6, minWeek: 26 },
    effect: { moraleDelta: 3, boardTrustDelta: 1 },
  },
  {
    id: 'NWS_086',
    outlet: 'BULETIN_LIGA',
    outletLabel: 'Buletin Resmi Liga',
    category: 'BOARD_FINANCE',
    headline: 'Stabilitas Manajemen {club} Jadi Faktor Kunci Konsistensi Tim',
    body: 'Sinergi erat antara Presiden Klub dan {coach} menciptakan lingkungan kerja kondusif bagi seluruh pemain.',
    consequenceNote: 'Moral tim dan kepercayaan direksi tetap terjaga di level tinggi.',
    trigger: { minBoardTrust: 72, minMorale: 70 },
    effect: { moraleDelta: 2, boardTrustDelta: 2 },
  },

  // ==========================================================================
  // G. SUARA TRIBUN, SUPORTER, ATMOSFER STADION, & LAGA DERBI (NWS_087 - NWS_100)
  // ==========================================================================
  {
    id: 'NWS_087',
    outlet: 'SUARA_TRIBUN',
    outletLabel: 'Curva & Tribun',
    category: 'SUPPORTER_DERBY',
    headline: 'Atmosfer Magis Stadion! Tribun {club} Terisi Penuh Tanpa Celah',
    body: 'Puluhan ribu suporter menciptakan gelombang suara luar biasa sejak pemanasan hingga peluit akhir. Stadion kandang {club} benar-benar menjadi benteng angker bagi lawan.',
    consequenceNote: 'Keuntungan kandang meningkat dan kas tiket bertambah +€0,60 Juta.',
    trigger: { minSupporterMood: 70, minWeek: 6 },
    effect: { supporterMoodDelta: 3, moraleDelta: 2, cashDeltaMillions: 0.60 },
  },
  {
    id: 'NWS_088',
    outlet: 'SUARA_TRIBUN',
    outletLabel: 'Curva & Tribun',
    category: 'SUPPORTER_DERBY',
    headline: 'Koreografi Spektakuler Ultras {club} Viral di Dunia Sepak Bola',
    body: 'Spanduk raksasa dan koreografi warna klub yang dibentangkan suporter {club} sebelum sepak mula mendapat pujian dari penggemar sepak bola internasional.',
    consequenceNote: 'Kebanggaan pemain dan antusiasme publik berada di titik tertinggi.',
    trigger: { minSupporterMood: 75 },
    effect: { supporterMoodDelta: 4, moraleDelta: 3 },
  },
  {
    id: 'NWS_089',
    outlet: 'SUARA_TRIBUN',
    outletLabel: 'Curva & Tribun',
    category: 'SUPPORTER_DERBY',
    headline: 'Pasukan Tandang {club} Bungkam Sorakan Tuan Rumah',
    body: 'Meski bermain di kandang lawan, nyanyian ribuan pendukung tandang {club} terdengar lantang sepanjang pertandingan dan memberi energi ekstra bagi pemain.',
    consequenceNote: 'Moral skuad meningkat berkat dukungan tanpa kenal lelah di laga tandang.',
    trigger: { matchOutcome: 'WIN', minSupporterMood: 60 },
    effect: { moraleDelta: 3, supporterMoodDelta: 3 },
  },
  {
    id: 'NWS_090',
    outlet: 'KORAN_NASIONAL',
    outletLabel: 'Gazetta Sportiva',
    category: 'SUPPORTER_DERBY',
    headline: 'Tensi Memanas Menjelang Duel Gengsi Papan Atas {club}',
    body: 'Seluruh kota membicarakan pertandingan besar akhir pekan ini. Suporter {club} menyerukan dukungan penuh agar tim tampil garang sejak detik pertama.',
    consequenceNote: 'Adrenalin dan fokus skuad meningkat menyambut laga krusial.',
    trigger: { maxLeagueRank: 5, minWeek: 12 },
    effect: { moraleDelta: 2, supporterMoodDelta: 2 },
  },
  {
    id: 'NWS_091',
    outlet: 'SUARA_TRIBUN',
    outletLabel: 'Curva & Tribun',
    category: 'SUPPORTER_DERBY',
    headline: 'Tribun {club} Beri Standing Ovation untuk Kerja Keras Skuad',
    body: 'Semangat pantang menyerah mengejar setiap bola membuat seluruh penonton berdiri memberi tepuk tangan penghormatan kepada para pemain {club}.',
    consequenceNote: 'Ikatan harmonis antara tribun dan pemain semakin kokoh.',
    trigger: { matchOutcome: 'WIN' },
    effect: { supporterMoodDelta: 3, moraleDelta: 2 },
  },
  {
    id: 'NWS_092',
    outlet: 'SUARA_TRIBUN',
    outletLabel: 'Curva & Tribun',
    category: 'SUPPORTER_DERBY',
    headline: 'Sebagian Kursi Tribun Kosong Akibat Keresahan Suporter {club}',
    body: 'Penurunan performa belakangan ini membuat antusiasme penonton sedikit surut. Perwakilan suporter berharap tim segera menunjukkan perubahan nyata di lapangan.',
    consequenceNote: 'Antusiasme suporter dan pemasukan tiket sedikit berkurang hingga tren membaik.',
    trigger: { maxSupporterMood: 48 },
    effect: { supporterMoodDelta: -2, cashDeltaMillions: -0.25 },
  },
  {
    id: 'NWS_093',
    outlet: 'KORAN_NASIONAL',
    outletLabel: 'Continental Football Daily',
    category: 'SUPPORTER_DERBY',
    headline: 'Benteng Menit Akhir: Gol Telat {club} Picu Ledakan Kegembiraan',
    body: 'Gol di penghujung laga kembali membuktikan betapa kuatnya dorongan mental dari tribun stadion {club} pada 15 menit terakhir pertandingan.',
    consequenceNote: 'Moral skuad dan antusiasme penonton melonjak drastis.',
    trigger: { matchOutcome: 'WIN', minWeek: 7 },
    effect: { moraleDelta: 3, supporterMoodDelta: 4 },
  },
  {
    id: 'NWS_094',
    outlet: 'SUARA_TRIBUN',
    outletLabel: 'Curva & Tribun',
    category: 'SUPPORTER_DERBY',
    headline: 'Generasi Muda Suporter Padati Tribun Keluarga Stadion {club}',
    body: 'Atmosfer ramah dan permainan menarik membuat semakin banyak keluarga muda hadir menyaksikan langsung pertandingan kandang {club}.',
    consequenceNote: 'Pemasukan tiket dan merchandise bertambah +€0,50 Juta.',
    trigger: { minSupporterMood: 64, minWeek: 10 },
    effect: { cashDeltaMillions: 0.50, supporterMoodDelta: 2 },
  },
  {
    id: 'NWS_095',
    outlet: 'ANALIS_TAKTIK',
    outletLabel: 'Tactical Board Review',
    category: 'SUPPORTER_DERBY',
    headline: 'Rekor Kandang Impresif {club} Jadi Fondasi Posisi Klasemen',
    body: 'Statistik menunjukkan perolehan poin kandang {club} termasuk yang terbaik di liga musim ini berkat sinergi taktik dan energi stadion.',
    consequenceNote: 'Kepercayaan diri tim dan dukungan manajemen menguat.',
    trigger: { maxLeagueRank: 7, minSupporterMood: 65 },
    effect: { boardTrustDelta: 2, moraleDelta: 2 },
  },
  {
    id: 'NWS_096',
    outlet: 'SUARA_TRIBUN',
    outletLabel: 'Curva & Tribun',
    category: 'SUPPORTER_DERBY',
    headline: 'Spanduk Dukungan untuk {coach} Terbentang di Markas Latihan',
    body: 'Kelompok pendukung setia memasang spanduk penyemangat bagi {coach} dan seluruh pemain {club} menjelang rangkaian laga berat.',
    consequenceNote: 'Moral pelatih dan pemain terdongkrak oleh dukungan tulus suporter.',
    trigger: { minSupporterMood: 66, minBoardTrust: 60 },
    effect: { moraleDelta: 3, boardTrustDelta: 1 },
  },
  {
    id: 'NWS_097',
    outlet: 'KORAN_NASIONAL',
    outletLabel: 'Gazetta Sportiva',
    category: 'SUPPORTER_DERBY',
    headline: 'Rivalitas Klasik Kembali Membara: {club} Siap Jaga Harga Diri',
    body: 'Pertemuan penuh gengsi melawan {opponent} meninggalkan cerita panjang yang terus diperbincangkan suporter kedua kubu sepanjang pekan.',
    consequenceNote: 'Antusiasme suporter meningkat menjelang tantangan berikutnya.',
    trigger: { minWeek: 15 },
    effect: { supporterMoodDelta: 2, moraleDelta: 1 },
  },
  {
    id: 'NWS_098',
    outlet: 'SUARA_TRIBUN',
    outletLabel: 'Curva & Tribun',
    category: 'SUPPORTER_DERBY',
    headline: 'Suporter Apresiasi Gaya Main Menyerang & Berani {club}',
    body: 'Keberanian menekan lawan dan menciptakan banyak peluang membuat pertandingan {club} selalu dinanti oleh pencinta sepak bola netral maupun pendukung setia.',
    consequenceNote: 'Dukungan tribun meningkat +3 poin.',
    trigger: { matchOutcome: 'WIN', minGoalDiff: 2 },
    effect: { supporterMoodDelta: 3, moraleDelta: 2 },
  },
  {
    id: 'NWS_099',
    outlet: 'BULETIN_LIGA',
    outletLabel: 'Buletin Resmi Liga',
    category: 'SUPPORTER_DERBY',
    headline: 'Rata-Rata Kehadiran Penonton {club} Masuk Jajaran Tertinggi Liga',
    body: 'Laporan kehadiran stadion menempatkan markas {club} sebagai salah satu stadion dengan tingkat keterisian kursi tertinggi sepanjang musim.',
    consequenceNote: 'Pemasukan tiket dan reputasi komersial klub meningkat (+€0,65 Juta).',
    trigger: { minSupporterMood: 68, minWeek: 22 },
    effect: { cashDeltaMillions: 0.65, boardTrustDelta: 2 },
  },
  {
    id: 'NWS_100',
    outlet: 'SUARA_TRIBUN',
    outletLabel: 'Curva & Tribun',
    category: 'SUPPORTER_DERBY',
    headline: 'Bersama Hingga Akhir Musim: Janji Setia Tribun untuk {club}',
    body: 'Memasuki fase penutup kompetisi, seluruh elemen suporter {club} bersatu memberikan dukungan penuh demi menutup musim dengan prestasi terbaik.',
    consequenceNote: 'Moral skuad dan antusiasme suporter berada pada puncak semangat.',
    trigger: { minWeek: 36 },
    effect: { moraleDelta: 3, supporterMoodDelta: 4, boardTrustDelta: 2 },
  },
];

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function round2(val: number): number {
  return Math.round(val * 100) / 100;
}

/**
 * 1. MEMILIH & MERANGKAI BERITA KONTEKSTUAL UNTUK FASE MEDIA & TAB BERITA
 */
export function generateMediaPhaseAndTabNews(params: {
  userClub: ClubEntity;
  opponentName?: string;
  userGoals?: number;
  opponentGoals?: number;
  leagueRank: number;
  calendarWeek: number;
  winStreak: number;
  lossStreak: number;
  isTransferWindowOpen: boolean;
  publishedTemplateIds: string[];
  count?: number; // default 2 berita per fase media
}): PublishedMediaNewsItem[] {
  const {
    userClub,
    opponentName = 'Pesaing Liga',
    userGoals,
    opponentGoals,
    leagueRank,
    calendarWeek,
    winStreak,
    lossStreak,
    isTransferWindowOpen,
    publishedTemplateIds,
    count = 2,
  } = params;

  const hasMatchResult =
    typeof userGoals === 'number' && typeof opponentGoals === 'number';
  const matchOutcome: 'WIN' | 'DRAW' | 'LOSS' | undefined = hasMatchResult
    ? userGoals > opponentGoals
      ? 'WIN'
      : userGoals < opponentGoals
        ? 'LOSS'
        : 'DRAW'
    : undefined;
  const goalDiff = hasMatchResult ? userGoals - opponentGoals : 0;
  const cleanSheet = hasMatchResult ? opponentGoals === 0 : false;
  const highScoring = hasMatchResult ? userGoals + opponentGoals >= 4 : false;
  const scoreText = hasMatchResult ? `${userGoals}-${opponentGoals}` : 'imbang';

  const morale = userClub.atmosphere?.squadMorale ?? 72;
  const boardTrust = userClub.atmosphere?.boardConfidence ?? 70;
  const supporterMood = userClub.atmosphere?.supporterMood ?? 75;
  const payroll = userClub.roster.reduce(
    (s, p) => s + (p.contract?.annualSalary ?? 0),
    0
  );

  const youngReservePlayer = (userClub.reserveAcademyRoster ?? []).find(
    (p) => p.age <= 21
  );
  const veteranPlayer = userClub.roster.find((p) => p.age >= 31);
  const starPlayer = [...userClub.roster].sort(
    (a, b) => b.overall - a.overall
  )[0];

  const recentSet = new Set(publishedTemplateIds.slice(-35));

  const matching = MASTER_100_MEDIA_NEWS.filter((item) => {
    if (recentSet.has(item.id)) return false;
    const t = item.trigger;

    if (t.matchOutcome && t.matchOutcome !== 'ANY') {
      if (!matchOutcome || t.matchOutcome !== matchOutcome) return false;
    }
    if (t.minGoalDiff !== undefined && (!hasMatchResult || goalDiff < t.minGoalDiff))
      return false;
    if (t.maxGoalDiff !== undefined && (!hasMatchResult || goalDiff > t.maxGoalDiff))
      return false;
    if (t.requiresCleanSheet && !cleanSheet) return false;
    if (t.requiresHighScoringMatch && !highScoring) return false;
    if (t.minLeagueRank !== undefined && leagueRank < t.minLeagueRank) return false;
    if (t.maxLeagueRank !== undefined && leagueRank > t.maxLeagueRank) return false;
    if (t.minWinStreak !== undefined && winStreak < t.minWinStreak) return false;
    if (t.minLossStreak !== undefined && lossStreak < t.minLossStreak) return false;
    if (t.minMorale !== undefined && morale < t.minMorale) return false;
    if (t.maxMorale !== undefined && morale > t.maxMorale) return false;
    if (t.minSupporterMood !== undefined && supporterMood < t.minSupporterMood)
      return false;
    if (t.maxSupporterMood !== undefined && supporterMood > t.maxSupporterMood)
      return false;
    if (t.minBoardTrust !== undefined && boardTrust < t.minBoardTrust) return false;
    if (t.maxBoardTrust !== undefined && boardTrust > t.maxBoardTrust) return false;
    if (t.requiresTransferWindowOpen && !isTransferWindowOpen) return false;
    if (t.requiresUnderSalaryCap && payroll > 85.0) return false;
    if (t.requiresOverSalaryCap && payroll <= 85.0) return false;
    if (t.requiresYoungReservePlayer && !youngReservePlayer) return false;
    if (t.requiresVeteranPlayer && !veteranPlayer) return false;
    if (t.minWeek !== undefined && calendarWeek < t.minWeek) return false;
    if (t.maxWeek !== undefined && calendarWeek > t.maxWeek) return false;

    return true;
  });

  // Cadangan aman jika filter terlalu sempit
  const nonMatchPool = MASTER_100_MEDIA_NEWS.filter(
    (m) => !m.trigger.matchOutcome && !recentSet.has(m.id)
  );
  const pool =
    matching.length > 0
      ? matching
      : nonMatchPool.length > 0
        ? nonMatchPool
        : MASTER_100_MEDIA_NEWS.filter((m) => !m.trigger.matchOutcome);

  const selected: MediaNewsTemplate[] = [];
  for (let i = 0; i < Math.min(count, pool.length); i++) {
    const idx = (calendarWeek * 11 + i * 7) % pool.length;
    const candidate = pool[idx];
    if (!selected.some((s) => s.id === candidate.id)) {
      selected.push(candidate);
    }
  }

  return selected.map((tpl, index) => {
    const targetPlayer: DynastyPlayerEntity | undefined = tpl.trigger
      .requiresYoungReservePlayer
      ? youngReservePlayer
      : tpl.trigger.requiresVeteranPlayer
        ? veteranPlayer
        : starPlayer;

    const fill = (raw: string) =>
      raw
        .replace(/\{club\}/g, userClub.name)
        .replace(/\{opponent\}/g, opponentName)
        .replace(/\{coach\}/g, userClub.coach?.name ?? 'Pelatih Kepala')
        .replace(/\{player\}/g, starPlayer?.name ?? 'Bintang Klub')
        .replace(/\{youth\}/g, youngReservePlayer?.name ?? 'Talenta Muda')
        .replace(/\{veteran\}/g, veteranPlayer?.name ?? 'Pemain Senior')
        .replace(/\{score\}/g, scoreText);

    return {
      id: `NEWS_W${calendarWeek}_${tpl.id}_${index}`,
      templateId: tpl.id,
      week: calendarWeek,
      outlet: tpl.outlet,
      outletLabel: tpl.outletLabel,
      category: tpl.category,
      headline: fill(tpl.headline),
      body: fill(tpl.body),
      consequenceNote: fill(tpl.consequenceNote),
      effect: tpl.effect,
      targetPlayerId: targetPlayer?.id,
    };
  });
}

/**
 * 2. MENERAPKAN KONSEKUENSI LOGIS BERITA MEDIA KE KLUB & PEMAIN
 */
export function applyMediaNewsConsequence(params: {
  club: ClubEntity;
  article: PublishedMediaNewsItem;
}): ClubEntity {
  const { club, article } = params;
  const eff = article.effect;
  if (!eff) return club;

  const updatePlayer = (p: DynastyPlayerEntity): DynastyPlayerEntity => {
    if (!article.targetPlayerId || p.id !== article.targetPlayerId) return p;
    const baseEstimatedValue = Math.max(
      0.5,
      round2(
        p.marketValue ??
          Math.max(1.0, (p.overall - 62) * 1.45 + (p.age <= 24 ? 3 : 0))
      )
    );
    const nextVal = eff.targetPlayerMarketValueDelta
      ? Math.max(0.2, round2(baseEstimatedValue + eff.targetPlayerMarketValueDelta))
      : p.marketValue ?? baseEstimatedValue;
    const nextStamina = eff.targetPlayerStaminaDelta
      ? clamp(Math.round(p.stamina + eff.targetPlayerStaminaDelta), 20, 100)
      : p.stamina;

    return {
      ...p,
      marketValue: nextVal,
      stamina: nextStamina,
    };
  };

  const currentFinances = club.finances as ExtendedClubFinancialSheet;
  const cashDelta = eff.cashDeltaMillions ?? 0;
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
            week: article.week,
            label: `Media (${article.outletLabel}): ${article.headline.slice(0, 48)}`,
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
          (club.atmosphere?.squadMorale ?? 72) + (eff.moraleDelta ?? 0)
        ),
        15,
        98
      ),
      boardConfidence: clamp(
        Math.round(
          (club.atmosphere?.boardConfidence ?? 70) +
            (eff.boardTrustDelta ?? 0)
        ),
        15,
        98
      ),
      supporterMood: clamp(
        Math.round(
          (club.atmosphere?.supporterMood ?? 75) +
            (eff.supporterMoodDelta ?? 0)
        ),
        20,
        98
      ),
    },
    roster: club.roster.map(updatePlayer),
    reserveAcademyRoster: (club.reserveAcademyRoster ?? []).map(updatePlayer),
  };
}
