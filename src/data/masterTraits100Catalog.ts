// ============================================================================
// TAHAP 1: MASTER CATALOG OF 100 UNIQUE LOGICAL TRAITS
// (45 Player + 20 Coach + 20 President + 15 Supporter = 100 Unique Traits)
// Game: Quantum Pitch: Football Tactic Sim | Developer: RIP: Rest in Passive
// File: src/data/masterTraits100Catalog.ts
// ============================================================================

import type { ClubEntity, DynastyPlayerEntity } from '../types/dynasty';

export type TraitOwnerCategory = 'PLAYER' | 'COACH' | 'PRESIDENT' | 'SUPPORTER';

export interface LogicalTraitModifiers {
  xgAttackDelta?: number; // Perubahan peluang gol (-0.12 s/d +0.15)
  xgDefenseDelta?: number; // Perubahan kebobolan (-0.14 s/d +0.10)
  passAccuracyDelta?: number; // Perubahan akurasi operan (%)
  dribbleSuccessDelta?: number; // Perubahan keberhasilan dribble (%)
  tackleWinDelta?: number; // Perubahan efektivitas tekel & intersep (%)
  setPieceBonus?: number; // Bonus situasi bola mati (%)
  staminaDrainMultiplier?: number; // Pengali konsumsi stamina (0.85 s/d 1.20)
  injuryRiskMultiplier?: number; // Pengali risiko cedera (0.75 s/d 1.35)
  cardRiskMultiplier?: number; // Pengali risiko kartu kuning/merah (0.75 s/d 1.40)
  bigMatchRatingBonus?: number; // Bonus rating di laga papan atas / derbi
  youthGrowthMultiplier?: number; // Pengali perkembangan pemain U-21
  moraleWeeklyDelta?: number; // Perubahan moral skuad mingguan
  boardTrustWeeklyDelta?: number; // Perubahan kepercayaan direksi
  supporterMoodWeeklyDelta?: number; // Perubahan antusiasme suporter
  salaryDemandMultiplier?: number; // Pengali permintaan gaji kontrak (0.88 s/d 1.18)
  commercialIncomeWeekly?: number; // Pemasukan komersial mingguan (€ Juta)
  homeCrowdAdvantageBonus?: number; // Bonus kekuatan bermain di kandang
}

export interface MasterTraitDefinition {
  id: string;
  owner: TraitOwnerCategory;
  name: string;
  subCategory: string;
  description: string;
  logicalConsequence: string;
  canBeAcquiredTrigger: string;
  canBeLostTrigger: string;
  modifiers: LogicalTraitModifiers;
}

export const MASTER_100_TRAITS_CATALOG: MasterTraitDefinition[] = [
  // ==========================================================================
  // A. 45 TRAIT PEMAIN (PLT_01 - PLT_45)
  // ==========================================================================
  {
    id: 'PLT_01',
    owner: 'PLAYER',
    name: 'Pengatur Tempo Permainan',
    subCategory: 'Distribusi & Visi',
    description: 'Mengontrol ritme operan dari lini tengah dan menentukan kapan tim mempercepat atau memperlambat tempo.',
    logicalConsequence: 'Akurasi operan tim meningkat dan penguasaan bola lebih stabil saat unggul.',
    canBeAcquiredTrigger: 'Mencatat rata-rata akurasi operan di atas 88% dalam 10 pertandingan.',
    canBeLostTrigger: 'Penurunan atribut visi atau jarang dimainkan selama setengah musim.',
    modifiers: { passAccuracyDelta: 4.5, xgAttackDelta: 0.04, staminaDrainMultiplier: 0.96 },
  },
  {
    id: 'PLT_02',
    owner: 'PLAYER',
    name: 'Umpan Pembelah Pertahanan',
    subCategory: 'Distribusi & Visi',
    description: 'Sering melepaskan umpan terobosan berisiko tinggi ke ruang kosong di belakang garis bek lawan.',
    logicalConsequence: 'Peluang bersih meningkat tajam, namun percobaan operan yang gagal juga sedikit bertambah.',
    canBeAcquiredTrigger: 'Mencetak minimal 6 assist melalui umpan kunci dalam satu musim.',
    canBeLostTrigger: 'Bermain terus-menerus dalam taktik bertahan total tanpa peran kreator.',
    modifiers: { xgAttackDelta: 0.09, passAccuracyDelta: -1.5 },
  },
  {
    id: 'PLT_03',
    owner: 'PLAYER',
    name: 'Umpan Panjang Diagonal',
    subCategory: 'Distribusi & Visi',
    description: 'Gemar memindahkan arah serangan dari satu sisi sayap ke sisi berlawanan dengan bola lambung akurat.',
    logicalConsequence: 'Membuka ruang bagi pemain sayap dan meningkatkan efektivitas serangan balik cepat.',
    canBeAcquiredTrigger: 'Mencatat lebih dari 45 operan sukses per laga selama 8 pertandingan.',
    canBeLostTrigger: 'Cedera panjang yang menurunkan ketajaman teknik.',
    modifiers: { passAccuracyDelta: 2.5, dribbleSuccessDelta: 2.0, xgAttackDelta: 0.03 },
  },
  {
    id: 'PLT_04',
    owner: 'PLAYER',
    name: 'Permainan Satu-Dua Cepat',
    subCategory: 'Distribusi & Visi',
    description: 'Selalu mencari kombinasi umpan pendek cepat untuk menembus blok pertahanan rapat.',
    logicalConsequence: 'Sangat efektif pada taktik penguasaan bola dan mendongkrak jumlah operan sukses.',
    canBeAcquiredTrigger: 'Tampil 12 laga dalam skema penguasaan bola dengan rating rata-rata 7,0+.',
    canBeLostTrigger: 'Pindah ke sistem umpan panjang langsung secara permanen.',
    modifiers: { passAccuracyDelta: 3.5, xgAttackDelta: 0.05 },
  },
  {
    id: 'PLT_05',
    owner: 'PLAYER',
    name: 'Umpan Silang Dini Akurat',
    subCategory: 'Distribusi & Visi',
    description: 'Melepaskan umpan silang melengkung sebelum mencapai garis akhir saat penyerang mulai berlari.',
    logicalConsequence: 'Meningkatkan ancaman gol sundulan penyerang tengah dan jumlah assist.',
    canBeAcquiredTrigger: 'Mencatat 5 assist dari sisi sayap dalam setengah musim.',
    canBeLostTrigger: 'Penurunan kecepatan lari di usia senior.',
    modifiers: { xgAttackDelta: 0.06, passAccuracyDelta: 1.5 },
  },
  {
    id: 'PLT_06',
    owner: 'PLAYER',
    name: 'Menusuk ke Dalam (Inverted)',
    subCategory: 'Pergerakan & Dribble',
    description: 'Pemain sayap yang gemar menggiring bola memotong ke tengah untuk melepaskan tembakan.',
    logicalConsequence: 'Menambah volume tembakan dan keberhasilan dribble, namun sedikit mengurangi lebar serangan.',
    canBeAcquiredTrigger: 'Mencetak 8 gol dari posisi sayap dalam satu musim.',
    canBeLostTrigger: 'Dimainkan terus sebagai bek sayap bertahan.',
    modifiers: { dribbleSuccessDelta: 4.0, xgAttackDelta: 0.08 },
  },
  {
    id: 'PLT_07',
    owner: 'PLAYER',
    name: 'Menyisir Garis Tepi',
    subCategory: 'Pergerakan & Dribble',
    description: 'Menjaga lebar lapangan maksimal dan memaksa bek sayap lawan berduel satu lawan satu.',
    logicalConsequence: 'Meregangkan pertahanan lawan dan meningkatkan keberhasilan dribble di sisi lapangan.',
    canBeAcquiredTrigger: 'Mencatat minimal 3 dribble sukses per laga dalam 8 pertandingan.',
    canBeLostTrigger: 'Kehilangan akselerasi fisik di atas usia 32 tahun.',
    modifiers: { dribbleSuccessDelta: 4.5, passAccuracyDelta: 1.0 },
  },
  {
    id: 'PLT_08',
    owner: 'PLAYER',
    name: 'Penembus Garis Offside',
    subCategory: 'Pergerakan & Dribble',
    description: 'Terus mengincar celah di bahu bek terakhir lawan untuk menerima umpan terobosan.',
    logicalConsequence: 'Sangat mematikan melawan tim garis pertahanan tinggi, menciptakan peluang satu lawan satu.',
    canBeAcquiredTrigger: 'Mencetak 10 gol liga dengan atribut kecepatan di atas 80.',
    canBeLostTrigger: 'Penurunan kecepatan lari secara signifikan.',
    modifiers: { xgAttackDelta: 0.10, staminaDrainMultiplier: 1.04 },
  },
  {
    id: 'PLT_09',
    owner: 'PLAYER',
    name: 'Menjemput Bola ke Dalam',
    subCategory: 'Pergerakan & Dribble',
    description: 'Penyerang atau gelandang serang yang turun ke lini tengah untuk membantu sirkulasi bola.',
    logicalConsequence: 'Menambah jumlah operan sukses lini tengah dan memancing bek tengah lawan keluar posisi.',
    canBeAcquiredTrigger: 'Bermain sebagai penyerang dengan rata-rata di atas 32 operan sukses per laga.',
    canBeLostTrigger: 'Diinstruksikan terus menjadi target man statis.',
    modifiers: { passAccuracyDelta: 3.0, xgAttackDelta: 0.03 },
  },
  {
    id: 'PLT_10',
    owner: 'PLAYER',
    name: 'Kedatangan Terlambat ke Kotak Penalti',
    subCategory: 'Pergerakan & Dribble',
    description: 'Gelandang yang menahan posisi lalu berlari masuk ke kotak penalti saat pertahanan lawan terfokus pada striker.',
    logicalConsequence: 'Meningkatkan kontribusi gol dari lini kedua tanpa mengorbankan keseimbangan tengah.',
    canBeAcquiredTrigger: 'Gelandang yang mencetak minimal 6 gol dalam satu musim.',
    canBeLostTrigger: 'Dimainkan terus sebagai gelandang jangkar bertahan.',
    modifiers: { xgAttackDelta: 0.07, staminaDrainMultiplier: 1.03 },
  },
  {
    id: 'PLT_11',
    owner: 'PLAYER',
    name: 'Pemantul Bola Kokoh (Target Man)',
    subCategory: 'Pergerakan & Dribble',
    description: 'Menahan bola membelakangi gawang sambil menunggu rekan setim naik membantu serangan.',
    logicalConsequence: 'Mengamankan penguasaan bola di area lawan dan mempermudah kombinasi lini kedua.',
    canBeAcquiredTrigger: 'Memenangkan mayoritas duel udara dan fisik di lini depan selama 10 laga.',
    canBeLostTrigger: 'Cedera punggung atau penurunan kekuatan fisik.',
    modifiers: { passAccuracyDelta: 2.0, xgAttackDelta: 0.05 },
  },
  {
    id: 'PLT_12',
    owner: 'PLAYER',
    name: 'Penjelajah Ruang Bebas (Raumdeuter)',
    subCategory: 'Pergerakan & Dribble',
    description: 'Bergerak bebas mencari kantong ruang tak terjaga di antara lini belakang dan lini tengah lawan.',
    logicalConsequence: 'Sulit dikawal penjagaan man-to-man dan sering menciptakan gol kejutan.',
    canBeAcquiredTrigger: 'Mencatat kombinasi 12 gol+assist dari posisi gelandang serang/sayap.',
    canBeLostTrigger: 'Dibatasi dalam peran taktik kaku.',
    modifiers: { xgAttackDelta: 0.08, dribbleSuccessDelta: 2.0 },
  },
  {
    id: 'PLT_13',
    owner: 'PLAYER',
    name: 'Penyelesaian Akhir Dingin',
    subCategory: 'Penyelesaian & Bola Mati',
    description: 'Mengarahkan bola secara terukur ke sudut gawang daripada menendang keras secara tergesa-gesa.',
    logicalConsequence: 'Rasio konversi peluang menjadi gol meningkat tajam saat berhadapan dengan kiper.',
    canBeAcquiredTrigger: 'Mencetak 15 gol atau lebih dalam satu musim kompetisi.',
    canBeLostTrigger: 'Paceklik gol selama 12 pertandingan beruntun.',
    modifiers: { xgAttackDelta: 0.11 },
  },
  {
    id: 'PLT_14',
    owner: 'PLAYER',
    name: 'Tembakan Geledek Jarak Jauh',
    subCategory: 'Penyelesaian & Bola Mati',
    description: 'Berani melepaskan tembakan keras dari luar kotak penalti begitu melihat ruang tembak terbuka.',
    logicalConsequence: 'Memecah kebuntuan melawan pertahanan parkir bus, namun beberapa tembakan melebar.',
    canBeAcquiredTrigger: 'Mencetak minimal 3 gol dari luar kotak penalti dalam satu musim.',
    canBeLostTrigger: 'Instruksi menahan tembakan dalam jangka waktu lama.',
    modifiers: { xgAttackDelta: 0.06, passAccuracyDelta: -1.0 },
  },
  {
    id: 'PLT_15',
    owner: 'PLAYER',
    name: 'Tembakan Melengkung (Finesse)',
    subCategory: 'Penyelesaian & Bola Mati',
    description: 'Menggunakan sisi dalam kaki untuk mengirim bola melengkung ke tiang jauh.',
    logicalConsequence: 'Meningkatkan efektivitas serangan dari tepi kotak penalti.',
    canBeAcquiredTrigger: 'Mencetak 8 gol dengan atribut teknik dan tembakan di atas 78.',
    canBeLostTrigger: 'Jarang dimainkan di area penyerangan.',
    modifiers: { xgAttackDelta: 0.07 },
  },
  {
    id: 'PLT_16',
    owner: 'PLAYER',
    name: 'Spesialis Tendangan Bebas',
    subCategory: 'Penyelesaian & Bola Mati',
    description: 'Eksekutor bola mati utama dengan akurasi lengkungan dan tenaga tinggi.',
    logicalConsequence: 'Meningkatkan peluang gol langsung dan assist dari situasi tendangan bebas.',
    canBeAcquiredTrigger: 'Mencetak 2 gol tendangan bebas langsung dalam satu musim.',
    canBeLostTrigger: 'Tidak lagi ditunjuk sebagai eksekutor bola mati.',
    modifiers: { setPieceBonus: 12, xgAttackDelta: 0.04 },
  },
  {
    id: 'PLT_17',
    owner: 'PLAYER',
    name: 'Algojo Penalti Tanpa Beban',
    subCategory: 'Penyelesaian & Bola Mati',
    description: 'Tetap tenang di bawah tekanan stadion penuh saat menghadapi tendangan penalti.',
    logicalConsequence: 'Tingkat keberhasilan penalti sangat tinggi terutama di menit-menit akhir laga.',
    canBeAcquiredTrigger: 'Mencetak 4 penalti beruntun tanpa gagal.',
    canBeLostTrigger: 'Gagal mengeksekusi 2 penalti dalam satu musim.',
    modifiers: { setPieceBonus: 8, bigMatchRatingBonus: 0.2 },
  },
  {
    id: 'PLT_18',
    owner: 'PLAYER',
    name: 'Raja Duel Udara',
    subCategory: 'Penyelesaian & Bola Mati',
    description: 'Memiliki lompatan dan ketepatan waktu sundulan superior di kedua kotak penalti.',
    logicalConsequence: 'Meningkatkan ancaman gol sepak pojok sekaligus meredam umpan silang lawan.',
    canBeAcquiredTrigger: 'Memenangkan duel udara konsisten dengan atribut sundulan di atas 80.',
    canBeLostTrigger: 'Penurunan fisik drastis di usia lanjut.',
    modifiers: { setPieceBonus: 10, xgDefenseDelta: -0.05, xgAttackDelta: 0.04 },
  },
  {
    id: 'PLT_19',
    owner: 'PLAYER',
    name: 'Eksekutor Sepak Pojok Presisi',
    subCategory: 'Penyelesaian & Bola Mati',
    description: 'Mengirim bola sepak pojok dengan putaran tajam ke area berbahaya di depan gawang.',
    logicalConsequence: 'Meningkatkan peluang gol dari situasi sepak pojok sepanjang pertandingan.',
    canBeAcquiredTrigger: 'Mencatat 4 assist dari sepak pojok dalam satu musim.',
    canBeLostTrigger: 'Jarang tampil sebagai starter.',
    modifiers: { setPieceBonus: 11, passAccuracyDelta: 1.5 },
  },
  {
    id: 'PLT_20',
    owner: 'PLAYER',
    name: 'Tembakan Akrobatik & Voli',
    subCategory: 'Penyelesaian & Bola Mati',
    description: 'Mampu mengeksekusi bola pantul atau umpan silang tanggung dengan tendangan voli cepat.',
    logicalConsequence: 'Mengonversi umpan silang kurang ideal menjadi tembakan tepat sasaran.',
    canBeAcquiredTrigger: 'Penyerang dengan ketangkasan tinggi yang mencetak 12+ gol.',
    canBeLostTrigger: 'Cedera lutut atau pergelangan kaki berulang.',
    modifiers: { xgAttackDelta: 0.06 },
  },
  {
    id: 'PLT_21',
    owner: 'PLAYER',
    name: 'Penjaga Lawan Ketat (Tight Marking)',
    subCategory: 'Bertahan & Pressing',
    description: 'Menempel ketat pemain kunci lawan sehingga tidak punya ruang berbalik badan.',
    logicalConsequence: 'Menurunkan efektivitas kreator lawan dan meningkatkan jumlah intersep.',
    canBeAcquiredTrigger: 'Mencatat minimal 5 tekel & intersep per laga dalam 8 pertandingan.',
    canBeLostTrigger: 'Penurunan stamina dan kecepatan di usia 33+ tahun.',
    modifiers: { tackleWinDelta: 5.0, xgDefenseDelta: -0.07, cardRiskMultiplier: 1.08 },
  },
  {
    id: 'PLT_22',
    owner: 'PLAYER',
    name: 'Tekel Luncur Agresif',
    subCategory: 'Bertahan & Pressing',
    description: 'Berani menjatuhkan diri untuk memutus serangan balik lawan di momen krusial.',
    logicalConsequence: 'Tingkat perebutan bola tinggi, namun risiko pelanggaran dan kartu kuning juga meningkat.',
    canBeAcquiredTrigger: 'Mencatat lebih dari 45 tekel sukses dalam setengah musim.',
    canBeLostTrigger: 'Menerima 2 kartu merah dalam satu musim.',
    modifiers: { tackleWinDelta: 6.0, xgDefenseDelta: -0.06, cardRiskMultiplier: 1.28 },
  },
  {
    id: 'PLT_23',
    owner: 'PLAYER',
    name: 'Bertahan Disiplin Tanpa Terjang',
    subCategory: 'Bertahan & Pressing',
    description: 'Menutup jalur operan dengan posisi tubuh cerdas tanpa mudah terpancing melakukan tekel berisiko.',
    logicalConsequence: 'Sangat jarang terkena kartu dan menjaga struktur garis pertahanan tetap rapat.',
    canBeAcquiredTrigger: 'Menjalani 12 laga sebagai bek/gelandang bertahan tanpa menerima kartu.',
    canBeLostTrigger: 'Bermain di sistem pressing ekstrem yang memaksa duel liar.',
    modifiers: { xgDefenseDelta: -0.08, cardRiskMultiplier: 0.75, tackleWinDelta: 2.5 },
  },
  {
    id: 'PLT_24',
    owner: 'PLAYER',
    name: 'Bertahan di Posisi (Anchor)',
    subCategory: 'Bertahan & Pressing',
    description: 'Menahan posisi di depan kuartet bek dan tidak ikut naik saat tim menyerang.',
    logicalConsequence: 'Melindungi tim dari serangan balik cepat lawan dan menghemat stamina.',
    canBeAcquiredTrigger: 'Bermain sebagai gelandang bertahan dengan catatan clean sheet tinggi.',
    canBeLostTrigger: 'Sering dimainkan sebagai gelandang serang.',
    modifiers: { xgDefenseDelta: -0.09, staminaDrainMultiplier: 0.92, xgAttackDelta: -0.02 },
  },
  {
    id: 'PLT_25',
    owner: 'PLAYER',
    name: 'Bek Pembawa Bola (Ball-Playing)',
    subCategory: 'Bertahan & Pressing',
    description: 'Bek tengah yang berani menggiring bola melewati garis tekan pertama lawan untuk memulai serangan.',
    logicalConsequence: 'Meningkatkan akurasi operan dari lini belakang dan membantu tim lolos dari pressing tinggi.',
    canBeAcquiredTrigger: 'Bek tengah dengan rata-rata di atas 50 operan sukses per laga.',
    canBeLostTrigger: 'Melakukan beberapa kesalahan fatal saat menguasai bola di area sendiri.',
    modifiers: { passAccuracyDelta: 4.0, dribbleSuccessDelta: 2.5, xgAttackDelta: 0.03 },
  },
  {
    id: 'PLT_26',
    owner: 'PLAYER',
    name: 'Pemicu Gegenpressing Depan',
    subCategory: 'Bertahan & Pressing',
    description: 'Penyerang yang langsung menekan bek dan kiper lawan begitu tim kehilangan bola.',
    logicalConsequence: 'Sering merebut bola di area berbahaya lawan, namun menguras stamina lebih cepat.',
    canBeAcquiredTrigger: 'Tampil 10 laga di sistem pressing tinggi dengan rating 7,0+.',
    canBeLostTrigger: 'Penurunan kebugaran fisik di atas usia 31 tahun.',
    modifiers: { tackleWinDelta: 3.5, xgAttackDelta: 0.05, staminaDrainMultiplier: 1.12 },
  },
  {
    id: 'PLT_27',
    owner: 'PLAYER',
    name: 'Pemblokir Tembakan Berani',
    subCategory: 'Bertahan & Pressing',
    description: 'Selalu siap menjatuhkan tubuh untuk memblokir tembakan keras di dalam kotak penalti.',
    logicalConsequence: 'Mengurangi jumlah tembakan tepat sasaran yang mengarah ke penjaga gawang.',
    canBeAcquiredTrigger: 'Bek dengan rata-rata kebobolan tim di bawah 0,9 gol per laga.',
    canBeLostTrigger: 'Cedera benturan berat.',
    modifiers: { xgDefenseDelta: -0.07, injuryRiskMultiplier: 1.06 },
  },
  {
    id: 'PLT_28',
    owner: 'PLAYER',
    name: 'Lemparan Ke Dalam Jauh',
    subCategory: 'Bertahan & Pressing',
    description: 'Mampu melempar bola langsung ke jantung kotak penalti lawan layaknya umpan silang.',
    logicalConsequence: 'Menciptakan situasi bola mati berbahaya di sepertiga akhir lapangan.',
    canBeAcquiredTrigger: 'Bek sayap dengan kekuatan fisik dan lemparan jauh di atas 80.',
    canBeLostTrigger: 'Cedera bahu.',
    modifiers: { setPieceBonus: 7, xgAttackDelta: 0.03 },
  },
  {
    id: 'PLT_29',
    owner: 'PLAYER',
    name: 'Sweeper-Keeper Modern',
    subCategory: 'Penjaga Gawang',
    description: 'Kiper yang sigap keluar dari kotak penalti untuk memotong umpan terobosan di belakang garis bek tinggi.',
    logicalConsequence: 'Sangat ideal untuk garis pertahanan tinggi dan meningkatkan akurasi distribusi dari belakang.',
    canBeAcquiredTrigger: 'Kiper yang bermain di taktik garis tinggi dengan akurasi operan di atas 82%.',
    canBeLostTrigger: 'Penurunan refleks dan kecepatan di usia 35+ tahun.',
    modifiers: { xgDefenseDelta: -0.08, passAccuracyDelta: 3.0 },
  },
  {
    id: 'PLT_30',
    owner: 'PLAYER',
    name: 'Spesialis Penyelamatan Penalti',
    subCategory: 'Penjaga Gawang',
    description: 'Mampu membaca arah gerak tubuh eksekutor penalti dengan intuisi tajam.',
    logicalConsequence: 'Peluang menggagalkan penalti lawan meningkat drastis pada momen krusial.',
    canBeAcquiredTrigger: 'Menggagalkan minimal 2 tendangan penalti dalam satu musim.',
    canBeLostTrigger: 'Tidak ada pemicu hilang permanen.',
    modifiers: { setPieceBonus: 9, bigMatchRatingBonus: 0.25 },
  },
  {
    id: 'PLT_31',
    owner: 'PLAYER',
    name: 'Penguasa Bola Udara Kotak Penalti',
    subCategory: 'Penjaga Gawang',
    description: 'Kiper yang dominan memotong umpan silang dan sepak pojok di udara tanpa ragu.',
    logicalConsequence: 'Meredam ancaman bola mati lawan dan menenangkan koordinasi bek tengah.',
    canBeAcquiredTrigger: 'Mencatat 10 clean sheet dalam satu musim kompetisi.',
    canBeLostTrigger: 'Penurunan kebugaran fisik.',
    modifiers: { xgDefenseDelta: -0.07, setPieceBonus: 6 },
  },
  {
    id: 'PLT_32',
    owner: 'PLAYER',
    name: 'Distribusi Serangan Balik Cepat',
    subCategory: 'Penjaga Gawang',
    description: 'Segera melempar atau menendang bola akurat ke pemain sayap begitu menangkap bola.',
    logicalConsequence: 'Mempercepat transisi serangan balik tim dalam hitungan detik.',
    canBeAcquiredTrigger: 'Kiper yang menyumbang assist atau memulai serangan gol cepat.',
    canBeLostTrigger: 'Bermain di taktik tempo sangat lambat.',
    modifiers: { xgAttackDelta: 0.04, passAccuracyDelta: 2.0 },
  },
  {
    id: 'PLT_33',
    owner: 'PLAYER',
    name: 'Refleks Jarak Dekat Kilat',
    subCategory: 'Penjaga Gawang',
    description: 'Reaksi tangan dan kaki luar biasa saat menghalau tembakan jarak dekat di dalam kotak penalti.',
    logicalConsequence: 'Menyelamatkan peluang emas lawan dan mendongkrak rating laga kiper.',
    canBeAcquiredTrigger: 'Mencatat minimal 5 penyelamatan dalam satu laga sebanyak 4 kali.',
    canBeLostTrigger: 'Penurunan refleks di atas usia 35 tahun.',
    modifiers: { xgDefenseDelta: -0.09 },
  },
  {
    id: 'PLT_34',
    owner: 'PLAYER',
    name: 'Kapten Karismatik Ruang Ganti',
    subCategory: 'Mental & Karakter',
    description: 'Pemimpin alami yang membangkitkan semangat rekan setim saat tertinggal.',
    logicalConsequence: 'Meningkatkan moral skuad setiap pekan dan mencegah penurunan mental saat kebobolan.',
    canBeAcquiredTrigger: 'Menjadi starter reguler selama 2 musim dengan moral skuad tinggi.',
    canBeLostTrigger: 'Diturunkan ke Tim Cadangan dalam waktu lama.',
    modifiers: { moraleWeeklyDelta: 1.5, bigMatchRatingBonus: 0.3 },
  },
  {
    id: 'PLT_35',
    owner: 'PLAYER',
    name: 'Pemain Laga Besar (Big-Game Player)',
    subCategory: 'Mental & Karakter',
    description: 'Selalu mengeluarkan kemampuan terbaik saat menghadapi derbi atau pesaing papan atas.',
    logicalConsequence: 'Rating pertandingan, ketajaman, dan ketenangan meningkat pada laga krusial.',
    canBeAcquiredTrigger: 'Mencetak gol atau meraih rating 8,0+ dalam 3 laga melawan tim 4 besar.',
    canBeLostTrigger: 'Tampil buruk beruntun di laga penentuan.',
    modifiers: { bigMatchRatingBonus: 0.45, xgAttackDelta: 0.05, xgDefenseDelta: -0.04 },
  },
  {
    id: 'PLT_36',
    owner: 'PLAYER',
    name: 'Mesin Lari Tanpa Lelah',
    subCategory: 'Mental & Karakter',
    description: 'Memiliki daya tahan fisik luar biasa untuk menjelajah seluruh lapangan selama 90 menit penuh.',
    logicalConsequence: 'Konsumsi stamina jauh lebih hemat sehingga tetap bugar di jadwal padat.',
    canBeAcquiredTrigger: 'Tampil penuh 90 menit dalam 10 pertandingan berturut-turut.',
    canBeLostTrigger: 'Cedera otot hamstring parah.',
    modifiers: { staminaDrainMultiplier: 0.85, tackleWinDelta: 2.0 },
  },
  {
    id: 'PLT_37',
    owner: 'PLAYER',
    name: 'Teladan Latihan Profesional',
    subCategory: 'Mental & Karakter',
    description: 'Disiplin menjaga pola hidup dan latihan sehingga konsisten sepanjang karier.',
    logicalConsequence: 'Mempercepat perkembangan pemain muda di sekitarnya dan memperlambat penurunan di usia 30+.',
    canBeAcquiredTrigger: 'Menjaga kebugaran di atas 90% sepanjang setengah musim tanpa absen latihan.',
    canBeLostTrigger: 'Terlibat perselisihan kontrak dengan klub.',
    modifiers: { injuryRiskMultiplier: 0.82, youthGrowthMultiplier: 1.12 },
  },
  {
    id: 'PLT_38',
    owner: 'PLAYER',
    name: 'Supersub Pemecah Kebuntuan',
    subCategory: 'Mental & Karakter',
    description: 'Mampu langsung menyatu dengan tempo pertandingan saat masuk dari bangku cadangan.',
    logicalConsequence: 'Efektivitas serangan meningkat signifikan bila dimainkan pada babak kedua.',
    canBeAcquiredTrigger: 'Mencetak minimal 4 gol sebagai pemain pengganti dalam satu musim.',
    canBeLostTrigger: 'Menjadi starter reguler di lebih dari 80% pertandingan.',
    modifiers: { xgAttackDelta: 0.08, bigMatchRatingBonus: 0.25 },
  },
  {
    id: 'PLT_39',
    owner: 'PLAYER',
    name: 'Duta Kebanggaan Timnas',
    subCategory: 'Mental & Karakter',
    description: 'Memperkuat ikatan dengan rekan senegara di ruang ganti maupun di atas lapangan.',
    logicalConsequence: 'Memperkuat bonus kekompakan satu timnas dan meningkatkan minat komersial.',
    canBeAcquiredTrigger: 'Bermain bersama minimal 3 rekan senegara di Starting XI secara rutin.',
    canBeLostTrigger: 'Pindah ke skuad tanpa rekan senegara.',
    modifiers: { passAccuracyDelta: 2.0, moraleWeeklyDelta: 1.0, commercialIncomeWeekly: 0.08 },
  },
  {
    id: 'PLT_40',
    owner: 'PLAYER',
    name: 'Loyalitas Satu Klub',
    subCategory: 'Mental & Karakter',
    description: 'Mencintai klub sepenuh hati dan bersedia menyesuaikan permintaan gaji demi bertahan.',
    logicalConsequence: 'Permintaan gaji perpanjangan kontrak lebih rendah 10% dan menaikkan dukungan suporter.',
    canBeAcquiredTrigger: 'Membela klub yang sama selama 3 musim penuh.',
    canBeLostTrigger: 'Didaftarkan dalam daftar jual/tukar oleh manajer.',
    modifiers: { salaryDemandMultiplier: 0.90, supporterMoodWeeklyDelta: 1.2 },
  },
  {
    id: 'PLT_41',
    owner: 'PLAYER',
    name: 'Sering Protes Wasit (Negatif)',
    subCategory: 'Mental & Karakter',
    description: 'Mudah terpancing emosi dan kerap memprotes keputusan wasit secara berlebihan.',
    logicalConsequence: 'Risiko menerima kartu kuning sia-sia meningkat tajam di setiap pertandingan.',
    canBeAcquiredTrigger: 'Menerima 8 kartu kuning atau lebih dalam satu musim.',
    canBeLostTrigger: 'Menjalani 10 laga bersih tanpa kartu setelah teguran pelatih.',
    modifiers: { cardRiskMultiplier: 1.38 },
  },
  {
    id: 'PLT_42',
    owner: 'PLAYER',
    name: 'Rentan Cedera Otot (Negatif)',
    subCategory: 'Mental & Karakter',
    description: 'Sering mengalami masalah otot saat dipaksa bermain dengan stamina rendah.',
    logicalConsequence: 'Risiko cedera meningkat 30% bila dimainkan dengan stamina di bawah 80%.',
    canBeAcquiredTrigger: 'Mengalami 3 kali cedera dalam satu musim kompetisi.',
    canBeLostTrigger: 'Menjalani satu musim penuh bebas cedera lewat rotasi disiplin.',
    modifiers: { injuryRiskMultiplier: 1.30, staminaDrainMultiplier: 1.08 },
  },
  {
    id: 'PLT_43',
    owner: 'PLAYER',
    name: 'Egois di Depan Gawang (Negatif)',
    subCategory: 'Mental & Karakter',
    description: 'Lebih sering memaksakan tembakan dari sudut sempit daripada mengoper ke rekan yang bebas.',
    logicalConsequence: 'Jumlah tembakan tinggi, namun assist berkurang dan akurasi peluang tim sedikit turun.',
    canBeAcquiredTrigger: 'Mencatat rasio tembakan tinggi dengan 0 assist dalam 12 pertandingan.',
    canBeLostTrigger: 'Mencatat 5 assist dalam 10 pertandingan berikutnya.',
    modifiers: { xgAttackDelta: -0.03, passAccuracyDelta: -2.0 },
  },
  {
    id: 'PLT_44',
    owner: 'PLAYER',
    name: 'Gugup di Laga Papan Atas (Negatif)',
    subCategory: 'Mental & Karakter',
    description: 'Kerap melakukan kesalahan kontrol bola saat menghadapi tekanan atmosfer laga besar.',
    logicalConsequence: 'Rating pertandingan cenderung menurun pada laga derbi atau melawan tim 4 besar.',
    canBeAcquiredTrigger: 'Meraih rating di bawah 6,0 dalam 3 laga besar beruntun.',
    canBeLostTrigger: 'Mencetak gol penentu atau clean sheet di laga besar.',
    modifiers: { bigMatchRatingBonus: -0.35, passAccuracyDelta: -2.0 },
  },
  {
    id: 'PLT_45',
    owner: 'PLAYER',
    name: 'Pemburu Kontrak Mewah (Negatif)',
    subCategory: 'Mental & Karakter',
    description: 'Selalu menuntut kenaikan gaji maksimal saat negosiasi perpanjangan kontrak.',
    logicalConsequence: 'Permintaan gaji naik 15% lebih tinggi dari standar nilai pasarnya.',
    canBeAcquiredTrigger: 'Meraih gelar top skor atau pemain terbaik musim ini.',
    canBeLostTrigger: 'Penurunan performa signifikan di usia 32+ tahun.',
    modifiers: { salaryDemandMultiplier: 1.15, commercialIncomeWeekly: 0.05 },
  },

  // ==========================================================================
  // B. 20 TRAIT PELATIH KEPALA (COT_01 - COT_20)
  // ==========================================================================
  {
    id: 'COT_01',
    owner: 'COACH',
    name: 'Arsitek Gegenpressing',
    subCategory: 'Filosofi Taktik',
    description: 'Menerapkan tekanan kolektif instan begitu tim kehilangan bola di area lawan.',
    logicalConsequence: 'Meningkatkan perebutan bola dan peluang gol cepat, namun konsumsi stamina lebih besar.',
    canBeAcquiredTrigger: 'Memenangkan 10 laga dengan taktik Pressing Tinggi.',
    canBeLostTrigger: 'Beralih ke taktik blok rendah bertahan selama setengah musim.',
    modifiers: { tackleWinDelta: 5.0, xgAttackDelta: 0.08, staminaDrainMultiplier: 1.10 },
  },
  {
    id: 'COT_02',
    owner: 'COACH',
    name: 'Maestro Penguasaan Bola',
    subCategory: 'Filosofi Taktik',
    description: 'Membangun serangan sabar dari kaki ke kaki dengan segitiga operan rapat.',
    logicalConsequence: 'Akurasi operan seluruh tim meningkat dan lawan kesulitan menyentuh bola.',
    canBeAcquiredTrigger: 'Mencatat rata-rata akurasi operan tim di atas 86% selama 10 laga.',
    canBeLostTrigger: 'Sering kalah penguasaan bola secara mencolok.',
    modifiers: { passAccuracyDelta: 5.5, xgDefenseDelta: -0.05, xgAttackDelta: 0.04 },
  },
  {
    id: 'COT_03',
    owner: 'COACH',
    name: 'Spesialis Pertahanan Catenaccio',
    subCategory: 'Filosofi Taktik',
    description: 'Mengorganisasi blok pertahanan berlapis yang sangat sulit ditembus.',
    logicalConsequence: 'Jumlah kebobolan turun drastis dan clean sheet meningkat, meski peluang gol lebih sedikit.',
    canBeAcquiredTrigger: 'Mencatat 8 clean sheet dalam 15 pertandingan liga.',
    canBeLostTrigger: 'Kebobolan 3 gol atau lebih dalam 3 laga beruntun.',
    modifiers: { xgDefenseDelta: -0.13, xgAttackDelta: -0.04, cardRiskMultiplier: 1.05 },
  },
  {
    id: 'COT_04',
    owner: 'COACH',
    name: 'Ahli Serangan Balik Kilat',
    subCategory: 'Filosofi Taktik',
    description: 'Memancing lawan naik lalu melancarkan transisi vertikal dalam kurang dari 3 operan.',
    logicalConsequence: 'Sangat efektif saat bertandang melawan tim penguasaan bola dominan.',
    canBeAcquiredTrigger: 'Memenangkan 8 laga tandang dengan penguasaan bola di bawah 46%.',
    canBeLostTrigger: 'Mengubah gaya bermain menjadi penguasaan bola lambat.',
    modifiers: { xgAttackDelta: 0.09, dribbleSuccessDelta: 3.0, xgDefenseDelta: -0.03 },
  },
  {
    id: 'COT_05',
    owner: 'COACH',
    name: 'Pengorbit Pemain Muda',
    subCategory: 'Pengembangan Skuad',
    description: 'Berani memberi menit bermain kepada pemain U-21 dan mempercepat pematangan mereka.',
    logicalConsequence: 'Pertumbuhan kemampuan pemain muda di Skuad Utama & Tim Cadangan naik 25%.',
    canBeAcquiredTrigger: 'Memberi total lebih dari 60 penampilan liga kepada pemain U-21 dalam semusim.',
    canBeLostTrigger: 'Tidak memainkan pemain U-21 sama sekali selama setengah musim.',
    modifiers: { youthGrowthMultiplier: 1.25, boardTrustWeeklyDelta: 0.8 },
  },
  {
    id: 'COT_06',
    owner: 'COACH',
    name: 'Profesor Bola Mati',
    subCategory: 'Filosofi Taktik',
    description: 'Melatih puluhan variasi tendangan bebas dan sepak pojok secara terperinci.',
    logicalConsequence: 'Efektivitas situasi bola mati meningkat 15% di setiap pertandingan.',
    canBeAcquiredTrigger: 'Mencetak 10 gol dari situasi bola mati dalam satu musim.',
    canBeLostTrigger: 'Tidak mencetak gol bola mati dalam 15 pertandingan.',
    modifiers: { setPieceBonus: 15, xgAttackDelta: 0.04 },
  },
  {
    id: 'COT_07',
    owner: 'COACH',
    name: 'Psikolog Ruang Ganti',
    subCategory: 'Manajemen Manusia',
    description: 'Mampu menjaga keharmonisan antara pemain bintang, pemain pelapis, dan pemain muda.',
    logicalConsequence: 'Moral skuad pulih lebih cepat setelah kekalahan dan jarang terjadi konflik internal.',
    canBeAcquiredTrigger: 'Menjaga moral skuad di atas 85% sepanjang musim.',
    canBeLostTrigger: 'Kalah dalam 4 laga berturut-turut.',
    modifiers: { moraleWeeklyDelta: 2.0, bigMatchRatingBonus: 0.2 },
  },
  {
    id: 'COT_08',
    owner: 'COACH',
    name: 'Spesialis Rotasi Kebugaran',
    subCategory: 'Pengembangan Skuad',
    description: 'Mengatur beban latihan dan pergantian pemain dengan presisi ilmu olahraga.',
    logicalConsequence: 'Risiko cedera skuad turun 20% dan pemulihan stamina antarpekan lebih cepat.',
    canBeAcquiredTrigger: 'Menjalani setengah musim dengan maksimal 1 pemain cedera.',
    canBeLostTrigger: 'Memaksakan pemain berstamina rendah tampil berulang kali.',
    modifiers: { injuryRiskMultiplier: 0.80, staminaDrainMultiplier: 0.91 },
  },
  {
    id: 'COT_09',
    owner: 'COACH',
    name: 'Ahli Penyesuaian Babak Kedua',
    subCategory: 'Filosofi Taktik',
    description: 'Jeli membaca kelemahan lawan saat jeda turun minum dan mengubah alur pertandingan.',
    logicalConsequence: 'Meningkatkan peluang mencetak gol penentu pada 30 menit terakhir pertandingan.',
    canBeAcquiredTrigger: 'Membalikkan keadaan (comeback) minimal 4 kali dalam satu musim.',
    canBeLostTrigger: 'Sering kehilangan keunggulan di babak kedua.',
    modifiers: { xgAttackDelta: 0.06, bigMatchRatingBonus: 0.25 },
  },
  {
    id: 'COT_10',
    owner: 'COACH',
    name: 'Pelatih Disiplin Besi',
    subCategory: 'Manajemen Manusia',
    description: 'Menuntut standar kedisiplinan taktik dan posisi tanpa kompromi.',
    logicalConsequence: 'Mengurangi jumlah kartu yang tidak perlu dan memperkokoh organisasi bertahan.',
    canBeAcquiredTrigger: 'Menjadi tim dengan koleksi kartu paling sedikit di liga.',
    canBeLostTrigger: 'Kehilangan kendali emosi ruang ganti.',
    modifiers: { cardRiskMultiplier: 0.78, xgDefenseDelta: -0.06, moraleWeeklyDelta: -0.5 },
  },
  {
    id: 'COT_11',
    owner: 'COACH',
    name: 'Pembebas Kreativitas Individu',
    subCategory: 'Filosofi Taktik',
    description: 'Memberi kebebasan penuh kepada pemain teknis untuk berimprovisasi di sepertiga akhir.',
    logicalConsequence: 'Keberhasilan dribble meningkat tajam dan suporter terhibur oleh gaya bermain atraktif.',
    canBeAcquiredTrigger: 'Mencatat rata-rata dribble sukses tertinggi di liga.',
    canBeLostTrigger: 'Menerapkan pola serangan kaku berulang kali.',
    modifiers: { dribbleSuccessDelta: 5.5, supporterMoodWeeklyDelta: 1.5, xgDefenseDelta: 0.03 },
  },
  {
    id: 'COT_12',
    owner: 'COACH',
    name: 'Pemburu Gelar Laga Final',
    subCategory: 'Mental Kompetisi',
    description: 'Memiliki rekam jejak luar biasa dalam mempersiapkan mental pemain pada duel penentuan.',
    logicalConsequence: 'Seluruh pemain mendapat dorongan performa saat melawan 4 besar klasemen.',
    canBeAcquiredTrigger: 'Memenangkan 5 laga melawan tim 4 besar dalam satu musim.',
    canBeLostTrigger: 'Kalah telak dalam dua duel papan atas beruntun.',
    modifiers: { bigMatchRatingBonus: 0.4, xgAttackDelta: 0.04, xgDefenseDelta: -0.04 },
  },
  {
    id: 'COT_13',
    owner: 'COACH',
    name: 'Juru Bicara Media Ulung',
    subCategory: 'Manajemen Manusia',
    description: 'Piawai mengalihkan tekanan wartawan dari pemain kepada dirinya sendiri.',
    logicalConsequence: 'Kepercayaan direksi dan dukungan publik tetap stabil meski hasil sedang naik-turun.',
    canBeAcquiredTrigger: 'Menjawab 10 konferensi pers secara konsisten tanpa konflik media.',
    canBeLostTrigger: 'Melontarkan kritik kasar berulang kali di media.',
    modifiers: { boardTrustWeeklyDelta: 1.0, supporterMoodWeeklyDelta: 1.0 },
  },
  {
    id: 'COT_14',
    owner: 'COACH',
    name: 'Pemaksimal Pemain Senior',
    subCategory: 'Pengembangan Skuad',
    description: 'Mengetahui cara mengatur peran pemain berusia 30+ tahun agar tetap tajam dan bugar.',
    logicalConsequence: 'Memperlambat penurunan kemampuan pemain veteran dan menekan risiko pensiun dini.',
    canBeAcquiredTrigger: 'Pemain berusia 32+ tahun mencetak 10+ gol atau assist dalam semusim.',
    canBeLostTrigger: 'Menyingkirkan seluruh pemain senior ke Tim Cadangan.',
    modifiers: { staminaDrainMultiplier: 0.94, salaryDemandMultiplier: 0.95 },
  },
  {
    id: 'COT_15',
    owner: 'COACH',
    name: 'Pakar Formasi Tiga Bek',
    subCategory: 'Filosofi Taktik',
    description: 'Menguasai seluk-beluk pergeseran wing-back dan tiga bek tengah secara mulus.',
    logicalConsequence: 'Efektivitas formasi 3-5-2, 3-4-3, dan 5-3-2 meningkat signifikan.',
    canBeAcquiredTrigger: 'Memenangkan 10 pertandingan menggunakan formasi tiga bek.',
    canBeLostTrigger: 'Beralih permanen ke formasi empat bek.',
    modifiers: { xgDefenseDelta: -0.07, passAccuracyDelta: 2.5 },
  },
  {
    id: 'COT_16',
    owner: 'COACH',
    name: 'Mentor Lini Pertahanan',
    subCategory: 'Pengembangan Skuad',
    description: 'Mampu melatih komunikasi dan penempatan posisi kuartet bek serta penjaga gawang.',
    logicalConsequence: 'Efektivitas tekel dan penyelamatan kiper meningkat di setiap laga.',
    canBeAcquiredTrigger: 'Mencatat 5 clean sheet beruntun di kompetisi resmi.',
    canBeLostTrigger: 'Kebobolan beruntun dari kesalahan koordinasi bek.',
    modifiers: { tackleWinDelta: 4.5, xgDefenseDelta: -0.08 },
  },
  {
    id: 'COT_17',
    owner: 'COACH',
    name: 'Pengasah Naluri Striker',
    subCategory: 'Pengembangan Skuad',
    description: 'Meningkatkan pergerakan tanpa bola dan penyelesaian akhir para penyerang.',
    logicalConsequence: 'Produktivitas gol penyerang meningkat dan nilai pasar mereka ikut naik.',
    canBeAcquiredTrigger: 'Menghasilkan pencetak gol terbanyak liga dalam satu musim.',
    canBeLostTrigger: 'Tim mengalami paceklik gol berkepanjangan.',
    modifiers: { xgAttackDelta: 0.09 },
  },
  {
    id: 'COT_18',
    owner: 'COACH',
    name: 'Pelatih Hemat Anggaran',
    subCategory: 'Manajemen Manusia',
    description: 'Mampu meracik tim kompetitif tanpa menuntut pembelian pemain bintang berharga mahal.',
    logicalConsequence: 'Hubungan dengan Presiden Klub sangat harmonis terutama saat menjaga batas gaji.',
    canBeAcquiredTrigger: 'Menyelesaikan musim di papan atas dengan total gaji di bawah €80 Juta.',
    canBeLostTrigger: 'Menuntut belanja transfer besar di luar kemampuan klub.',
    modifiers: { boardTrustWeeklyDelta: 1.5, salaryDemandMultiplier: 0.94 },
  },
  {
    id: 'COT_19',
    owner: 'COACH',
    name: 'Keras Kepala Taktik Tunggal (Negatif)',
    subCategory: 'Filosofi Taktik',
    description: 'Enggan mengubah rencana permainan meski lawan sudah membaca pola serangan tim.',
    logicalConsequence: 'Tim kesulitan bangkit ketika tertinggal lebih dulu di babak kedua.',
    canBeAcquiredTrigger: 'Menggunakan formasi dan gaya main identik meski kalah 4 kali beruntun.',
    canBeLostTrigger: 'Memenangkan laga setelah mengubah formasi di tengah pertandingan.',
    modifiers: { bigMatchRatingBonus: -0.25, moraleWeeklyDelta: -0.5 },
  },
  {
    id: 'COT_20',
    owner: 'COACH',
    name: 'Latihan Fisik Berlebihan (Negatif)',
    subCategory: 'Pengembangan Skuad',
    description: 'Menerapkan porsi latihan fisik terlalu berat di tengah jadwal kompetisi padat.',
    logicalConsequence: 'Konsumsi stamina laga meningkat dan risiko cedera otot naik 20%.',
    canBeAcquiredTrigger: 'Mengalami 4 pemain cedera otot dalam kurun waktu 1 bulan.',
    canBeLostTrigger: 'Memberi jadwal pemulihan ringan saat jeda kompetisi.',
    modifiers: { staminaDrainMultiplier: 1.12, injuryRiskMultiplier: 1.20 },
  },

  // ==========================================================================
  // C. 20 TRAIT PRESIDEN KLUB (PRT_01 - PRT_20)
  // ==========================================================================
  {
    id: 'PRT_01',
    owner: 'PRESIDENT',
    name: 'Taipan Ambisius Penuntut Trofi',
    subCategory: 'Visi Kompetisi',
    description: 'Menyediakan kas operasional kuat namun menuntut posisi papan atas tanpa kompromi.',
    logicalConsequence: 'Menambah pemasukan komersial mingguan, tetapi kepercayaan direksi turun cepat jika tim terpuruk.',
    canBeAcquiredTrigger: 'Bawaan profil pemilik klub raksasa atau pengambilalihan konsorsium.',
    canBeLostTrigger: 'Restrukturisasi keuangan klub.',
    modifiers: { commercialIncomeWeekly: 0.35, boardTrustWeeklyDelta: -0.5 },
  },
  {
    id: 'PRT_02',
    owner: 'PRESIDENT',
    name: 'Akuntan Batas Gaji Ketat',
    subCategory: 'Keuangan & Kontrak',
    description: 'Menjaga kesehatan neraca keuangan klub sebagai prioritas nomor satu.',
    logicalConsequence: 'Menolak transfer yang melampaui batas gaji €85M dan memberi bonus kepercayaan bila kas surplus.',
    canBeAcquiredTrigger: 'Bawaan profil direksi konservatif.',
    canBeLostTrigger: 'Meraih gelar juara liga dengan neraca sehat.',
    modifiers: { salaryDemandMultiplier: 0.92, boardTrustWeeklyDelta: 1.0 },
  },
  {
    id: 'PRT_03',
    owner: 'PRESIDENT',
    name: 'Pembina Tim Cadangan & Muda',
    subCategory: 'Pengembangan Skuad',
    description: 'Bangga melihat lulusan Tim Cadangan promosi dan menjadi tulang punggung Skuad Utama.',
    logicalConsequence: 'Mempercepat perkembangan pemain muda dan menaikkan kepercayaan direksi tiap ada promosi.',
    canBeAcquiredTrigger: 'Bawaan profil klub pembina talenta.',
    canBeLostTrigger: 'Menjual seluruh pemain muda berbakat tanpa promosi.',
    modifiers: { youthGrowthMultiplier: 1.20, boardTrustWeeklyDelta: 1.0 },
  },
  {
    id: 'PRT_04',
    owner: 'PRESIDENT',
    name: 'Pemburu Bintang Komersial',
    subCategory: 'Keuangan & Kontrak',
    description: 'Menyukai perekrutan pemain berprofil tinggi untuk mendongkrak penjualan jersey dan sponsor.',
    logicalConsequence: 'Pemasukan komersial mingguan melonjak bila skuad memiliki pemain dengan rating 87+.',
    canBeAcquiredTrigger: 'Bawaan profil manajemen komersial modern.',
    canBeLostTrigger: 'Fokus total pada penghematan skuad.',
    modifiers: { commercialIncomeWeekly: 0.40, supporterMoodWeeklyDelta: 0.8 },
  },
  {
    id: 'PRT_05',
    owner: 'PRESIDENT',
    name: 'Penuntut Sepak Bola Menyerang',
    subCategory: 'Identitas Klub',
    description: 'Menginginkan tim tampil menghibur, mencetak banyak gol, dan mendominasi lawan.',
    logicalConsequence: 'Kepercayaan direksi meningkat setiap tim mencetak minimal 2 gol per laga.',
    canBeAcquiredTrigger: 'Bawaan tradisi historis klub.',
    canBeLostTrigger: 'Tidak berubah sepanjang masa jabatan.',
    modifiers: { xgAttackDelta: 0.03, supporterMoodWeeklyDelta: 1.0 },
  },
  {
    id: 'PRT_06',
    owner: 'PRESIDENT',
    name: 'Pemimpin Sabar Proyek Jangka Panjang',
    subCategory: 'Visi Kompetisi',
    description: 'Memberi waktu penuh kepada pelatih untuk membangun sistem tanpa terburu-buru memecat.',
    logicalConsequence: 'Penurunan kepercayaan direksi saat kalah berkurang separuh dan moral skuad lebih stabil.',
    canBeAcquiredTrigger: 'Menyelesaikan 2 musim penuh bersama pelatih yang sama.',
    canBeLostTrigger: 'Terpuruk di zona degradasi pada paruh kedua musim.',
    modifiers: { boardTrustWeeklyDelta: 1.4, moraleWeeklyDelta: 0.8 },
  },
  {
    id: 'PRT_07',
    owner: 'PRESIDENT',
    name: 'Jaringan Sponsor Global',
    subCategory: 'Keuangan & Kontrak',
    description: 'Memiliki koneksi luas dengan mitra komersial internasional.',
    logicalConsequence: 'Menambah pemasukan tetap mingguan ke kas klub sepanjang musim.',
    canBeAcquiredTrigger: 'Menembus 4 besar klasemen akhir musim.',
    canBeLostTrigger: 'Gagal lolos kompetisi papan atas dua musim beruntun.',
    modifiers: { commercialIncomeWeekly: 0.45 },
  },
  {
    id: 'PRT_08',
    owner: 'PRESIDENT',
    name: 'Presiden Populis Dekat Suporter',
    subCategory: 'Identitas Klub',
    description: 'Selalu mendengarkan aspirasi tribun dan menjaga harga tiket tetap terjangkau.',
    logicalConsequence: 'Antusiasme suporter dan keuntungan laga kandang meningkat signifikan.',
    canBeAcquiredTrigger: 'Bawaan profil klub milik anggota/suporter.',
    canBeLostTrigger: 'Kenaikan harga komersial ekstrem.',
    modifiers: { supporterMoodWeeklyDelta: 1.6, homeCrowdAdvantageBonus: 0.05 },
  },
  {
    id: 'PRT_09',
    owner: 'PRESIDENT',
    name: 'Negosiator Kontrak Ulung',
    subCategory: 'Keuangan & Kontrak',
    description: 'Membantu manajemen menekan tuntutan gaji agen saat negosiasi perpanjangan kontrak.',
    logicalConsequence: 'Permintaan gaji pemain saat perpanjangan kontrak turun 7%.',
    canBeAcquiredTrigger: 'Berhasil memperpanjang kontrak 5 pemain inti di bawah estimasi awal.',
    canBeLostTrigger: 'Kehilangan pemain bintang secara gratis karena gagal negosiasi.',
    modifiers: { salaryDemandMultiplier: 0.93 },
  },
  {
    id: 'PRT_10',
    owner: 'PRESIDENT',
    name: 'Pemilik Obsesi Derbi',
    subCategory: 'Visi Kompetisi',
    description: 'Menganggap kemenangan atas rival sekota atau pesaing langsung sepenting trofi juara.',
    logicalConsequence: 'Bonus moral dan kepercayaan direksi berlipat saat menang laga besar.',
    canBeAcquiredTrigger: 'Bawaan rivalitas historis klub.',
    canBeLostTrigger: 'Tidak berubah sepanjang masa jabatan.',
    modifiers: { bigMatchRatingBonus: 0.25, supporterMoodWeeklyDelta: 0.8 },
  },
  {
    id: 'PRT_11',
    owner: 'PRESIDENT',
    name: 'Investor Fasilitas Medis Modern',
    subCategory: 'Pengembangan Skuad',
    description: 'Memperbarui pusat rehabilitasi dan kebugaran pemain dengan teknologi mutakhir.',
    logicalConsequence: 'Risiko cedera seluruh pemain turun 12% dan pemulihan lebih cepat.',
    canBeAcquiredTrigger: 'Alokasi surplus kas klub di akhir musim.',
    canBeLostTrigger: 'Pemotongan anggaran fasilitas.',
    modifiers: { injuryRiskMultiplier: 0.88, staminaDrainMultiplier: 0.96 },
  },
  {
    id: 'PRT_12',
    owner: 'PRESIDENT',
    name: 'Penjaga Identitas Nasional',
    subCategory: 'Identitas Klub',
    description: 'Mendorong klub mempertahankan inti pemain dari negara yang sama agar harmonis.',
    logicalConsequence: 'Kepercayaan direksi dan suporter naik bila Starting XI memiliki inti pemain senegara.',
    canBeAcquiredTrigger: 'Bawaan filosofi klub lokal.',
    canBeLostTrigger: 'Mengisi seluruh skuad dengan pemain asing tanpa inti lokal.',
    modifiers: { passAccuracyDelta: 1.5, boardTrustWeeklyDelta: 0.8 },
  },
  {
    id: 'PRT_13',
    owner: 'PRESIDENT',
    name: 'Ahli Pemasaran Tur Pra-Musim',
    subCategory: 'Keuangan & Kontrak',
    description: 'Memaksimalkan keuntungan komersial selama jeda pra-musim dan tengah musim.',
    logicalConsequence: 'Pemasukan kas saat tur pra-musim dan jeda kompetisi meningkat.',
    canBeAcquiredTrigger: 'Mengambil program Tur Komersial saat pra-musim.',
    canBeLostTrigger: 'Tidak mengadakan agenda komersial selama 2 musim.',
    modifiers: { commercialIncomeWeekly: 0.25 },
  },
  {
    id: 'PRT_14',
    owner: 'PRESIDENT',
    name: 'Direksi Analitik Data',
    subCategory: 'Visi Kompetisi',
    description: 'Menilai kinerja pelatih berdasarkan kualitas peluang (xG) dan statistik teknis, bukan skor semata.',
    logicalConsequence: 'Direksi tetap percaya meski kalah tipis selama tim bermain dominan secara statistik.',
    canBeAcquiredTrigger: 'Bawaan klub modern berbasis analitik.',
    canBeLostTrigger: 'Performa statistik tim merosot tajam.',
    modifiers: { boardTrustWeeklyDelta: 1.1, passAccuracyDelta: 1.0 },
  },
  {
    id: 'PRT_15',
    owner: 'PRESIDENT',
    name: 'Kolektor Trofi Domestik',
    subCategory: 'Visi Kompetisi',
    description: 'Menjadikan konsistensi 38 pekan liga sebagai tolok ukur utama keberhasilan.',
    logicalConsequence: 'Bonus moral mingguan saat tim berada di posisi 3 besar klasemen.',
    canBeAcquiredTrigger: 'Memimpin klasemen liga selama minimal 10 pekan.',
    canBeLostTrigger: 'Terlempar dari 6 besar klasemen.',
    modifiers: { moraleWeeklyDelta: 0.7, boardTrustWeeklyDelta: 0.7 },
  },
  {
    id: 'PRT_16',
    owner: 'PRESIDENT',
    name: 'Pemberi Bonus Kemenangan Besar',
    subCategory: 'Keuangan & Kontrak',
    description: 'Menjanjikan insentif ekstra setiap kali tim meraih kemenangan meyakinkan.',
    logicalConsequence: 'Moral skuad melonjak tajam usai kemenangan dengan selisih 2 gol atau lebih.',
    canBeAcquiredTrigger: 'Surplus kas klub di atas €25 Juta.',
    canBeLostTrigger: 'Kas klub menipis di bawah €5 Juta.',
    modifiers: { moraleWeeklyDelta: 1.1, xgAttackDelta: 0.03 },
  },
  {
    id: 'PRT_17',
    owner: 'PRESIDENT',
    name: 'Pemilik Tidak Sabaran (Negatif)',
    subCategory: 'Visi Kompetisi',
    description: 'Mudah panik ketika tim melewati dua pekan tanpa kemenangan.',
    logicalConsequence: 'Kepercayaan direksi turun lebih cepat setiap kali tim gagal menang.',
    canBeAcquiredTrigger: 'Bawaan profil pemilik emosional.',
    canBeLostTrigger: 'Meraih gelar juara liga.',
    modifiers: { boardTrustWeeklyDelta: -0.9 },
  },
  {
    id: 'PRT_18',
    owner: 'PRESIDENT',
    name: 'Intervensi Media Berlebihan (Negatif)',
    subCategory: 'Identitas Klub',
    description: 'Sering berkomentar di surat kabar mengenai taktik dan pemilihan pemain.',
    logicalConsequence: 'Sedikit menekan ketenangan ruang ganti apabila hasil pertandingan kurang memuaskan.',
    canBeAcquiredTrigger: 'Rentetan 3 kekalahan beruntun.',
    canBeLostTrigger: 'Meraih 5 kemenangan beruntun.',
    modifiers: { moraleWeeklyDelta: -0.6 },
  },
  {
    id: 'PRT_19',
    owner: 'PRESIDENT',
    name: 'Pemangkasan Anggaran Operasional (Negatif)',
    subCategory: 'Keuangan & Kontrak',
    description: 'Menahan pengeluaran tambahan karena beban utang infrastruktur stadion lama.',
    logicalConsequence: 'Pemasukan bersih mingguan sedikit berkurang hingga neraca klub pulih.',
    canBeAcquiredTrigger: 'Melampaui zona pajak batas gaji di akhir musim.',
    canBeLostTrigger: 'Menjaga total gaji di bawah batas aman selama satu musim penuh.',
    modifiers: { commercialIncomeWeekly: -0.20 },
  },
  {
    id: 'PRT_20',
    owner: 'PRESIDENT',
    name: 'Ekspektasi Bintang Instan (Negatif)',
    subCategory: 'Pengembangan Skuad',
    description: 'Kurang sabar menunggu proses pematangan pemain muda dan menuntut hasil instan.',
    logicalConsequence: 'Kepercayaan direksi sedikit berkurang bila terlalu banyak menurunkan pemain berating rendah.',
    canBeAcquiredTrigger: 'Bawaan profil manajemen instan.',
    canBeLostTrigger: 'Pemain muda U-21 tampil gemilang di laga besar.',
    modifiers: { youthGrowthMultiplier: 0.92, boardTrustWeeklyDelta: -0.4 },
  },

  // ==========================================================================
  // D. 15 TRAIT SUPORTER KLUB (SPT_01 - SPT_15)
  // ==========================================================================
  {
    id: 'SPT_01',
    owner: 'SUPPORTER',
    name: 'Koreografi Ultras Intimidatif',
    subCategory: 'Atmosfer Stadion',
    description: 'Tribun stadion bergemuruh penuh bendera dan nyanyian tanpa henti sepanjang 90 menit.',
    logicalConsequence: 'Keuntungan laga kandang meningkat dan mental lawan tertekan di menit awal.',
    canBeAcquiredTrigger: 'Antusiasme suporter di atas 85% dengan rekor kandang impresif.',
    canBeLostTrigger: 'Kalah 3 kali beruntun di stadion sendiri.',
    modifiers: { homeCrowdAdvantageBonus: 0.09, xgAttackDelta: 0.04 },
  },
  {
    id: 'SPT_02',
    owner: 'SUPPORTER',
    name: 'Pasukan Tandang Fanatik',
    subCategory: 'Atmosfer Stadion',
    description: 'Ribuan suporter selalu hadir memenuhi sektor tandang sejauh apa pun jarak pertandingan.',
    logicalConsequence: 'Mengurangi penurunan performa saat bermain di markas lawan.',
    canBeAcquiredTrigger: 'Memenangkan 6 pertandingan tandang dalam satu musim.',
    canBeLostTrigger: 'Kalah telak beruntun di laga tandang.',
    modifiers: { moraleWeeklyDelta: 0.8, bigMatchRatingBonus: 0.2 },
  },
  {
    id: 'SPT_03',
    owner: 'SUPPORTER',
    name: 'Pencinta Talenta Tim Cadangan',
    subCategory: 'Kultur Klub',
    description: 'Memberi tepuk tangan meriah setiap kali pemain muda hasil binaan sendiri mendapat kesempatan tampil.',
    logicalConsequence: 'Antusiasme suporter dan rasa percaya diri pemain muda meningkat saat diturunkan.',
    canBeAcquiredTrigger: 'Mempromosikan dan memainkan 3 pemain dari Tim Cadangan di liga.',
    canBeLostTrigger: 'Menjual pemain muda favorit publik.',
    modifiers: { supporterMoodWeeklyDelta: 1.3, youthGrowthMultiplier: 1.10 },
  },
  {
    id: 'SPT_04',
    owner: 'SUPPORTER',
    name: 'Benteng Menit Akhir',
    subCategory: 'Atmosfer Stadion',
    description: 'Semakin keras menyanyikan yel-yel ketika tim sedang mengejar gol di 15 menit terakhir.',
    logicalConsequence: 'Meningkatkan peluang gol penyeimbang atau penentu kemenangan di akhir babak kedua.',
    canBeAcquiredTrigger: 'Mencetak 5 gol setelah menit ke-80 di kandang sendiri.',
    canBeLostTrigger: 'Sering kebobolan di menit-menit akhir.',
    modifiers: { xgAttackDelta: 0.05, bigMatchRatingBonus: 0.2 },
  },
  {
    id: 'SPT_05',
    owner: 'SUPPORTER',
    name: 'Pendukung Setia Masa Transisi',
    subCategory: 'Kultur Klub',
    description: 'Tetap memenuhi stadion dan mendukung pelatih meski tim sedang membangun ulang skuad.',
    logicalConsequence: 'Antusiasme suporter tidak mudah anjlok saat tim mengalami hasil imbang atau kalah tipis.',
    canBeAcquiredTrigger: 'Memulai proyek peremajaan skuad dengan dukungan komunikasi media yang jujur.',
    canBeLostTrigger: 'Tampil tanpa semangat juang dalam beberapa laga kandang.',
    modifiers: { supporterMoodWeeklyDelta: 1.4, moraleWeeklyDelta: 0.6 },
  },
  {
    id: 'SPT_06',
    owner: 'SUPPORTER',
    name: 'Tribun Keluarga Ramah & Penuh',
    subCategory: 'Ekonomi & Komunitas',
    description: 'Stadion selalu terisi penuh oleh beragam generasi yang memborong atribut resmi klub.',
    logicalConsequence: 'Menambah pemasukan tiket dan merchandise mingguan secara stabil.',
    canBeAcquiredTrigger: 'Menjaga antusiasme suporter di atas 80% selama 15 pekan.',
    canBeLostTrigger: 'Insiden kartu merah berulang yang merusak citra tim.',
    modifiers: { commercialIncomeWeekly: 0.28, supporterMoodWeeklyDelta: 0.8 },
  },
  {
    id: 'SPT_07',
    owner: 'SUPPORTER',
    name: 'Penghargaan Tinggi untuk Kerja Keras',
    subCategory: 'Kultur Klub',
    description: 'Menghargai tekel bersih dan pressing gigih sama besarnya dengan gol indah.',
    logicalConsequence: 'Pemain bertahan dan gelandang pekerja keras mendapat dorongan moral tambahan.',
    canBeAcquiredTrigger: 'Memenangkan 8 laga dengan catatan tekel dan kerja keras tinggi.',
    canBeLostTrigger: 'Tim tampil pasif tanpa intensitas.',
    modifiers: { tackleWinDelta: 3.0, staminaDrainMultiplier: 0.96 },
  },
  {
    id: 'SPT_08',
    owner: 'SUPPORTER',
    name: 'Kultur Nyanyian Bintang Klub',
    subCategory: 'Kultur Klub',
    description: 'Menciptakan lagu khusus bagi pemain yang tampil konsisten mencetak gol atau penyelamatan.',
    logicalConsequence: 'Meningkatkan moral pemain kunci dan membuat mereka betah bertahan di klub.',
    canBeAcquiredTrigger: 'Memiliki pemain dengan rating rata-rata liga di atas 7,6.',
    canBeLostTrigger: 'Bintang utama pindah ke klub rival.',
    modifiers: { moraleWeeklyDelta: 1.0, salaryDemandMultiplier: 0.96 },
  },
  {
    id: 'SPT_09',
    owner: 'SUPPORTER',
    name: 'Atmosfer Neraka Laga Derbi',
    subCategory: 'Atmosfer Stadion',
    description: 'Menjadikan stadion terasa sangat mencekam bagi tim rival saat laga bergengsi tiba.',
    logicalConsequence: 'Keuntungan bermain di kandang berlipat ganda pada laga papan atas dan derbi.',
    canBeAcquiredTrigger: 'Tak terkalahkan dalam 5 laga kandang melawan tim 6 besar.',
    canBeLostTrigger: 'Kalah telak di kandang pada laga derbi.',
    modifiers: { homeCrowdAdvantageBonus: 0.10, bigMatchRatingBonus: 0.3 },
  },
  {
    id: 'SPT_10',
    owner: 'SUPPORTER',
    name: 'Komunitas Digital Global Aktif',
    subCategory: 'Ekonomi & Komunitas',
    description: 'Basis penggemar internasional aktif mengikuti setiap pertandingan dan kabar klub.',
    logicalConsequence: 'Meningkatkan pemasukan komersial digital setiap pekan.',
    canBeAcquiredTrigger: 'Menempati 3 besar klasemen dengan gaya main atraktif.',
    canBeLostTrigger: 'Terpuruk di papan bawah selama satu musim.',
    modifiers: { commercialIncomeWeekly: 0.25 },
  },
  {
    id: 'SPT_11',
    owner: 'SUPPORTER',
    name: 'Kritis Terhadap Gaya Bertahan Pasif (Negatif)',
    subCategory: 'Kultur Klub',
    description: 'Cepat menyuarakan ketidakpuasan jika tim bermain terlalu menunggu di kandang sendiri.',
    logicalConsequence: 'Antusiasme suporter menurun bila tim bermain bertahan dan gagal menang di kandang.',
    canBeAcquiredTrigger: 'Bermain imbang 0-0 atau kalah dengan gaya bertahan di kandang 3 kali.',
    canBeLostTrigger: 'Memenangkan 4 laga kandang dengan mencetak minimal 2 gol per laga.',
    modifiers: { supporterMoodWeeklyDelta: -0.9 },
  },
  {
    id: 'SPT_12',
    owner: 'SUPPORTER',
    name: 'Ekspektasi Terlalu Tinggi (Negatif)',
    subCategory: 'Atmosfer Stadion',
    description: 'Menganggap kemenangan kandang sebagai kewajiban mutlak sehingga mudah cemas saat skor imbang.',
    logicalConsequence: 'Sedikit menambah tekanan mental pemain muda ketika tim belum mencetak gol di babak pertama.',
    canBeAcquiredTrigger: 'Meraih gelar juara liga pada musim sebelumnya.',
    canBeLostTrigger: 'Menjaga rekor tak terkalahkan di kandang selama 12 laga.',
    modifiers: { supporterMoodWeeklyDelta: -0.6, bigMatchRatingBonus: -0.1 },
  },
  {
    id: 'SPT_13',
    owner: 'SUPPORTER',
    name: 'Sensitif Terhadap Transfer ke Rival (Negatif)',
    subCategory: 'Kultur Klub',
    description: 'Akan bereaksi keras bila klub melepas pemain kunci ke pesaing langsung di papan atas.',
    logicalConsequence: 'Penurunan tajam antusiasme suporter jika menjual pemain rating 83+ ke tim 5 besar.',
    canBeAcquiredTrigger: 'Bawaan kultur rivalitas tajam.',
    canBeLostTrigger: 'Mendatangkan pengganti berkualitas tinggi.',
    modifiers: { supporterMoodWeeklyDelta: -0.5 },
  },
  {
    id: 'SPT_14',
    owner: 'SUPPORTER',
    name: 'Tekanan Tribun pada Kiper & Bek (Negatif)',
    subCategory: 'Atmosfer Stadion',
    description: 'Langsung bergemuruh gelisah setiap kali lini belakang melakukan umpan berisiko di kotak sendiri.',
    logicalConsequence: 'Sedikit menurunkan akurasi operan lini belakang apabila tim sedang tertinggal.',
    canBeAcquiredTrigger: 'Kebobolan 2 gol akibat kesalahan operan di area pertahanan sendiri.',
    canBeLostTrigger: 'Mencatat 4 clean sheet kandang berturut-turut.',
    modifiers: { passAccuracyDelta: -1.5 },
  },
  {
    id: 'SPT_15',
    owner: 'SUPPORTER',
    name: 'Boikot Laga Jika Krisis Berlarut (Negatif)',
    subCategory: 'Ekonomi & Komunitas',
    description: 'Sebagian kursi stadion kosong apabila antusiasme suporter jatuh di bawah 35%.',
    logicalConsequence: 'Mengurangi keuntungan kandang dan pemasukan tiket sampai tim kembali meraih kemenangan.',
    canBeAcquiredTrigger: 'Antusiasme suporter turun di bawah 35%.',
    canBeLostTrigger: 'Menaikkan kembali antusiasme suporter di atas 50%.',
    modifiers: { homeCrowdAdvantageBonus: -0.06, commercialIncomeWeekly: -0.15 },
  },
];

export const MASTER_TRAIT_BY_ID: Record<string, MasterTraitDefinition> =
  Object.fromEntries(MASTER_100_TRAITS_CATALOG.map((t) => [t.id, t]));

export const LEGACY_TO_MASTER_TRAIT_ID: Record<string, string> = {
  CLINICAL_FINISHER: 'PLT_13',
  BIG_GAME_PLAYER: 'PLT_35',
  ENGINE_STAMINA: 'PLT_36',
  NATURAL_LEADER: 'PLT_34',
  MODEL_PRO: 'PLT_37',
  CLUB_LOYALIST: 'PLT_40',
  SENIOR_MENTOR: 'PLT_37',
  INJURY_PRONE: 'PLT_42',
  HOT_HEADED: 'PLT_41',
  MERCENARY: 'PLT_45',
  HIGH_EGO: 'PLT_43',
  BIG_MATCH_TACTICIAN: 'COT_12',
  DRESSING_ROOM_MOTIVATOR: 'COT_07',
  TEMPERAMENTAL: 'COT_19',
  YOUTH_DEVELOPER: 'COT_05',
  DEFENSIVE_PRAGMATIST: 'COT_03',
  HIGH_INTENSITY_TRAINER: 'COT_20',
  TROPHY_HUNTER: 'PRT_01',
  FISCAL_HAWK: 'PRT_02',
  YOUTH_PATRON: 'PRT_03',
  CLUB_TRADITIONALIST: 'PRT_12',
  IMPATIENT_OWNER: 'PRT_17',
};

export function getMasterTraitById(id: string): MasterTraitDefinition | undefined {
  return MASTER_TRAIT_BY_ID[id] ?? MASTER_TRAIT_BY_ID[LEGACY_TO_MASTER_TRAIT_ID[id] ?? ''];
}

export function inferMasterTraitPolarity(
  def: MasterTraitDefinition
): 'POSITIVE' | 'NEUTRAL' | 'NEGATIVE' {
  if (def.name.toLowerCase().includes('(negatif)')) {
    return 'NEGATIVE';
  }
  return 'POSITIVE';
}

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/**
 * Menurunkan tepat 2 Trait Suporter (SPT_01 - SPT_15) secara deterministik per klub
 */
export function deriveSupporterTraitsForClub(params: {
  id: string;
  name: string;
  supporterFanaticism?: number;
  marketTier?: string;
}): MasterTraitDefinition[] {
  const { id, name, supporterFanaticism = 76, marketTier = 'MID_TABLE' } = params;
  const h = hashString(`${id}:${name}`);
  const picked: MasterTraitDefinition[] = [];
  const pushId = (traitId: string) => {
    const def = MASTER_TRAIT_BY_ID[traitId];
    if (def && !picked.some((p) => p.id === traitId)) {
      picked.push(def);
    }
  };

  if (supporterFanaticism >= 88) {
    pushId('SPT_01');
    pushId(h % 2 === 0 ? 'SPT_09' : 'SPT_04');
  } else if (supporterFanaticism >= 80) {
    pushId(h % 2 === 0 ? 'SPT_02' : 'SPT_07');
    pushId('SPT_06');
  } else {
    pushId(h % 2 === 0 ? 'SPT_03' : 'SPT_05');
    pushId('SPT_10');
  }

  if (marketTier === 'ELITE' && h % 3 === 0) {
    pushId('SPT_12');
  } else if (supporterFanaticism < 68) {
    pushId('SPT_11');
  } else if (h % 4 === 1) {
    pushId('SPT_08');
  }

  if (picked.length < 2) {
    pushId('SPT_06');
    pushId('SPT_08');
  }

  return picked;
}

/**
 * Memilih trait katalog 100 spesifik posisi/gaya untuk melengkapi profil pemain
 */
export function pickCatalogPlayerTraitId(params: {
  id: string;
  name: string;
  primaryPosition: string;
  overall: number;
  age: number;
}): string {
  const h = hashString(`${params.id}:${params.name}`);
  const pos = (params.primaryPosition || 'CM').toUpperCase();

  if (pos === 'GK') {
    const gkIds = ['PLT_29', 'PLT_30', 'PLT_31', 'PLT_32', 'PLT_33'];
    return gkIds[h % gkIds.length];
  }
  if (pos === 'CB') {
    const cbIds = ['PLT_18', 'PLT_21', 'PLT_23', 'PLT_25', 'PLT_27'];
    return cbIds[h % cbIds.length];
  }
  if (pos === 'LB' || pos === 'RB' || pos === 'LWB' || pos === 'RWB') {
    const fbIds = ['PLT_05', 'PLT_07', 'PLT_21', 'PLT_22', 'PLT_28', 'PLT_36'];
    return fbIds[h % fbIds.length];
  }
  if (pos === 'CDM' || pos === 'CM') {
    const midIds = ['PLT_01', 'PLT_02', 'PLT_03', 'PLT_04', 'PLT_10', 'PLT_24', 'PLT_36'];
    return midIds[h % midIds.length];
  }
  if (pos === 'CAM' || pos === 'LW' || pos === 'RW') {
    const wingIds = ['PLT_02', 'PLT_04', 'PLT_06', 'PLT_07', 'PLT_12', 'PLT_15', 'PLT_16', 'PLT_19'];
    return wingIds[h % wingIds.length];
  }
  const stIds = ['PLT_08', 'PLT_09', 'PLT_11', 'PLT_13', 'PLT_14', 'PLT_17', 'PLT_20', 'PLT_26'];
  return stIds[h % stIds.length];
}

export type PlayerTraitSlotKind = 'GAMEPLAY' | 'MENTAL';

export const PLAYER_TRAIT_MAX_GAMEPLAY = 2;
export const PLAYER_TRAIT_MAX_MENTAL = 1;
export const PLAYER_TRAIT_MAX_TOTAL = 3;

const MENTAL_PLAYER_TRAIT_ID_SET = new Set<string>([
  'PLT_34',
  'PLT_35',
  'PLT_37',
  'PLT_38',
  'PLT_39',
  'PLT_40',
  'PLT_41',
  'PLT_43',
  'PLT_44',
  'PLT_45',
  'NATURAL_LEADER',
  'BIG_GAME_PLAYER',
  'MODEL_PRO',
  'CLUB_LOYALIST',
  'SENIOR_MENTOR',
  'INCONSISTENT',
  'HOT_HEADED',
  'MERCENARY',
  'HIGH_EGO',
  'TR_PL_COM_LEADER',
  'TR_PL_RAR_CAPTAIN',
  'TR_PL_COM_HOTHEAD',
  'TR_PL_COM_STREAKY',
]);

export function classifyPlayerTraitSlot(traitId: string): PlayerTraitSlotKind {
  return MENTAL_PLAYER_TRAIT_ID_SET.has(traitId) ? 'MENTAL' : 'GAMEPLAY';
}

const CANONICAL_EQUIVALENCE_KEY: Record<string, string> = {
  CLINICAL_FINISHER: 'EQ_CLINICAL',
  PLT_13: 'EQ_CLINICAL',
  TR_PL_COM_POACHER: 'EQ_CLINICAL',
  TR_PL_RAR_CLINICAL: 'EQ_CLINICAL',
  BIG_GAME_PLAYER: 'EQ_BIG_GAME',
  PLT_35: 'EQ_BIG_GAME',
  ENGINE_STAMINA: 'EQ_ENGINE',
  PLT_36: 'EQ_ENGINE',
  TR_PL_COM_ENGINE: 'EQ_ENGINE',
  TR_PL_RAR_METRONOME: 'EQ_ENGINE',
  NATURAL_LEADER: 'EQ_LEADER',
  PLT_34: 'EQ_LEADER',
  TR_PL_COM_LEADER: 'EQ_LEADER',
  TR_PL_RAR_CAPTAIN: 'EQ_LEADER',
  MODEL_PRO: 'EQ_MODEL_PRO',
  SENIOR_MENTOR: 'EQ_MODEL_PRO',
  PLT_37: 'EQ_MODEL_PRO',
  CLUB_LOYALIST: 'EQ_LOYALIST',
  PLT_40: 'EQ_LOYALIST',
  HOT_HEADED: 'EQ_HOT_HEADED',
  PLT_41: 'EQ_HOT_HEADED',
  TR_PL_COM_HOTHEAD: 'EQ_HOT_HEADED',
  INJURY_PRONE: 'EQ_INJURY_PRONE',
  PLT_42: 'EQ_INJURY_PRONE',
  TR_PL_COM_GLASS: 'EQ_INJURY_PRONE',
  TR_PL_RAR_CHRONIC_INJURY: 'EQ_INJURY_PRONE',
  HIGH_EGO: 'EQ_HIGH_EGO',
  PLT_43: 'EQ_HIGH_EGO',
  MERCENARY: 'EQ_MERCENARY',
  PLT_45: 'EQ_MERCENARY',
  INCONSISTENT: 'EQ_INCONSISTENT',
  TR_PL_COM_STREAKY: 'EQ_INCONSISTENT',
  TR_PL_COM_INTERCEPTOR: 'EQ_INTERCEPTOR',
  TR_PL_RAR_IRON_WALL: 'EQ_INTERCEPTOR',
  TR_PL_COM_SETPIECE: 'EQ_SETPIECE',
  TR_PL_RAR_DEADBALL: 'EQ_SETPIECE',
  TR_PL_COM_PRESS_HUNTER: 'EQ_PRESS_HUNTER',
  TR_PL_RAR_GEGENPRESS_ACE: 'EQ_PRESS_HUNTER',
};

const MUTUAL_EXCLUSION_PAIRS: Array<[string[], string[]]> = [
  [
    ['PLT_36', 'ENGINE_STAMINA', 'TR_PL_COM_ENGINE', 'TR_PL_RAR_METRONOME'],
    [
      'PLT_42',
      'INJURY_PRONE',
      'TR_PL_COM_GLASS',
      'TR_PL_RAR_CHRONIC_INJURY',
      'TR_PL_COM_LOW_STAMINA',
    ],
  ],
  [
    ['PLT_23', 'PLT_24', 'TR_PL_COM_INTERCEPTOR', 'TR_PL_RAR_IRON_WALL'],
    ['PLT_22', 'PLT_41', 'HOT_HEADED', 'TR_PL_COM_HOTHEAD', 'TR_PL_COM_HARD_TACKLER'],
  ],
  [
    [
      'PLT_34',
      'PLT_37',
      'NATURAL_LEADER',
      'MODEL_PRO',
      'SENIOR_MENTOR',
      'TR_PL_COM_LEADER',
      'TR_PL_RAR_CAPTAIN',
    ],
    ['PLT_41', 'PLT_43', 'HOT_HEADED', 'HIGH_EGO', 'TR_PL_COM_HOTHEAD'],
  ],
  [
    ['PLT_40', 'CLUB_LOYALIST'],
    ['PLT_45', 'MERCENARY'],
  ],
  [
    ['PLT_35', 'BIG_GAME_PLAYER', 'PLT_17'],
    ['PLT_44', 'INCONSISTENT', 'TR_PL_COM_STREAKY'],
  ],
  [
    ['PLT_13', 'CLINICAL_FINISHER', 'TR_PL_COM_POACHER', 'TR_PL_RAR_CLINICAL'],
    ['PLT_43', 'HIGH_EGO', 'INCONSISTENT', 'TR_PL_COM_STREAKY'],
  ],
  [
    ['PLT_01', 'PLT_24'],
    ['PLT_26', 'TR_PL_COM_PRESS_HUNTER', 'TR_PL_RAR_GEGENPRESS_ACE'],
  ],
];

export function arePlayerTraitsMutuallyExclusive(idA: string, idB: string): boolean {
  if (idA === idB) return true;
  const eqA = CANONICAL_EQUIVALENCE_KEY[idA];
  const eqB = CANONICAL_EQUIVALENCE_KEY[idB];
  if (eqA && eqB && eqA === eqB) return true;

  for (const [groupA, groupB] of MUTUAL_EXCLUSION_PAIRS) {
    const aInA = groupA.includes(idA);
    const aInB = groupB.includes(idA);
    const bInA = groupA.includes(idB);
    const bInB = groupB.includes(idB);
    if ((aInA && bInB) || (aInB && bInA)) {
      return true;
    }
  }
  return false;
}

export const PHYSICAL_TO_MENTAL_CONVERSION_MAP: Record<
  string,
  { targetId: string; reason: string }
> = {
  PLT_07: {
    targetId: 'PLT_05',
    reason: 'Adaptasi usia 31+: mengubah gaya lari sayap menjadi umpan silang dini akurat.',
  },
  PLT_08: {
    targetId: 'PLT_11',
    reason: 'Adaptasi usia 31+: mengandalkan penempatan posisi & pantulan bola cerdas.',
  },
  PLT_12: {
    targetId: 'PLT_09',
    reason: 'Adaptasi usia 31+: beralih dari jelajah fisik ke penghubung sirkulasi lini tengah.',
  },
  PLT_22: {
    targetId: 'PLT_23',
    reason: 'Adaptasi usia 31+: mengganti tekel agresif dengan pembacaan posisi bertahan disiplin.',
  },
  PLT_26: {
    targetId: 'PLT_01',
    reason: 'Adaptasi usia 31+: bertransisi dari pressing fisik menuju pengatur tempo permainan.',
  },
  PLT_36: {
    targetId: 'PLT_01',
    reason: 'Adaptasi usia 31+: menghemat stamina fisik menjadi kontrol ritme pengatur tempo.',
  },
  ENGINE_STAMINA: {
    targetId: 'PLT_01',
    reason: 'Adaptasi usia 31+: pengalaman menggantikan daya jelajah fisik dengan pengatur tempo.',
  },
  TR_PL_COM_ENGINE: {
    targetId: 'PLT_01',
    reason: 'Adaptasi usia 31+: bertransformasi dari mesin lari menjadi pengatur tempo taktis.',
  },
  TR_PL_RAR_METRONOME: {
    targetId: 'PLT_34',
    reason: 'Adaptasi usia 31+: kematangan lapangan berbuah jiwa kepemimpinan karismatik.',
  },
  TR_PL_COM_PRESS_HUNTER: {
    targetId: 'PLT_24',
    reason: 'Adaptasi usia 31+: beralih dari pemburu pressing menjadi jangkar pertahanan posisi.',
  },
  TR_PL_RAR_GEGENPRESS_ACE: {
    targetId: 'PLT_24',
    reason: 'Adaptasi usia 31+: pengalaman pressing dialihkan ke pengendalian ruang jangkar.',
  },
};

export function enforcePlayerTraitCapAndExclusions<T extends { id: string }>(
  traits: T[],
  preferLatest = true
): T[] {
  const ordered = preferLatest ? [...traits].reverse() : [...traits];
  const kept: T[] = [];
  let gameplayCount = 0;
  let mentalCount = 0;

  for (const item of ordered) {
    if (!item || !item.id) continue;
    const hasConflict = kept.some((k) => arePlayerTraitsMutuallyExclusive(k.id, item.id));
    if (hasConflict) continue;

    const slot = classifyPlayerTraitSlot(item.id);
    if (slot === 'MENTAL') {
      if (mentalCount >= PLAYER_TRAIT_MAX_MENTAL) continue;
      mentalCount += 1;
    } else {
      if (gameplayCount >= PLAYER_TRAIT_MAX_GAMEPLAY) continue;
      gameplayCount += 1;
    }
    kept.push(item);
    if (kept.length >= PLAYER_TRAIT_MAX_TOTAL) break;
  }

  return preferLatest ? kept.reverse() : kept;
}

/**
 * Memilih 1-3 trait katalog PLT_* unik sesuai profil pemain (maks. 2 Gameplay + 1 Mental, bebas konflik)
 */
export function pickCatalogPlayerTraitIds(params: {
  id: string;
  name: string;
  primaryPosition: string;
  overall: number;
  age: number;
  shooting?: number;
  physical?: number;
  aggression?: number;
  yearsWithClub?: number;
  potential?: number;
}): string[] {
  const h = hashString(`${params.id}:${params.name}`);
  const primaryId = pickCatalogPlayerTraitId(params);
  const picked: string[] = [primaryId];
  const pushUnique = (tid: string) => {
    if (
      MASTER_TRAIT_BY_ID[tid] &&
      !picked.some((existingId) => arePlayerTraitsMutuallyExclusive(existingId, tid))
    ) {
      picked.push(tid);
    }
  };

  const pos = (params.primaryPosition || 'CM').toUpperCase();
  const shooting = params.shooting ?? 65;
  const physical = params.physical ?? 70;
  const aggression = params.aggression ?? 60;
  const yearsWithClub = params.yearsWithClub ?? 2;
  const potential = params.potential ?? params.overall + 3;

  if (
    (pos === 'ST' || pos === 'CF' || pos === 'LW' || pos === 'RW' || pos === 'CAM') &&
    shooting >= 80
  ) {
    pushUnique('PLT_13');
  } else if (params.overall >= 84 && h % 2 === 0) {
    pushUnique('PLT_35');
  } else if (physical >= 82 && params.age <= 30 && h % 3 === 0) {
    pushUnique('PLT_36');
  } else if (params.age >= 28 && params.overall >= 80 && h % 4 === 1) {
    pushUnique('PLT_34');
  } else if (yearsWithClub >= 4 || (params.age >= 29 && h % 5 === 2)) {
    pushUnique('PLT_40');
  } else if (params.age <= 22 && potential - params.overall >= 7) {
    pushUnique('PLT_37');
  } else if (aggression >= 80 || (aggression >= 74 && h % 4 === 0)) {
    pushUnique('PLT_41');
  } else if (params.overall >= 83 && yearsWithClub <= 2 && h % 7 === 0) {
    pushUnique('PLT_45');
  } else if (params.age >= 29 && physical <= 65 && h % 5 === 0) {
    pushUnique('PLT_42');
  } else if (params.overall >= 82 && params.age <= 27 && h % 9 === 0) {
    pushUnique('PLT_43');
  } else if (params.overall >= 78 && h % 2 === 1) {
    const bonusPool =
      pos === 'GK'
        ? ['PLT_30', 'PLT_33', 'PLT_34', 'PLT_37']
        : ['PLT_34', 'PLT_35', 'PLT_36', 'PLT_37', 'PLT_39', 'PLT_40'];
    pushUnique(bonusPool[h % bonusPool.length]);
  }

  return enforcePlayerTraitCapAndExclusions(
    picked.map((id) => ({ id })),
    false
  ).map((x) => x.id);
}

/**
 * Memilih trait katalog 100 spesifik pelatih
 */
export function pickCatalogCoachTraitId(params: {
  coachId: string;
  name: string;
  preferredTactic?: string;
  preferredPhilosophy?: string;
}): string {
  const h = hashString(`${params.coachId}:${params.name}`);
  const desc = `${params.preferredTactic ?? ''} ${params.preferredPhilosophy ?? ''}`.toLowerCase();

  if (desc.includes('gegen') || desc.includes('press')) return 'COT_01';
  if (desc.includes('tiki') || desc.includes('possess') || desc.includes('total')) return 'COT_02';
  if (desc.includes('caten') || desc.includes('park') || desc.includes('defens')) return 'COT_03';
  if (desc.includes('counter') || desc.includes('direct')) return 'COT_04';

  const pool = ['COT_05', 'COT_06', 'COT_07', 'COT_08', 'COT_09', 'COT_11', 'COT_13', 'COT_15', 'COT_16', 'COT_17'];
  return pool[h % pool.length];
}

/**
 * Memilih tepat 2 trait katalog COT_* unik sesuai profil pelatih
 */
export function pickCatalogCoachTraitIds(params: {
  coachId: string;
  name: string;
  tacticalRating?: number;
  playerDevelopment?: number;
  preferredTactic?: string;
  preferredPhilosophy?: string;
  aggressionRating?: number;
}): string[] {
  const h = hashString(`${params.coachId}:${params.name}`);
  const primaryId = pickCatalogCoachTraitId(params);
  const picked: string[] = [primaryId];
  const pushUnique = (tid: string) => {
    if (MASTER_TRAIT_BY_ID[tid] && !picked.includes(tid)) {
      picked.push(tid);
    }
  };

  if ((params.tacticalRating ?? 78) >= 84 || h % 4 === 0) {
    pushUnique('COT_12');
  }
  if ((params.playerDevelopment ?? 76) >= 82 || h % 5 === 1) {
    pushUnique('COT_05');
  }
  if ((params.aggressionRating ?? 55) >= 74 || h % 7 === 0) {
    pushUnique('COT_19');
  }

  const secondaryPool = [
    'COT_07',
    'COT_08',
    'COT_10',
    'COT_11',
    'COT_12',
    'COT_13',
    'COT_14',
    'COT_15',
    'COT_16',
    'COT_17',
    'COT_20',
  ];
  let idx = h % secondaryPool.length;
  while (picked.length < 2) {
    pushUnique(secondaryPool[idx % secondaryPool.length]);
    idx += 1;
  }

  return picked;
}

/**
 * Memilih trait katalog 100 spesifik Presiden Klub (PRT_01 - PRT_20)
 */
export function pickCatalogPresidentTraitId(params: {
  clubId: string;
  presidentName: string;
  marketTier?: string;
  fanaticism?: number;
}): string {
  const { clubId, presidentName, marketTier = 'MID_TABLE', fanaticism = 75 } = params;
  const h = hashString(`${clubId}:${presidentName}`);

  if (marketTier === 'ELITE') {
    const pool = ['PRT_01', 'PRT_04', 'PRT_07', 'PRT_10', 'PRT_15', 'PRT_16'];
    return pool[h % pool.length];
  }
  if (marketTier === 'CONTENDER') {
    const pool =
      fanaticism >= 85
        ? ['PRT_05', 'PRT_08', 'PRT_10', 'PRT_13', 'PRT_14']
        : ['PRT_04', 'PRT_06', 'PRT_09', 'PRT_14', 'PRT_16'];
    return pool[h % pool.length];
  }
  if (marketTier === 'CHALLENGER') {
    const pool = ['PRT_02', 'PRT_03', 'PRT_06', 'PRT_08', 'PRT_11', 'PRT_12'];
    return pool[h % pool.length];
  }
  const midPool = ['PRT_02', 'PRT_03', 'PRT_06', 'PRT_09', 'PRT_11', 'PRT_12', 'PRT_13', 'PRT_14'];
  return midPool[h % midPool.length];
}

/**
 * Memilih tepat 2 trait katalog PRT_* unik sesuai profil Presiden Klub
 */
export function pickCatalogPresidentTraitIds(params: {
  clubId: string;
  presidentName: string;
  marketTier?: string;
  fanaticism?: number;
}): string[] {
  const { clubId, presidentName, marketTier = 'MID_TABLE', fanaticism = 75 } = params;
  const h = hashString(`${clubId}:${presidentName}:p2`);
  const primaryId = pickCatalogPresidentTraitId(params);
  const picked: string[] = [primaryId];
  const pushUnique = (tid: string) => {
    if (MASTER_TRAIT_BY_ID[tid] && !picked.includes(tid)) {
      picked.push(tid);
    }
  };

  if (marketTier === 'ELITE') {
    const secondPool =
      fanaticism >= 88
        ? ['PRT_10', 'PRT_17', 'PRT_15', 'PRT_04']
        : ['PRT_12', 'PRT_07', 'PRT_16', 'PRT_11'];
    pushUnique(secondPool[h % secondPool.length]);
  } else if (marketTier === 'CONTENDER') {
    const secondPool = ['PRT_03', 'PRT_02', 'PRT_06', 'PRT_12', 'PRT_14'];
    pushUnique(secondPool[h % secondPool.length]);
  } else if (marketTier === 'CHALLENGER') {
    const secondPool = ['PRT_02', 'PRT_03', 'PRT_08', 'PRT_09', 'PRT_19'];
    pushUnique(secondPool[h % secondPool.length]);
  } else {
    const secondPool = ['PRT_06', 'PRT_09', 'PRT_11', 'PRT_13', 'PRT_17'];
    pushUnique(secondPool[h % secondPool.length]);
  }

  const fallbackPool = ['PRT_06', 'PRT_09', 'PRT_11', 'PRT_12', 'PRT_14'];
  let idx = h % fallbackPool.length;
  while (picked.length < 2) {
    pushUnique(fallbackPool[idx % fallbackPool.length]);
    idx += 1;
  }

  return picked;
}

/**
 * Mengumpulkan semua ID trait aktif klub (pemain XI, pelatih, presiden, suporter)
 * termasuk pemetaan otomatis dari trait lama ke katalog 100
 */
export function collectClubActiveCatalogTraitIds(params: {
  clubId: string;
  clubName: string;
  supporterFanaticism?: number;
  marketTier?: string;
  presidentTraitIds?: string[];
  coachTraitIds?: string[];
  startingElevenTraitIds?: string[];
  includeSupporterTraits?: boolean;
}): string[] {
  const unique = new Set<string>();
  const addId = (rawId: string) => {
    if (MASTER_TRAIT_BY_ID[rawId]) {
      unique.add(rawId);
      return;
    }
    const mapped = LEGACY_TO_MASTER_TRAIT_ID[rawId];
    if (mapped) unique.add(mapped);
  };

  for (const id of params.presidentTraitIds ?? []) addId(id);
  for (const id of params.coachTraitIds ?? []) addId(id);
  for (const id of params.startingElevenTraitIds ?? []) addId(id);

  if (params.includeSupporterTraits !== false) {
    const supporterTraits = deriveSupporterTraitsForClub({
      id: params.clubId,
      name: params.clubName,
      supporterFanaticism: params.supporterFanaticism,
      marketTier: params.marketTier,
    });
    for (const st of supporterTraits) unique.add(st.id);
  }

  return Array.from(unique);
}

/**
 * Agregasi ringan efek logis berdasarkan daftar ID trait (tanpa membutuhkan array pemain penuh)
 */
export function aggregateCatalogEffectsForIds(
  activeTraitIds: string[]
): Required<LogicalTraitModifiers> {
  const traitMap = MASTER_TRAIT_BY_ID;

  const totals: Required<LogicalTraitModifiers> = {
    xgAttackDelta: 0,
    xgDefenseDelta: 0,
    passAccuracyDelta: 0,
    dribbleSuccessDelta: 0,
    tackleWinDelta: 0,
    setPieceBonus: 0,
    staminaDrainMultiplier: 1,
    injuryRiskMultiplier: 1,
    cardRiskMultiplier: 1,
    bigMatchRatingBonus: 0,
    youthGrowthMultiplier: 1,
    moraleWeeklyDelta: 0,
    boardTrustWeeklyDelta: 0,
    supporterMoodWeeklyDelta: 0,
    salaryDemandMultiplier: 1,
    commercialIncomeWeekly: 0,
    homeCrowdAdvantageBonus: 0,
  };

  for (const rawId of activeTraitIds) {
    const def =
      traitMap[rawId] ??
      traitMap[LEGACY_TO_MASTER_TRAIT_ID[rawId] ?? ''];
    if (!def) continue;
    const m = def.modifiers;

    totals.xgAttackDelta += m.xgAttackDelta ?? 0;
    totals.xgDefenseDelta += m.xgDefenseDelta ?? 0;
    totals.passAccuracyDelta += m.passAccuracyDelta ?? 0;
    totals.dribbleSuccessDelta += m.dribbleSuccessDelta ?? 0;
    totals.tackleWinDelta += m.tackleWinDelta ?? 0;
    totals.setPieceBonus += m.setPieceBonus ?? 0;
    totals.bigMatchRatingBonus += m.bigMatchRatingBonus ?? 0;
    totals.moraleWeeklyDelta += m.moraleWeeklyDelta ?? 0;
    totals.boardTrustWeeklyDelta += m.boardTrustWeeklyDelta ?? 0;
    totals.supporterMoodWeeklyDelta += m.supporterMoodWeeklyDelta ?? 0;
    totals.commercialIncomeWeekly += m.commercialIncomeWeekly ?? 0;
    totals.homeCrowdAdvantageBonus += m.homeCrowdAdvantageBonus ?? 0;

    if (m.staminaDrainMultiplier) totals.staminaDrainMultiplier *= m.staminaDrainMultiplier;
    if (m.injuryRiskMultiplier) totals.injuryRiskMultiplier *= m.injuryRiskMultiplier;
    if (m.cardRiskMultiplier) totals.cardRiskMultiplier *= m.cardRiskMultiplier;
    if (m.youthGrowthMultiplier) totals.youthGrowthMultiplier *= m.youthGrowthMultiplier;
    if (m.salaryDemandMultiplier) totals.salaryDemandMultiplier *= m.salaryDemandMultiplier;
  }

  // Batasi akumulasi agar tetap berupa mikro-modifier situasional (+2% s/d +4.5%)
  totals.xgAttackDelta = Math.max(-0.04, Math.min(0.045, totals.xgAttackDelta * 0.22));
  totals.xgDefenseDelta = Math.max(-0.045, Math.min(0.04, totals.xgDefenseDelta * 0.22));
  totals.passAccuracyDelta = Math.max(-4, Math.min(4.5, totals.passAccuracyDelta * 0.35));
  totals.dribbleSuccessDelta = Math.max(-4, Math.min(4.5, totals.dribbleSuccessDelta * 0.35));
  totals.tackleWinDelta = Math.max(-4, Math.min(4.5, totals.tackleWinDelta * 0.35));
  totals.setPieceBonus = Math.max(-3, Math.min(4.5, totals.setPieceBonus * 0.22));
  totals.staminaDrainMultiplier = Math.max(0.85, Math.min(1.18, totals.staminaDrainMultiplier));
  totals.injuryRiskMultiplier = Math.max(0.75, Math.min(1.30, totals.injuryRiskMultiplier));
  totals.cardRiskMultiplier = Math.max(0.75, Math.min(1.35, totals.cardRiskMultiplier));
  totals.youthGrowthMultiplier = Math.max(0.85, Math.min(1.35, totals.youthGrowthMultiplier));
  totals.salaryDemandMultiplier = Math.max(0.85, Math.min(1.22, totals.salaryDemandMultiplier));
  totals.commercialIncomeWeekly = Math.max(-0.35, Math.min(0.95, totals.commercialIncomeWeekly));
  totals.homeCrowdAdvantageBonus = Math.max(-0.03, Math.min(0.045, totals.homeCrowdAdvantageBonus * 0.45));

  return totals;
}

/**
 * PENGHITUNG AKUMULASI KONSEKUENSI LOGIS DARI SELURUH TRAIT AKTIF KLUB
 */
export function aggregateClubLogicalTraitEffects(params: {
  club: Pick<ClubEntity, 'id' | 'name'>;
  startingEleven: DynastyPlayerEntity[];
  activeTraitIds: string[]; // Gabungan trait pemain inti, pelatih, presiden, & suporter
}): Required<LogicalTraitModifiers> {
  return aggregateCatalogEffectsForIds(params.activeTraitIds);
}
