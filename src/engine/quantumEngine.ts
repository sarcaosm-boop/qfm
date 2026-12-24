// src/engine/quantumEngine.ts

import type { CommentaryVoiceEmotion } from '../utils/androidBridge';
import type { PlayerContract } from './cbaCapAndDraftEngine';
import type { SquadTier } from './contractRolloverEngine';
import {
  getPositionFitMultiplier,
  type DynastyPlayerEntity,
  type TacticalPosition,
} from '../types/dynasty';
export type { TacticalPosition };
import type { LineupSlotAssignment } from './narrativeAdapter';
import {
  computeCoachTraitModifiers,
  computePlayerTraitModifiers,
  type DynamicTrait,
} from './dynamicTraitsAndSalaryEngine';
import {
  computeNationalTeamChemistry,
  generatePositionalMatchTechnicalStats,
  type PlayerSeasonTechnicalTotals,
} from './squadAndStatsCoreEngine';
import {
  aggregateCatalogEffectsForIds,
  collectClubActiveCatalogTraitIds,
  type LogicalTraitModifiers,
} from '../data/masterTraits100Catalog';
import {
  createInitialMatchMomentumState,
  generateLiveCommentaryEvent,
  getLiveMomentumXgMultiplier,
  type CommentaryIntensity,
  type LiveMatchMomentumState,
  type MatchCommentaryEventType,
} from '../data/matchCommentary100Engine';
import {
  createInitialInMatchDisciplineState,
  evaluateInMatchInjuryIncident,
  evaluateMatchCardIncident,
  evaluateVarReviewIncident,
  sanitizeAndVerifyDisplayText,
  type InMatchDisciplineAndMedicalState,
} from './matchDisciplineVarTouchlineEngine';
import { aggregateUnlimitedEntityTraits } from './organicProgressionAndTraitsEngine';
import { auditAndVerifyDisplayCopy } from '../data/pressConference25Engine';
import { resolveGoalAttemptWithVarSync } from './varMomentumAndMedicalFix';
import {
  FITNESS_THRESHOLDS,
  computeStaminaPerformanceMultiplier,
  computeStartingFatigueStrainFactor,
  getPositionExertionFactor,
} from './fitnessSystem';
import {
  generateAutonomousCoachDirectives,
  type CoachDirectivesMatchSummary,
} from './coachInMatchDirectivesEngine';
import {
  aggregateRefereeTraitModifiers,
  assignRotatedMatchReferee,
  evaluateMatchRefereeScrutiny,
  type MatchRefereeProfile,
  type MatchRefereeScrutinyReport,
} from './refereeScrutinyEngine';
import type { CoachRotationMatchReport } from './coachRotationEngine';

export type PositionCode =
  | 'GK'
  | 'CB'
  | 'LB'
  | 'RB'
  | 'CDM'
  | 'CM'
  | 'CAM'
  | 'LW'
  | 'RW'
  | 'CF'
  | 'ST';

export type PitchZone =
  | 'GK'
  | 'DEF_LEFT'
  | 'DEF_CENTER'
  | 'DEF_RIGHT'
  | 'MID_CENTER'
  | 'ATT_LEFT'
  | 'ATT_CENTER'
  | 'ATT_RIGHT';

export type GoalProcessType =
  | 'PLACING_FINESSE'
  | 'HEADER'
  | 'SOLO_DRIBBLE'
  | 'LONG_RANGE_SCREAMER'
  | 'TAP_IN_CUTBACK'
  | 'VOLLEY_FIRST_TIME'
  | 'FREE_KICK_DIRECT'
  | 'COUNTER_ATTACK'
  | 'SET_PIECE_SCRAMBLE'
  | 'PENALTY'
  | 'OWN_GOAL';

export type TipCategory =
  | 'TAKTIK'
  | 'SKUAD'
  | 'PELATIH'
  | 'PERTANDINGAN'
  | 'DISIPLIN'
  | 'SUPORTER';

export interface SystemMechanicTip {
  id: string;
  number: number;
  category: TipCategory;
  title: string;
  fyiText: string;
  proTip: string;
}

export const SYSTEM_MECHANICS_FYI_TIPS: SystemMechanicTip[] = [
  {
    id: 'tip_01',
    number: 1,
    category: 'TAKTIK',
    title: 'Bahaya Taktik yang Terlalu Monoton',
    fyiText:
      'Memakai gaya main yang sama terus-menerus memang membuat tim semakin padu, tetapi lama-kelamaan lawan bisa membaca pola serangan Anda dengan mudah.',
    proTip:
      'Sesekali rotasi di antara taktik andalan Anda agar rencana permainan tetap segar dan sulit ditebak.',
  },
  {
    id: 'tip_02',
    number: 2,
    category: 'SUPORTER',
    title: 'Energi & Tekanan Stadion Kandang',
    fyiText:
      'Bermain di depan pendukung yang fanatik mengangkat keberanian pemain saat menyerang, namun kekalahan memalukan di kandang sendiri bisa meruntuhkan rasa percaya diri ruang ganti.',
    proTip:
      'Tampilkan permainan berani dan terorganisasi di laga kandang untuk mengubah gemuruh tribun menjadi senjata.',
  },
  {
    id: 'tip_03',
    number: 3,
    category: 'SKUAD',
    title: 'Wibawa Sang Kapten di Lapangan',
    fyiText:
      'Seorang kapten sejati bukan hanya memberi contoh lewat aksi individu, melainkan juga menjaga ketenangan rekan setim terutama pemain muda saat pertandingan memanas.',
    proTip:
      'Percayakan ban kapten kepada sosok berpengalaman dan berkualitas yang rutin menjadi starter.',
  },
  {
    id: 'tip_04',
    number: 4,
    category: 'PELATIH',
    title: 'Adaptasi Pelatih pada Skema Baru',
    fyiText:
      'Semakin sering sebuah formasi atau taktik dimainkan dalam pertandingan resmi, semakin dalam pula pemahaman pelatih hingga skema itu menjadi ciri khas alaminya.',
    proTip:
      'Bersabarlah ketika mencoba gaya baru—beri waktu beberapa laga agar tim dan pelatih benar-benar menyatu.',
  },
  {
    id: 'tip_05',
    number: 5,
    category: 'PERTANDINGAN',
    title: 'Pergantian Darurat di Babak Pertama',
    fyiText:
      'Jika pemain lapangan dipaksa bermain dalam kondisi fisik terkuras, pelatih dapat terpaksa menariknya lebih cepat di babak pertama demi menyelamatkan ritme tim—semakin parah lelahnya, semakin dini ia ditarik.',
    proTip:
      'Periksa kebugaran sebelum kickoff; hanya penjaga gawang yang aman dari pergantian kelelahan dini.',
  },
  {
    id: 'tip_06',
    number: 6,
    category: 'SKUAD',
    title: 'Chemistry dari Klub Asal yang Sama',
    fyiText:
      'Pemain yang pernah tumbuh atau berbagi ruang ganti di klub yang sama cenderung lebih cepat saling memahami pergerakan tanpa bola di lapangan.',
    proTip:
      'Memadukan beberapa pemain dengan latar klub serupa membantu aliran umpan dan kekompakan tim.',
  },
  {
    id: 'tip_07',
    number: 7,
    category: 'DISIPLIN',
    title: 'Risiko Permainan Terlalu Keras',
    fyiText:
      'Gaya bermain yang sangat agresif mampu menekan fisik dan mental lawan, tetapi tekel berlebihan juga memperbesar peluang cedera benturan maupun hukuman kartu.',
    proTip:
      'Gunakan intensitas tinggi secara bijak dan siapkan pelatih tenang agar emosi tim tetap terkendali.',
  },
  {
    id: 'tip_08',
    number: 8,
    category: 'SUPORTER',
    title: 'Intimidasi Tribun di Laga Tandang',
    fyiText:
      'Atmosfer stadion lawan yang membara kerap membuat pemain tamu yang sedang kurang percaya diri tampil ragu-ragu dan mudah kehilangan bola.',
    proTip:
      'Prioritaskan pemain bermental kuat dan berpengalaman saat melawat ke markas klub berpendukung fanatik.',
  },
  {
    id: 'tip_09',
    number: 9,
    category: 'TAKTIK',
    title: 'Memaksakan Serangan Sayap Tanpa Winger',
    fyiText:
      'Mengandalkan permainan melebar dalam formasi sempit tanpa pemain sayap alami membuat alur serangan tersendat dan ruang kosong sulit dieksploitasi.',
    proTip:
      'Selaraskan gaya bermain melebar dengan formasi yang benar-benar memberi lebar di sisi kiri dan kanan.',
  },
  {
    id: 'tip_10',
    number: 10,
    category: 'SKUAD',
    title: 'Kehilangan Pemimpin di Lapangan',
    fyiText:
      'Ketika kapten utama dan wakilnya sama-sama absen dari susunan pemain, koordinasi antarlini mudah goyah terutama pada momen-momen krusial.',
    proTip:
      'Tunjuk wakil kapten dari pemain rotasi yang sering turun saat kapten utama sedang diistirahatkan.',
  },
  {
    id: 'tip_11',
    number: 11,
    category: 'PELATIH',
    title: 'Skema yang Lama Ditinggalkan',
    fyiText:
      'Rencana permainan di luar keahlian alami pelatih yang terlalu lama tidak dipakai bisa terasa kaku ketika suatu saat terpaksa digunakan kembali.',
    proTip:
      'Sesekali hidupkan kembali formasi alternatif Anda agar pemahaman taktis tim tidak tumpul.',
  },
  {
    id: 'tip_12',
    number: 12,
    category: 'PERTANDINGAN',
    title: 'Tenaga Segar di Babak Kedua',
    fyiText:
      'Memasukkan pemain pengganti yang bugar pada babak kedua memberi dorongan tenaga baru saat pertahanan lawan mulai kepayahan mengejar bola.',
    proTip:
      'Pastikan bangku cadangan Anda selalu diisi kombinasi bek, gelandang, dan penyerang yang benar-benar siap tempur.',
  },
  {
    id: 'tip_13',
    number: 13,
    category: 'SKUAD',
    title: 'Bahaya Memaksakan Pemain Lelah',
    fyiText:
      'Menurunkan pemain yang belum pulih dari laga sebelumnya bukan hanya menurunkan kualitas duelnya, melainkan juga memaksa pelatih mengorbankan slot pergantian lebih awal.',
    proTip:
      'Berani merotasi pemain inti yang tampak kelelahan jauh lebih menguntungkan untuk jangka panjang musim.',
  },
  {
    id: 'tip_14',
    number: 14,
    category: 'DISIPLIN',
    title: 'Ancaman Akumulasi Kartu Kuning',
    fyiText:
      'Koleksi kartu kuning yang terus menumpuk pada akhirnya berujung larangan bertanding di pekan penting yang tidak bisa diganggu gugat.',
    proTip:
      'Pantau catatan disiplin bek dan gelandang bertahan Anda menjelang partai besar.',
  },
  {
    id: 'tip_15',
    number: 15,
    category: 'PERTANDINGAN',
    title: 'Penguasaan Bola Bukan Segalanya',
    fyiText:
      'Dominasi lini tengah memang menentukan siapa yang lebih sering memegang bola, namun pertandingan tetap dimenangkan oleh tim yang paling tajam memanfaatkan peluang.',
    proTip:
      'Jangan ragu bermain lebih langsung dan efisien bila lawan memiliki gelandang yang lebih teknis.',
  },
  {
    id: 'tip_16',
    number: 16,
    category: 'SKUAD',
    title: 'Menit Bermain Mengasah Bakat Muda',
    fyiText:
      'Pemain muda berkembang paling cepat ketika rutin merasakan tekanan pertandingan sesungguhnya dan tampil solid di lapangan.',
    proTip:
      'Beri kesempatan bertahap kepada wonderkid Anda agar kualitasnya melonjak seiring berjalannya musim.',
  },
  {
    id: 'tip_17',
    number: 17,
    category: 'SKUAD',
    title: 'Manajemen Energi Pemain Senior',
    fyiText:
      'Pemain veteran membawa ketenangan dan pengalaman berharga, namun mereka cenderung lebih cepat terkuras dan butuh waktu pemulihan lebih lama setelah laga berat.',
    proTip:
      'Simpan tenaga pemain senior Anda untuk duel penentuan atau turunkan sebagai pembeda di akhir laga.',
  },
  {
    id: 'tip_18',
    number: 18,
    category: 'TAKTIK',
    title: 'Risiko Garis Pertahanan Tinggi',
    fyiText:
      'Garis pertahanan yang berani naik memang ampuh menjebak lawan dalam posisi offside, tetapi satu kesalahan koordinasi bisa membuka ruang lebar di belakang bek.',
    proTip:
      'Pastikan barisan bek tengah sedang bugar dan padu sebelum menerapkan garis pertahanan tinggi.',
  },
  {
    id: 'tip_19',
    number: 19,
    category: 'PERTANDINGAN',
    title: 'Pemecah Kebuntuan dari Luar Kotak',
    fyiText:
      'Menghadapi pertahanan berlapis yang rapat sering kali membutuhkan keberanian melepas tembakan jarak jauh saat kaki pemain masih bertenaga.',
    proTip:
      'Gelandang serang yang bugar adalah kunci membuka pintu gawang lawan yang memilih bertahan total.',
  },
  {
    id: 'tip_20',
    number: 20,
    category: 'SKUAD',
    title: 'Kesepahaman Rekan Senegara',
    fyiText:
      'Komunikasi yang cair di antara pemain satu negara membantu mereka menjaga jarak antarlini dan membangun serangan dengan lebih mulus.',
    proTip:
      'Membangun inti skuad dari beberapa pemain berlatar budaya sepak bola serupa dapat memperkuat harmoni.',
  },
  {
    id: 'tip_21',
    number: 21,
    category: 'SUPORTER',
    title: 'Benteng-Benteng Paling Angker',
    fyiText:
      'Beberapa stadion Eropa terkenal dengan koreografi dan nyanyian tanpa henti yang sanggup menaikkan semangat tuan rumah sekaligus menekan nyali tamu.',
    proTip:
      'Persiapkan mental terbaik Anda sebelum memasuki jadwal tandang berat ke stadion ikonik.',
  },
  {
    id: 'tip_22',
    number: 22,
    category: 'PERTANDINGAN',
    title: 'Ancaman Umpan Silang dan Cutback',
    fyiText:
      'Ketika tim Anda unggul jauh dalam duel di sektor sayap, peluang berbahaya jauh lebih sering lahir lewat umpan tarik mendatar atau sundulan di tiang jauh.',
    proTip:
      'Pasang penyerang tengah yang tajam di kotak penalti untuk menyambut pasokan bola dari sisi tepi.',
  },
  {
    id: 'tip_23',
    number: 23,
    category: 'PELATIH',
    title: 'Evolusi Filosofi Sang Manajer',
    fyiText:
      'Pelatih pun bisa berevolusi; jika terus sukses dengan pendekatan baru yang konsisten, lambat laun gaya tersebut menjadi identitas utama barunya.',
    proTip:
      'Konsistensi hasil positif membuka ruang bagi Anda membentuk ulang karakter bermain klub.',
  },
  {
    id: 'tip_24',
    number: 24,
    category: 'DISIPLIN',
    title: 'Bahaya Bek Lelah di Kotak Penalti',
    fyiText:
      'Pemain bertahan yang kelelahan dan sudah emosional jauh lebih rentan melakukan pelanggaran ceroboh ketika dipaksa menghadapi serangan bertubi-tubi.',
    proTip:
      'Jangan ragu mengganti bek yang sudah mengantongi kartu kuning atau terlihat tertinggal saat adu lari.',
  },
  {
    id: 'tip_25',
    number: 25,
    category: 'SKUAD',
    title: 'Masa Adaptasi Pemain Baru',
    fyiText:
      'Pemain yang baru tiba di ruang ganti membutuhkan beberapa pekan untuk memahami kebiasaan rekan setim dan tuntutan skema pelatih.',
    proTip:
      'Dampingi rekrutan anyar dengan pemain senior berpengalaman agar proses menyatunya lebih lancar.',
  },
  {
    id: 'tip_26',
    number: 26,
    category: 'PERTANDINGAN',
    title: 'Drama Menit-Menit Akhir',
    fyiText:
      'Menjelang peluit panjang, kelelahan fisik dan ketegangan mental membuat konsentrasi kedua tim rawan runtuh sehingga gol penentu sering lahir di akhir laga.',
    proTip:
      'Pertahankan sosok pemimpin tenang di lapangan saat mengamankan keunggulan tipis di babak kedua.',
  },
  {
    id: 'tip_27',
    number: 27,
    category: 'SKUAD',
    title: 'Pentingnya Bermain di Posisi Alami',
    fyiText:
      'Pemain tampil paling meyakinkan di posisi aslinya; posisi alternatif masih cukup dapat diandalkan, sedangkan memaksanya di peran yang asing akan memotong ketajamannya.',
    proTip:
      'Manfaatkan pemain serbabisa saat badai cedera melanda dibanding mengorbankan pemain ke posisi yang tidak dikuasainya.',
  },
  {
    id: 'tip_28',
    number: 28,
    category: 'TAKTIK',
    title: 'Umpan Pendek vs Permainan Langsung',
    fyiText:
      'Gaya umpan pendek menjaga ritme dan akurasi aliran bola, sementara umpan panjang mempercepat perpindahan serangan meski lebih berisiko direbut lawan.',
    proTip:
      'Sesuaikan gaya distribusi bola dengan keunggulan teknis gelandang yang Anda miliki.',
  },
  {
    id: 'tip_29',
    number: 29,
    category: 'SKUAD',
    title: 'Moral Selalu Bisa Pulih',
    fyiText:
      'Suasana ruang ganti bersifat dinamis; tren buruk memang menyakitkan, tetapi satu hasil besar bisa langsung membalikkan kepercayaan diri tim.',
    proTip:
      'Tetap tenang saat menghadapi periode sulit dan cari momentum kebangkitan di pertandingan yang lebih bersahabat.',
  },
  {
    id: 'tip_30',
    number: 30,
    category: 'DISIPLIN',
    title: 'Petaka Bermain dengan Sepuluh Orang',
    fyiText:
      'Kehilangan satu pemain karena kartu merah langsung mengubah wajah pertandingan—tim Anda terpaksa mundur lebih dalam dan kesulitan membangun serangan.',
    proTip:
      'Waspadai pemain bertemperamen panas saat tensi laga meningkat atau ketika menghadapi derbi.',
  },
  {
    id: 'tip_31',
    number: 31,
    category: 'PERTANDINGAN',
    title: 'Sorotan Pemain Terbaik Laga',
    fyiText:
      'Gelar pemain terbaik jatuh kepada sosok yang tampil menentukan cukup lama, menjaga sportivitas, dan terhindar dari kesalahan fatal sepanjang laga.',
    proTip:
      'Penampilan konsisten di kedua sisi lapangan sering kali lebih dihargai daripada satu momen kebetulan.',
  },
  {
    id: 'tip_32',
    number: 32,
    category: 'SUPORTER',
    title: 'Siulan Tribun Saat Tampil Pasif',
    fyiText:
      'Pendukung setia mengharapkan kebanggaan dan identitas; bila tim tampil terlalu pasif atau tumbang telak di kandang, rasa kecewa publik segera terasa di lapangan.',
    proTip:
      'Selaraskan gaya bermain Anda dengan karakter klub agar mendapat dukungan penuh sepanjang laga.',
  },
  {
    id: 'tip_33',
    number: 33,
    category: 'SKUAD',
    title: 'Menjaga Kebahagiaan Pemain Bintang',
    fyiText:
      'Pemain berlabel bintang lebih cepat merasa resah apabila terus-menerus disimpan di bangku cadangan tanpa kesempatan menunjukkan kualitasnya.',
    proTip:
      'Bangun rotasi yang adil agar seluruh pemain merasa punya peran penting di dalam tim.',
  },
  {
    id: 'tip_34',
    number: 34,
    category: 'TAKTIK',
    title: 'Harmoni Antara Formasi dan Taktik',
    fyiText:
      'Beberapa taktik bekerja jauh lebih hidup di dalam susunan formasi tertentu karena jarak antarpemain mendukung pergerakan yang diinginkan.',
    proTip:
      'Pilih pasangan formasi dan taktik yang saling melengkapi agar potensi skuad keluar maksimal.',
  },
  {
    id: 'tip_35',
    number: 35,
    category: 'PERTANDINGAN',
    title: 'Kekuatan Tersembunyi Bola Mati',
    fyiText:
      'Saat serangan terbuka menemui jalan buntu, tekanan yang berbuah sepak pojok sering menjadi jalan bagi para bek untuk mencetak gol krusial.',
    proTip:
      'Intensitas tembakan yang memaksa kiper menepis bola otomatis memperbanyak peluang bola mati bagi tim Anda.',
  },
  {
    id: 'tip_36',
    number: 36,
    category: 'SKUAD',
    title: 'Konsistensi Menjaga Level Elit',
    fyiText:
      'Mencapai puncak performa jauh lebih sulit dipertahankan daripada diraih; pemain kelas dunia tetap membutuhkan kebugaran dan moral stabil agar tidak merosot.',
    proTip:
      'Jangan membiarkan pemain inti tampil terus dalam kondisi lelah jika Anda ingin performanya tetap berada di level tertinggi.',
  },
  {
    id: 'tip_37',
    number: 37,
    category: 'PELATIH',
    title: 'Sentuhan Taktis di Pinggir Lapangan',
    fyiText:
      'Pelatih yang benar-benar memahami skema pilihannya mampu mengangkat tim pekerja keras untuk bersaing sengit melawan skuad bertabur bintang.',
    proTip:
      'Utamakan kecocokan ide pelatih dengan karakter skuad Anda sebelum mengejar eksperimen ekstrem.',
  },
  {
    id: 'tip_38',
    number: 38,
    category: 'PERTANDINGAN',
    title: 'Peran Vital Penjaga Gawang',
    fyiText:
      'Di laga-laga ketat, satu atau dua penyelamatan refleks seorang kiper yang sedang bugar dan percaya diri bisa terasa setara dengan mencetak gol kemenangan.',
    proTip:
      'Pastikan kiper utama Anda mendapat waktu istirahat cukup dan terlindungi oleh lini belakang yang rapi.',
  },
  {
    id: 'tip_39',
    number: 39,
    category: 'DISIPLIN',
    title: 'Dua Penyebab Utama Cedera',
    fyiText:
      'Pemain dapat menepi akibat benturan keras saat duel sengit atau karena cedera otot yang dipicu oleh kelelahan berkepanjangan.',
    proTip:
      'Cermati laporan pasca-laga untuk menilai apakah cedera berasal dari jadwal padat atau permainan kasar lawan.',
  },
  {
    id: 'tip_40',
    number: 40,
    category: 'SUPORTER',
    title: 'Momentum Kebangkitan di Kandang',
    fyiText:
      'Meraih kemenangan di hadapan publik sendiri setelah melewati hasil buruk sering menyuntikkan kembali kepercayaan diri yang sempat hilang.',
    proTip:
      'Manfaatkan jadwal kandang sebagai titik balik ketika tim sedang berjuang keluar dari tekanan.',
  },
  {
    id: 'tip_41',
    number: 41,
    category: 'SKUAD',
    title: 'Posisi yang Paling Menguras Tenaga',
    fyiText:
      'Pemain yang harus terus naik-turun menyisir sisi lapangan menanggung beban fisik jauh lebih besar dibandingkan penjaga gawang yang lebih banyak menjaga area sendiri.',
    proTip:
      'Siapkan kedalaman pelapis yang merata di sektor bek sayap dan penyerang sayap.',
  },
  {
    id: 'tip_42',
    number: 42,
    category: 'PERTANDINGAN',
    title: 'Peluang Emas yang Terbuang',
    fyiText:
      'Penyerang yang terus mendapatkan ruang tembak ideal tetapi gagal menuntaskannya bisa kehilangan ketajaman dan menurunkan moral lini depan.',
    proTip:
      'Jika ujung tombak utama sedang buntu dalam beberapa laga, pertimbangkan memberi giliran pada pelapis yang sedang percaya diri.',
  },
  {
    id: 'tip_43',
    number: 43,
    category: 'TAKTIK',
    title: 'Seni Bertahan Berlapis',
    fyiText:
      'Pendekatan bertahan disiplin sangat efektif meredam serangan tim raksasa, meski Anda harus rela jumlah peluang tim sendiri ikut menyusut.',
    proTip:
      'Gunakan strategi sabar ini saat bertandang menghadapi lawan yang jauh lebih unggul secara kualitas.',
  },
  {
    id: 'tip_44',
    number: 44,
    category: 'SKUAD',
    title: 'Naik Turunnya Performa Individu',
    fyiText:
      'Tidak ada pemain yang selalu berada di puncak penampilan; performa yang memanas atau mendingin bergerak alami mengikuti hasil pertandingan terkini.',
    proTip:
      'Ikuti momentum pemain yang sedang tajam, namun tetap bersiap mengrotasinya saat sentuhannya mulai menurun.',
  },
  {
    id: 'tip_45',
    number: 45,
    category: 'SUPORTER',
    title: 'Karakter Unik Tiap Klub Eropa',
    fyiText:
      'Setiap klub membawa tradisi stadion, dukungan suporter, dan ekspektasi sejarah yang berbeda sehingga pengalaman melatihnya terasa khas.',
    proTip:
      'Kenali kultur dan identitas klub Anda agar keputusan taktis selalu selaras dengan semangat tribun.',
  },
  {
    id: 'tip_46',
    number: 46,
    category: 'PERTANDINGAN',
    title: 'Nilai Lebih dari Nirbobol',
    fyiText:
      'Menjaga gawang tetap perawan membangun rasa percaya diri luar biasa bagi kiper dan barisan pertahanan dalam mengarungi pekan-pekan berikutnya.',
    proTip:
      'Pertahanan yang kokoh adalah fondasi utama untuk menjaga konsistensi perburuan gelar.',
  },
  {
    id: 'tip_47',
    number: 47,
    category: 'DISIPLIN',
    title: 'Dampak Psikologis Kesalahan Fatal',
    fyiText:
      'Gol bunuh diri atau pelanggaran penalti bukan hanya mengubah papan skor, tetapi juga meninggalkan beban mental yang memengaruhi performa pemain bersangkutan.',
    proTip:
      'Tunjukkan kepercayaan dengan menurunkannya kembali pada situasi tepat agar rasa percaya dirinya segera bangkit.',
  },
  {
    id: 'tip_48',
    number: 48,
    category: 'TAKTIK',
    title: 'Adu Gaya di Atas Papan Taktik',
    fyiText:
      'Setiap pertemuan dua strategi menciptakan dinamika unik—gaya main tertentu secara alami mampu meredam kelebihan pendekatan lawan.',
    proTip:
      'Pelajari kecenderungan lawan berikutnya sebelum memutuskan formasi dan strategi terbaik untuk pekan ini.',
  },
  {
    id: 'tip_49',
    number: 49,
    category: 'PELATIH',
    title: 'Kemenangan Mempercepat Kekompakan',
    fyiText:
      'Skuad dan pelatih menyerap ide permainan dengan jauh lebih mantap ketika kerja keras di lapangan dibayar oleh hasil kemenangan.',
    proTip:
      'Rangkaian hasil positif adalah bahan bakar tercepat bagi matangnya sebuah proyek taktis.',
  },
  {
    id: 'tip_50',
    number: 50,
    category: 'SKUAD',
    title: 'Benturan Identitas Melukai Kohesi',
    fyiText:
      'Memaksakan pelatih, formasi, atau gaya main yang bertolak belakang dengan tradisi klub membuat ruang ganti terasa canggung dan permainan kehilangan jiwa.',
    proTip:
      'Jaga keselarasan antara DNA klub, pilihan taktik, dan karakter pelatih agar tim selalu tampil sepenuh hati.',
  },
];

export {
  MANAGER_AUTO_TIPS_100,
  type AutoTipCategory,
  type ManagerAutoTip,
} from '../data/autoTips100';

// ============================================================================
// SISTEM FANATISME SUPORTER DUNIA NYATA TIAP KLUB EROPA
// ============================================================================

export interface SupporterFanaticismProfile {
  clubKey: string;
  stadiumName: string;
  ultrasGroup: string;
  fanaticismIndex: number; // 70 - 98
  tierLabel: 'Kawah Neraka Eropa' | 'Benteng Fanatik' | 'Atmosfer Panas' | 'Taktis & Modern';
  atmosphereNote: string;
}

export interface MatchSupporterImpact {
  homeProfile: SupporterFanaticismProfile;
  awayProfile: SupporterFanaticismProfile;
  effectiveMatchdayAtmosphere: number;
  homeAdvantageMultiplier: number;
  homeCrowdOvrBoost: number;
  visitorIntimidationOvrPenalty: number;
  homeWinMoraleBonus: number;
  homeLossMoralePenalty: number;
}

export const CLUB_SUPPORTER_DATABASE: Record<string, SupporterFanaticismProfile> = {
  borussia_dortmund: {
    clubKey: 'borussia_dortmund',
    stadiumName: 'Signal Iduna Park',
    ultrasGroup: 'Die Gelbe Wand (The Yellow Wall)',
    fanaticismIndex: 98,
    tierLabel: 'Kawah Neraka Eropa',
    atmosphereNote:
      'Tribun berdiri selatan berkapasitas 25.000 suporter menciptakan tekanan akustik tertinggi di Eropa yang menggetarkan mental lawan.',
  },
  dortmund: {
    clubKey: 'borussia_dortmund',
    stadiumName: 'Signal Iduna Park',
    ultrasGroup: 'Die Gelbe Wand (The Yellow Wall)',
    fanaticismIndex: 98,
    tierLabel: 'Kawah Neraka Eropa',
    atmosphereNote:
      'Tribun berdiri selatan berkapasitas 25.000 suporter menciptakan tekanan akustik tertinggi di Eropa yang menggetarkan mental lawan.',
  },
  liverpool: {
    clubKey: 'liverpool',
    stadiumName: 'Anfield',
    ultrasGroup: 'The Kop',
    fanaticismIndex: 96,
    tierLabel: 'Kawah Neraka Eropa',
    atmosphereNote:
      'Gema You’ll Never Walk Alone dan gemuruh The Kop memberi energi luar biasa terutama saat memburu gol penentu.',
  },
  napoli: {
    clubKey: 'napoli',
    stadiumName: 'Stadio Diego Armando Maradona',
    ultrasGroup: 'Curva A & Curva B',
    fanaticismIndex: 95,
    tierLabel: 'Kawah Neraka Eropa',
    atmosphereNote:
      'Gairah ekstrem publik Naples membuat laga kandang terasa seperti final setiap pekan, sekaligus menuntut determinasi penuh.',
  },
  marseille: {
    clubKey: 'marseille',
    stadiumName: 'Stade Vélodrome',
    ultrasGroup: 'Virage Sud & Virage Nord',
    fanaticismIndex: 95,
    tierLabel: 'Kawah Neraka Eropa',
    atmosphereNote:
      'Atap ikonik Vélodrome memantulkan nyanyian tanpa henti yang sering meruntuhkan konsentrasi tim tamu.',
  },
  ac_milan: {
    clubKey: 'ac_milan',
    stadiumName: 'San Siro (Giuseppe Meazza)',
    ultrasGroup: 'Curva Sud Milano',
    fanaticismIndex: 94,
    tierLabel: 'Kawah Neraka Eropa',
    atmosphereNote:
      'Koreografi raksasa Curva Sud dan tradisi Eropa membuat San Siro sangat intimidatif bagi lawan.',
  },
  milan: {
    clubKey: 'ac_milan',
    stadiumName: 'San Siro (Giuseppe Meazza)',
    ultrasGroup: 'Curva Sud Milano',
    fanaticismIndex: 94,
    tierLabel: 'Kawah Neraka Eropa',
    atmosphereNote:
      'Koreografi raksasa Curva Sud dan tradisi Eropa membuat San Siro sangat intimidatif bagi lawan.',
  },
  inter_milan: {
    clubKey: 'inter_milan',
    stadiumName: 'San Siro (Giuseppe Meazza)',
    ultrasGroup: 'Curva Nord Milano',
    fanaticismIndex: 94,
    tierLabel: 'Kawah Neraka Eropa',
    atmosphereNote:
      'Dukungan militan Curva Nord mendorong intensitas pressing tuan rumah sejak menit pertama.',
  },
  inter: {
    clubKey: 'inter_milan',
    stadiumName: 'San Siro (Giuseppe Meazza)',
    ultrasGroup: 'Curva Nord Milano',
    fanaticismIndex: 94,
    tierLabel: 'Kawah Neraka Eropa',
    atmosphereNote:
      'Dukungan militan Curva Nord mendorong intensitas pressing tuan rumah sejak menit pertama.',
  },
  atletico_madrid: {
    clubKey: 'atletico_madrid',
    stadiumName: 'Riyadh Air Metropolitano',
    ultrasGroup: 'Frente Atlético',
    fanaticismIndex: 94,
    tierLabel: 'Kawah Neraka Eropa',
    atmosphereNote:
      'Atmosfer militan khas Madrid yang menyatu dengan gaya bertarung tanpa kompromi di atas lapangan.',
  },
  newcastle: {
    clubKey: 'newcastle',
    stadiumName: "St. James' Park",
    ultrasGroup: 'Gallowgate End & Wor Flags',
    fanaticismIndex: 93,
    tierLabel: 'Kawah Neraka Eropa',
    atmosphereNote:
      'Fanatisme Tyneside yang menggelegar mengangkat agresivitas dan daya juang tuan rumah.',
  },
  as_roma: {
    clubKey: 'as_roma',
    stadiumName: 'Stadio Olimpico',
    ultrasGroup: 'Curva Sud Roma',
    fanaticismIndex: 92,
    tierLabel: 'Benteng Fanatik',
    atmosphereNote:
      'Loyalitas tanpa batas publik ibu kota Italia yang memberi dorongan emosional besar di laga kandang.',
  },
  roma: {
    clubKey: 'as_roma',
    stadiumName: 'Stadio Olimpico',
    ultrasGroup: 'Curva Sud Roma',
    fanaticismIndex: 92,
    tierLabel: 'Benteng Fanatik',
    atmosphereNote:
      'Loyalitas tanpa batas publik ibu kota Italia yang memberi dorongan emosional besar di laga kandang.',
  },
  benfica: {
    clubKey: 'benfica',
    stadiumName: 'Estádio da Luz',
    ultrasGroup: 'Diabos Vermelhos & No Name Boys',
    fanaticismIndex: 92,
    tierLabel: 'Benteng Fanatik',
    atmosphereNote:
      'Katedral sepak bola Lisbon dengan tradisi terbangnya elang Vitória yang membakar semangat skuad.',
  },
  porto: {
    clubKey: 'porto',
    stadiumName: 'Estádio do Dragão',
    ultrasGroup: 'Super Dragões',
    fanaticismIndex: 91,
    tierLabel: 'Benteng Fanatik',
    atmosphereNote:
      'Mentalitas juara dan tekanan konstan publik Porto yang menyulitkan setiap tim tamu.',
  },
  real_madrid: {
    clubKey: 'real_madrid',
    stadiumName: 'Santiago Bernabéu',
    ultrasGroup: 'Grada Fans RMCF',
    fanaticismIndex: 91,
    tierLabel: 'Benteng Fanatik',
    atmosphereNote:
      'Aura magis Bernabéu menuntut kemenangan mutlak—mendorong comeback luar biasa namun keras mengkritik performa lesu.',
  },
  bayern_munich: {
    clubKey: 'bayern_munich',
    stadiumName: 'Allianz Arena',
    ultrasGroup: 'Südkurve München',
    fanaticismIndex: 91,
    tierLabel: 'Benteng Fanatik',
    atmosphereNote:
      'Dominasi merah Allianz Arena dan nyanyian non-stop Südkurve menjaga fokus tinggi sepanjang 90 menit.',
  },
  bayern: {
    clubKey: 'bayern_munich',
    stadiumName: 'Allianz Arena',
    ultrasGroup: 'Südkurve München',
    fanaticismIndex: 91,
    tierLabel: 'Benteng Fanatik',
    atmosphereNote:
      'Dominasi merah Allianz Arena dan nyanyian non-stop Südkurve menjaga fokus tinggi sepanjang 90 menit.',
  },
  barcelona: {
    clubKey: 'barcelona',
    stadiumName: 'Spotify Camp Nou',
    ultrasGroup: 'Grada d’Animació',
    fanaticismIndex: 90,
    tierLabel: 'Benteng Fanatik',
    atmosphereNote:
      'Standar permainan indah dan penguasaan bola tinggi dari puluhan ribu Culers di tribun.',
  },
  manchester_united: {
    clubKey: 'manchester_united',
    stadiumName: 'Old Trafford',
    ultrasGroup: 'Stretford End',
    fanaticismIndex: 90,
    tierLabel: 'Benteng Fanatik',
    atmosphereNote:
      'Teater Impian dengan dorongan khas Stretford End yang mengangkat tempo serangan di babak kedua.',
  },
  man_united: {
    clubKey: 'manchester_united',
    stadiumName: 'Old Trafford',
    ultrasGroup: 'Stretford End',
    fanaticismIndex: 90,
    tierLabel: 'Benteng Fanatik',
    atmosphereNote:
      'Teater Impian dengan dorongan khas Stretford End yang mengangkat tempo serangan di babak kedua.',
  },
  arsenal: {
    clubKey: 'arsenal',
    stadiumName: 'Emirates Stadium',
    ultrasGroup: 'Ashburton Army',
    fanaticismIndex: 89,
    tierLabel: 'Benteng Fanatik',
    atmosphereNote:
      'Gelombang dukungan energik London Utara yang menyatu dengan permainan progresif tuan rumah.',
  },
  ajax: {
    clubKey: 'ajax',
    stadiumName: 'Johan Cruyff ArenA',
    ultrasGroup: 'F-Side & VAK410',
    fanaticismIndex: 89,
    tierLabel: 'Benteng Fanatik',
    atmosphereNote:
      'Atmosfer bergemuruh Amsterdam yang sangat mendukung sepak bola menyerang berkecepatan tinggi.',
  },
  psg: {
    clubKey: 'psg',
    stadiumName: 'Parc des Princes',
    ultrasGroup: 'Collectif Ultras Paris (CUP)',
    fanaticismIndex: 88,
    tierLabel: 'Benteng Fanatik',
    atmosphereNote:
      'Dukungan penuh warna dari tribun Auteuil yang menjaga intensitas tuan rumah di ibu kota Prancis.',
  },
  paris_saint_germain: {
    clubKey: 'psg',
    stadiumName: 'Parc des Princes',
    ultrasGroup: 'Collectif Ultras Paris (CUP)',
    fanaticismIndex: 88,
    tierLabel: 'Benteng Fanatik',
    atmosphereNote:
      'Dukungan penuh warna dari tribun Auteuil yang menjaga intensitas tuan rumah di ibu kota Prancis.',
  },
  juventus: {
    clubKey: 'juventus',
    stadiumName: 'Allianz Stadium Turin',
    ultrasGroup: 'Curva Sud Bianconera',
    fanaticismIndex: 87,
    tierLabel: 'Atmosfer Panas',
    atmosphereNote:
      'Jarak tribun yang sangat dekat dengan lapangan menciptakan tekanan taktis khas Turin.',
  },
  tottenham: {
    clubKey: 'tottenham',
    stadiumName: 'Tottenham Hotspur Stadium',
    ultrasGroup: 'The South Stand (17.500 Single Tier)',
    fanaticismIndex: 85,
    tierLabel: 'Atmosfer Panas',
    atmosphereNote:
      'Tribun selatan satu tingkat yang megah memberi akustik modern bagi tuan rumah.',
  },
  chelsea: {
    clubKey: 'chelsea',
    stadiumName: 'Stamford Bridge',
    ultrasGroup: 'Matthew Harding Stand',
    fanaticismIndex: 84,
    tierLabel: 'Atmosfer Panas',
    atmosphereNote:
      'Atmosfer klasik London Barat yang bangkit kuat pada pertandingan-pertandingan besar.',
  },
  bayer_leverkusen: {
    clubKey: 'bayer_leverkusen',
    stadiumName: 'BayArena',
    ultrasGroup: 'Nordkurve Leverkusen',
    fanaticismIndex: 83,
    tierLabel: 'Atmosfer Panas',
    atmosphereNote:
      'Dukungan kompak dan positif yang selaras dengan ritme taktik modern tim.',
  },
  leverkusen: {
    clubKey: 'bayer_leverkusen',
    stadiumName: 'BayArena',
    ultrasGroup: 'Nordkurve Leverkusen',
    fanaticismIndex: 83,
    tierLabel: 'Atmosfer Panas',
    atmosphereNote:
      'Dukungan kompak dan positif yang selaras dengan ritme taktik modern tim.',
  },
  manchester_city: {
    clubKey: 'manchester_city',
    stadiumName: 'Etihad Stadium',
    ultrasGroup: 'The 1894 Group',
    fanaticismIndex: 82,
    tierLabel: 'Atmosfer Panas',
    atmosphereNote:
      'Lingkungan bermain modern dengan kontrol tinggi yang nyaman bagi tim penguasa bola.',
  },
  man_city: {
    clubKey: 'manchester_city',
    stadiumName: 'Etihad Stadium',
    ultrasGroup: 'The 1894 Group',
    fanaticismIndex: 82,
    tierLabel: 'Atmosfer Panas',
    atmosphereNote:
      'Lingkungan bermain modern dengan kontrol tinggi yang nyaman bagi tim penguasa bola.',
  },
  rb_leipzig: {
    clubKey: 'rb_leipzig',
    stadiumName: 'Red Bull Arena',
    ultrasGroup: 'Sektor B Leipzig',
    fanaticismIndex: 79,
    tierLabel: 'Taktis & Modern',
    atmosphereNote:
      'Stadion modern berenergi segar tanpa beban sejarah berat sehingga pemain tampil lepas.',
  },
  monaco: {
    clubKey: 'monaco',
    stadiumName: 'Stade Louis II',
    ultrasGroup: 'Ultras Monaco 1994',
    fanaticismIndex: 74,
    tierLabel: 'Taktis & Modern',
    atmosphereNote:
      'Atmosfer tenang di pesisir Mediterania dengan minim tekanan emosional dari tribun.',
  },
};

export function getClubSupporterProfile(
  clubId: string,
  clubName?: string
): SupporterFanaticismProfile {
  const cleanId = clubId.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
  if (CLUB_SUPPORTER_DATABASE[cleanId]) {
    return CLUB_SUPPORTER_DATABASE[cleanId];
  }

  const hay = `${cleanId} ${(clubName ?? '').toLowerCase()}`;
  for (const [key, profile] of Object.entries(CLUB_SUPPORTER_DATABASE)) {
    if (hay.includes(key.replace(/_/g, ' ')) || hay.includes(key)) {
      return profile;
    }
  }

  return {
    clubKey: cleanId || 'european_club',
    stadiumName: `${clubName ?? 'Club'} Arena`,
    ultrasGroup: 'Curva Centrale',
    fanaticismIndex: 84,
    tierLabel: 'Atmosfer Panas',
    atmosphereNote:
      'Dukungan penuh suporter tuan rumah yang menjaga semangat bertanding sepanjang laga.',
  };
}

export function computeMatchSupporterImpact(params: {
  homeClubId: string;
  homeClubName: string;
  awayClubId: string;
  awayClubName: string;
  homeRecentWins?: number;
}): MatchSupporterImpact {
  const { homeClubId, homeClubName, awayClubId, awayClubName, homeRecentWins = 2 } = params;

  const homeProfile = getClubSupporterProfile(homeClubId, homeClubName);
  const awayProfile = getClubSupporterProfile(awayClubId, awayClubName);

  const rivalryLift =
    homeProfile.fanaticismIndex >= 90 && awayProfile.fanaticismIndex >= 90 ? 2 : 0;
  const momentumLift = clamp((homeRecentWins - 2) * 1.0, -2, 2);

  const effectiveMatchdayAtmosphere = Math.round(
    clamp(homeProfile.fanaticismIndex + rivalryLift + momentumLift, 70, 100)
  );

  const homeAdvantageMultiplier = Number(
    (1.01 + ((effectiveMatchdayAtmosphere - 70) / 30) * 0.034).toFixed(4)
  );

  const homeCrowdOvrBoost = Number(
    (0.25 + ((effectiveMatchdayAtmosphere - 70) / 30) * 1.4).toFixed(2)
  );

  const visitorIntimidationOvrPenalty = Number(
    (
      effectiveMatchdayAtmosphere >= 85
        ? ((effectiveMatchdayAtmosphere - 84) / 16) * 1.15
        : 0
    ).toFixed(2)
  );

  const homeWinMoraleBonus = Number(
    (0.5 + ((effectiveMatchdayAtmosphere - 70) / 30) * 2.3).toFixed(2)
  );
  const homeLossMoralePenalty = Number(
    (0.4 + ((effectiveMatchdayAtmosphere - 70) / 30) * 2.2).toFixed(2)
  );

  return {
    homeProfile,
    awayProfile,
    effectiveMatchdayAtmosphere,
    homeAdvantageMultiplier,
    homeCrowdOvrBoost,
    visitorIntimidationOvrPenalty,
    homeWinMoraleBonus,
    homeLossMoralePenalty,
  };
}

// ============================================================================
// FILOSOFI & DNA KLUB (KESELARASAN TAKTIK, FORMASI, DAN PELATIH)
// ============================================================================

export type ClubPhilosophyTier =
  | 'DNA_SEMPURNA'
  | 'SELARAS'
  | 'NETRAL'
  | 'KURANG_COCOK'
  | 'BENTURAN_FILOSOFI';

export interface ClubPhilosophyProfile {
  clubKey: string;
  clubDnaLabel: string;
  dnaSummary: string;
  philosophyName?: string;
  motto?: string;
  coreTactics: string[];
  tabooTactics: string[];
  preferredFormations: string[];
  antiFormations: string[];
  idealCoachTactics?: string[];
}

export interface ClubPhilosophyEvaluation {
  profile: ClubPhilosophyProfile & { philosophyName: string; motto: string };
  alignmentScore: number;
  tacticScore: number;
  formationScore: number;
  coachScore: number;
  tier: ClubPhilosophyTier;
  tierLabel: string;
  harmonyMod: number;
  ovrMod: number;
  phaseShiftMod: number;
  moraleDriftMod: number;
  reasons: string[];
  clashWarnings: string[];
}

export const CLUB_PHILOSOPHY_DATABASE: Record<string, ClubPhilosophyProfile> = {
  real_madrid: {
    clubKey: 'real_madrid',
    clubDnaLabel: 'Los Blancos Vertikal',
    dnaSummary:
      'Menuntut sepak bola menyerang elegan, fleksibilitas individu bintang, transisi cepat, dan mentalitas dominan.',
    coreTactics: ['tiki_taka', 'counter_attack', 'wing_play', 'total_football'],
    tabooTactics: ['park_the_bus', 'catenaccio', 'long_ball'],
    preferredFormations: ['4-2-3-1', '4-3-3-attack', '4-3-3-holding', '4-4-2-diamond'],
    antiFormations: ['5-4-1', '5-3-2'],
    idealCoachTactics: ['tiki_taka', 'counter_attack', 'total_football'],
  },
  man_city: {
    clubKey: 'man_city',
    clubDnaLabel: 'Positional Control City',
    dnaSummary:
      'Identitas penguasaan bola tinggi, kelebihan jumlah di lini tengah, garis pertahanan tinggi, dan sirkulasi sabar.',
    coreTactics: ['tiki_taka', 'overload_midfield', 'total_football', 'high_line_offside'],
    tabooTactics: ['park_the_bus', 'long_ball', 'catenaccio'],
    preferredFormations: ['4-3-3-holding', '4-2-3-1', '3-4-2-1', '4-1-4-1'],
    antiFormations: ['5-4-1', '5-3-2', '4-4-2-flat'],
    idealCoachTactics: ['tiki_taka', 'overload_midfield', 'total_football'],
  },
  bayern_munich: {
    clubKey: 'bayern_munich',
    clubDnaLabel: 'Mia San Mia Pressing',
    dnaSummary:
      'Menekankan dominasi agresif, pressing tinggi, eksploitasi sayap bertenaga, dan intensitas serangan tanpa henti.',
    coreTactics: ['gegenpressing', 'wing_play', 'high_line_offside', 'overload_midfield'],
    tabooTactics: ['park_the_bus', 'catenaccio', 'long_ball'],
    preferredFormations: ['4-2-3-1', '4-3-3-attack', '4-2-2-2', '3-4-2-1'],
    antiFormations: ['5-4-1', '5-3-2'],
    idealCoachTactics: ['gegenpressing', 'wing_play', 'high_line_offside'],
  },
  inter_milan: {
    clubKey: 'inter_milan',
    clubDnaLabel: 'Struktur Nerazzurri',
    dnaSummary:
      'Berbasis blok tiga bek yang solid, kerja sama dua penyerang, transisi cepat, dan kedisiplinan taktis khas Italia.',
    coreTactics: ['counter_attack', 'catenaccio', 'wing_play', 'overload_midfield'],
    tabooTactics: ['high_line_offside', 'total_football'],
    preferredFormations: ['3-5-2', '3-4-1-2', '5-3-2'],
    antiFormations: ['4-3-3-attack', '4-2-2-2'],
    idealCoachTactics: ['counter_attack', 'catenaccio', 'wing_play'],
  },
  arsenal: {
    clubKey: 'arsenal',
    clubDnaLabel: 'Arteta Positional Flow',
    dnaSummary:
      'Permainan progresif dari belakang, kontrol ruang tengah, pressing terstruktur, dan sinergi umpan pendek cepat.',
    coreTactics: ['tiki_taka', 'total_football', 'overload_midfield', 'high_line_offside'],
    tabooTactics: ['park_the_bus', 'long_ball', 'catenaccio'],
    preferredFormations: ['4-3-3-holding', '4-2-3-1', '4-3-3-attack', '4-1-4-1'],
    antiFormations: ['5-4-1', '5-3-2'],
    idealCoachTactics: ['tiki_taka', 'total_football', 'overload_midfield'],
  },
  psg: {
    clubKey: 'psg',
    clubDnaLabel: 'Serangan Glamor Paris',
    dnaSummary:
      'Mengandalkan inisiatif menyerang, penguasaan bola dominan, dan kecepatan pemain sayap dalam membongkar blok lawan.',
    coreTactics: ['tiki_taka', 'wing_play', 'total_football', 'overload_midfield'],
    tabooTactics: ['park_the_bus', 'catenaccio', 'long_ball'],
    preferredFormations: ['4-3-3-attack', '4-2-3-1', '4-3-3-holding', '4-3-2-1'],
    antiFormations: ['5-4-1', '5-3-2'],
    idealCoachTactics: ['tiki_taka', 'wing_play', 'total_football'],
  },
  liverpool: {
    clubKey: 'liverpool',
    clubDnaLabel: 'Heavy Metal Pressing',
    dnaSummary:
      'Identitas counter-pressing brutal, transisi vertikal kilat, garis pertahanan berani, dan fullback ofensif.',
    coreTactics: ['gegenpressing', 'high_line_offside', 'wing_play', 'counter_attack'],
    tabooTactics: ['park_the_bus', 'catenaccio', 'long_ball'],
    preferredFormations: ['4-2-3-1', '4-3-3-holding', '4-3-3-attack'],
    antiFormations: ['5-4-1', '5-3-2'],
    idealCoachTactics: ['gegenpressing', 'high_line_offside', 'wing_play'],
  },
  barcelona: {
    clubKey: 'barcelona',
    clubDnaLabel: 'DNA La Masia',
    dnaSummary:
      'Penguasaan bola absolut, segitiga umpan pendek, pressing tinggi untuk merebut bola secepatnya, dan garis jebakan offside.',
    coreTactics: ['tiki_taka', 'total_football', 'high_line_offside', 'gegenpressing'],
    tabooTactics: ['park_the_bus', 'catenaccio', 'long_ball', 'counter_attack'],
    preferredFormations: ['4-3-3-holding', '4-2-3-1', '4-3-3-attack', '3-4-2-1'],
    antiFormations: ['5-4-1', '5-3-2', '4-4-2-flat'],
    idealCoachTactics: ['tiki_taka', 'total_football', 'gegenpressing'],
  },
  bayer_leverkusen: {
    clubKey: 'bayer_leverkusen',
    clubDnaLabel: 'Werkself Kolektif',
    dnaSummary:
      'Sepak bola progresif dinamis, pressing terkoordinasi, dan pertukaran posisi cair di ruang antarlini.',
    coreTactics: ['gegenpressing', 'tiki_taka', 'total_football', 'wing_play'],
    tabooTactics: ['park_the_bus', 'long_ball', 'catenaccio'],
    preferredFormations: ['4-2-3-1', '3-4-2-1', '3-4-3'],
    antiFormations: ['5-4-1', '4-4-2-flat'],
    idealCoachTactics: ['gegenpressing', 'tiki_taka', 'total_football'],
  },
  borussia_dortmund: {
    clubKey: 'borussia_dortmund',
    clubDnaLabel: 'Tempo Cepat Signal Iduna',
    dnaSummary:
      'Energi tinggi, pressing agresif, eksploitasi sayap cepat, dan keberanian menyerang secara vertikal.',
    coreTactics: ['gegenpressing', 'wing_play', 'counter_attack', 'high_line_offside'],
    tabooTactics: ['park_the_bus', 'catenaccio'],
    preferredFormations: ['4-2-3-1', '4-3-3-attack', '4-2-2-2', '3-4-2-1'],
    antiFormations: ['5-4-1', '5-3-2'],
    idealCoachTactics: ['gegenpressing', 'wing_play', 'counter_attack'],
  },
  atletico_madrid: {
    clubKey: 'atletico_madrid',
    clubDnaLabel: 'Cholismo Militan',
    dnaSummary:
      'Blok pertahanan rapat tanpa kompromi, duel fisik sengit, organisasi kolektif, dan serangan balik mematikan.',
    coreTactics: ['catenaccio', 'park_the_bus', 'counter_attack', 'long_ball'],
    tabooTactics: ['tiki_taka', 'total_football', 'high_line_offside'],
    preferredFormations: ['5-3-2', '5-4-1', '4-4-2-flat', '3-5-2'],
    antiFormations: ['4-3-3-attack', '3-4-3'],
    idealCoachTactics: ['catenaccio', 'counter_attack', 'park_the_bus'],
  },
  juventus: {
    clubKey: 'juventus',
    clubDnaLabel: 'Pragmatisme Bianconeri',
    dnaSummary:
      'Keseimbangan disiplin pertahanan Italia, kontrol tempo di lini tengah, dan efisiensi tinggi di kedua kotak penalti.',
    coreTactics: ['catenaccio', 'counter_attack', 'tiki_taka', 'overload_midfield'],
    tabooTactics: ['high_line_offside', 'long_ball'],
    preferredFormations: ['4-2-3-1', '3-5-2', '4-3-3-holding', '4-4-2-flat'],
    antiFormations: ['3-4-3', '4-2-2-2'],
    idealCoachTactics: ['catenaccio', 'counter_attack', 'tiki_taka'],
  },
  ac_milan: {
    clubKey: 'ac_milan',
    clubDnaLabel: 'Transisi Elegan Rossoneri',
    dnaSummary:
      'Kombinasi pressing dinamis, tusukan sayap kiri-kanan eksplosif, dan keseimbangan teknis khas San Siro.',
    coreTactics: ['gegenpressing', 'wing_play', 'counter_attack', 'tiki_taka'],
    tabooTactics: ['park_the_bus', 'long_ball'],
    preferredFormations: ['4-2-3-1', '4-3-3-attack', '4-3-3-holding', '4-3-2-1'],
    antiFormations: ['5-4-1', '5-3-2'],
    idealCoachTactics: ['gegenpressing', 'wing_play', 'counter_attack'],
  },
  napoli: {
    clubKey: 'napoli',
    clubDnaLabel: 'Intensitas Partenopei',
    dnaSummary:
      'Serangan cepat dari struktur kompak, permainan umpan terarah, dan keseimbangan transisi bertahan-menyerang.',
    coreTactics: ['counter_attack', 'gegenpressing', 'wing_play', 'tiki_taka'],
    tabooTactics: ['park_the_bus', 'long_ball'],
    preferredFormations: ['3-5-2', '4-3-3-attack', '4-2-3-1', '3-4-2-1'],
    antiFormations: ['5-4-1', '4-4-2-diamond'],
    idealCoachTactics: ['counter_attack', 'wing_play', 'gegenpressing'],
  },
  chelsea: {
    clubKey: 'chelsea',
    clubDnaLabel: 'Kontrol Progresif The Blues',
    dnaSummary:
      'Fleksibilitas struktur modern, dominasi penguasaan bola di tengah, dan pressing agresif untuk mematahkan ritme lawan.',
    coreTactics: ['tiki_taka', 'overload_midfield', 'gegenpressing', 'high_line_offside'],
    tabooTactics: ['long_ball', 'park_the_bus'],
    preferredFormations: ['4-2-3-1', '3-4-2-1', '4-3-3-holding', '3-4-3'],
    antiFormations: ['5-4-1', '4-4-2-flat'],
    idealCoachTactics: ['tiki_taka', 'overload_midfield', 'gegenpressing'],
  },
  man_united: {
    clubKey: 'man_united',
    clubDnaLabel: 'Tradisi Sayap & Transisi Cepat',
    dnaSummary:
      'Sepak bola vertikal penuh energi, agresivitas transisi cepat, dan eksploitasi lebar lapangan tanpa ragu.',
    coreTactics: ['gegenpressing', 'counter_attack', 'wing_play', 'high_line_offside'],
    tabooTactics: ['park_the_bus', 'catenaccio'],
    preferredFormations: ['3-4-3', '4-2-3-1', '3-4-2-1', '4-3-3-attack'],
    antiFormations: ['5-4-1', '5-3-2'],
    idealCoachTactics: ['gegenpressing', 'counter_attack', 'wing_play'],
  },
  benfica: {
    clubKey: 'benfica',
    clubDnaLabel: 'Teknik & Sayap Águias',
    dnaSummary:
      'Permainan menyerang kreatif dari sisi sayap, kombinasi umpan cepat, dan pressing energik dari skuad muda.',
    coreTactics: ['wing_play', 'tiki_taka', 'gegenpressing', 'total_football'],
    tabooTactics: ['park_the_bus', 'catenaccio', 'long_ball'],
    preferredFormations: ['4-2-3-1', '4-3-3-attack', '4-4-2-flat', '4-3-3-holding'],
    antiFormations: ['5-4-1', '5-3-2'],
    idealCoachTactics: ['wing_play', 'tiki_taka', 'gegenpressing'],
  },
  fc_porto: {
    clubKey: 'fc_porto',
    clubDnaLabel: 'Determinasi & Pressing Dragões',
    dnaSummary:
      'Intensitas fisik tinggi, organisasi blok kompak yang disiplin, pressing agresif, dan transisi tanpa kompromi.',
    coreTactics: ['gegenpressing', 'counter_attack', 'wing_play', 'catenaccio'],
    tabooTactics: ['park_the_bus', 'total_football'],
    preferredFormations: ['3-4-3', '4-4-2-flat', '4-2-3-1', '4-3-3-holding'],
    antiFormations: ['5-4-1', '4-2-2-2'],
    idealCoachTactics: ['gegenpressing', 'counter_attack', 'wing_play'],
  },
  rb_leipzig: {
    clubKey: 'rb_leipzig',
    clubDnaLabel: 'Sekolah Pressing Red Bull',
    dnaSummary:
      'Tempo tinggi sejak peluit awal, pressing vertikal kolektif, dua penyerang aktif, dan transisi kilat.',
    coreTactics: ['gegenpressing', 'high_line_offside', 'counter_attack', 'overload_midfield'],
    tabooTactics: ['park_the_bus', 'catenaccio', 'long_ball'],
    preferredFormations: ['4-4-2-flat', '4-2-2-2', '3-4-2-1', '4-2-3-1'],
    antiFormations: ['5-4-1', '5-3-2'],
    idealCoachTactics: ['gegenpressing', 'high_line_offside', 'counter_attack'],
  },
  as_roma: {
    clubKey: 'as_roma',
    clubDnaLabel: 'Grinta Giallorossi',
    dnaSummary:
      'Semangat tarung tinggi, perlindungan tiga bek tangguh, transisi langsung, dan organisasi bertahan yang solid.',
    coreTactics: ['counter_attack', 'catenaccio', 'wing_play', 'long_ball'],
    tabooTactics: ['high_line_offside', 'total_football'],
    preferredFormations: ['3-5-2', '3-4-2-1', '5-3-2', '3-4-1-2'],
    antiFormations: ['4-3-3-attack', '4-2-2-2'],
    idealCoachTactics: ['counter_attack', 'catenaccio', 'wing_play'],
  },
};

const CLUB_PHILOSOPHY_ALIASES: Record<string, string> = {
  manchester_city: 'man_city',
  manchester_united: 'man_united',
  bayern: 'bayern_munich',
  leverkusen: 'bayer_leverkusen',
  dortmund: 'borussia_dortmund',
  inter: 'inter_milan',
  milan: 'ac_milan',
  roma: 'as_roma',
  porto: 'fc_porto',
  paris_saint_germain: 'psg',
  atletico: 'atletico_madrid',
  leipzig: 'rb_leipzig',
};

function hydratePhilosophyProfile(
  profile: ClubPhilosophyProfile
): ClubPhilosophyProfile & { philosophyName: string; motto: string } {
  return {
    ...profile,
    philosophyName: profile.philosophyName ?? profile.clubDnaLabel,
    motto: profile.motto ?? profile.dnaSummary,
  };
}

export function getClubPhilosophyProfile(
  clubId: string,
  clubName?: string
): ClubPhilosophyProfile & { philosophyName: string; motto: string } {
  const cleanId = clubId.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
  if (CLUB_PHILOSOPHY_DATABASE[cleanId]) {
    return hydratePhilosophyProfile(CLUB_PHILOSOPHY_DATABASE[cleanId]);
  }
  const aliased = CLUB_PHILOSOPHY_ALIASES[cleanId];
  if (aliased && CLUB_PHILOSOPHY_DATABASE[aliased]) {
    return hydratePhilosophyProfile(CLUB_PHILOSOPHY_DATABASE[aliased]);
  }

  const hay = `${cleanId} ${(clubName ?? '').toLowerCase()}`;
  for (const [key, profile] of Object.entries(CLUB_PHILOSOPHY_DATABASE)) {
    if (hay.includes(key.replace(/_/g, ' ')) || hay.includes(key)) {
      return hydratePhilosophyProfile(profile);
    }
  }
  for (const [alias, target] of Object.entries(CLUB_PHILOSOPHY_ALIASES)) {
    if (hay.includes(alias.replace(/_/g, ' ')) || hay.includes(alias)) {
      return hydratePhilosophyProfile(CLUB_PHILOSOPHY_DATABASE[target]);
    }
  }

  return hydratePhilosophyProfile({
    clubKey: cleanId || 'european_club',
    clubDnaLabel: `Identitas ${clubName ?? 'Klub'}`,
    dnaSummary:
      'Keseimbangan organisasi permainan, adaptasi taktik modern, dan disiplin kolektif di seluruh lini.',
    coreTactics: ['tiki_taka', 'gegenpressing', 'counter_attack'],
    tabooTactics: ['park_the_bus'],
    preferredFormations: ['4-2-3-1', '4-3-3-holding', '4-4-2-flat'],
    antiFormations: ['5-4-1'],
    idealCoachTactics: ['tiki_taka', 'gegenpressing', 'counter_attack'],
  });
}

export function evaluateClubPhilosophyAlignment(params: {
  clubId: string;
  clubName?: string;
  formation: Formation;
  strategy: Strategy;
  coach: Coach;
}): ClubPhilosophyEvaluation {
  const { clubId, clubName, formation, strategy, coach } = params;
  const profile = getClubPhilosophyProfile(clubId, clubName);

  let score = 60;
  let tacticScore = 62;
  let formationScore = 62;
  let coachScore = 58;
  const reasons: string[] = [];
  const clashWarnings: string[] = [];

  if (profile.coreTactics.includes(strategy.id)) {
    score += 20;
    tacticScore = 96;
    reasons.push(`Taktik ${strategy.name} sangat sesuai DNA ${profile.philosophyName} (+20).`);
  } else if (profile.tabooTactics.includes(strategy.id)) {
    score -= 26;
    tacticScore = 18;
    reasons.push(`Taktik ${strategy.name} bertentangan dengan DNA ${profile.philosophyName} (-26).`);
    clashWarnings.push(
      `Taktik ${strategy.name} bertentangan langsung dengan ADN ${profile.philosophyName} (-26 poin keselarasan).`
    );
  }

  if (profile.preferredFormations.includes(formation.id)) {
    score += 14;
    formationScore = 95;
    reasons.push(`Formasi ${formation.name} menjadi pakem favorit klub (+14).`);
  } else if (profile.antiFormations.includes(formation.id)) {
    score -= 18;
    formationScore = 22;
    reasons.push(`Formasi ${formation.name} tidak cocok dengan struktur klub (-18).`);
    clashWarnings.push(
      `Formasi ${formation.name} berlawanan dengan pakem struktur klub (-18 poin keselarasan).`
    );
  }

  if (profile.coreTactics.includes(coach.preferredTactic)) {
    score += 10;
    coachScore += 28;
    reasons.push(`Gaya melatih ${coach.name} sejalan dengan filosofi klub (+10).`);
  } else if (profile.tabooTactics.includes(coach.preferredTactic)) {
    score -= 14;
    coachScore -= 34;
    reasons.push(`Gaya melatih ${coach.name} berbenturan dengan kultur klub (-14).`);
    clashWarnings.push(
      `Gaya melatih ${coach.name} (${coach.preferredTactic.replace(/_/g, ' ')}) tidak sejalan dengan kultur ${profile.philosophyName} (-14 poin keselarasan).`
    );
  }

  if (coach.preferredFormations.some((fid) => profile.preferredFormations.includes(fid))) {
    score += 6;
    coachScore += 14;
    reasons.push(`Referensi formasi pelatih ${coach.name} selaras dengan DNA klub (+6).`);
  }

  coachScore = Math.round(clamp(coachScore, 10, 100));
  const alignmentScore = Math.round(clamp(score, 5, 100));

  let tier: ClubPhilosophyTier = 'NETRAL';
  let tierLabel = 'Kompromi Taktis';
  let harmonyMod = 0;
  let ovrMod = 0;
  let phaseShiftMod = 0;
  let moraleDriftMod = 0;

  if (alignmentScore >= 82) {
    tier = 'DNA_SEMPURNA';
    tierLabel = 'ADN Klub Murni';
    harmonyMod = 6;
    ovrMod = 0.9;
    phaseShiftMod = 0.16;
    moraleDriftMod = 1.2;
  } else if (alignmentScore >= 66) {
    tier = 'SELARAS';
    tierLabel = 'Selaras';
    harmonyMod = 3;
    ovrMod = 0.4;
    phaseShiftMod = 0.08;
    moraleDriftMod = 0.6;
  } else if (alignmentScore >= 48) {
    tier = 'NETRAL';
    tierLabel = 'Kompromi Taktis';
    harmonyMod = 0;
    ovrMod = 0;
    phaseShiftMod = 0;
    moraleDriftMod = 0;
  } else if (alignmentScore >= 32) {
    tier = 'KURANG_COCOK';
    tierLabel = 'Kurang Cocok';
    harmonyMod = -4;
    ovrMod = -0.5;
    phaseShiftMod = -0.1;
    moraleDriftMod = -0.8;
  } else {
    tier = 'BENTURAN_FILOSOFI';
    tierLabel = 'Benturan Filosofi';
    harmonyMod = -8.5;
    ovrMod = -1.1;
    phaseShiftMod = -0.22;
    moraleDriftMod = -1.8;
  }

  if (reasons.length === 0) {
    reasons.push(`Skema saat ini berjalan sebagai kompromi taktis terhadap DNA ${profile.philosophyName}.`);
  }

  return {
    profile,
    alignmentScore,
    tacticScore,
    formationScore,
    coachScore,
    tier,
    tierLabel,
    harmonyMod,
    ovrMod,
    phaseShiftMod,
    moraleDriftMod,
    reasons,
    clashWarnings,
  };
}

// ============================================================================
// DATABASE RIVALITAS KLUB DUNIA NYATA & NARASI ATMOSFER SUPORTER
// ============================================================================

export type RivalryIntensity =
  | 'HISTORIC_DERBY'
  | 'FIERCE_RIVALRY'
  | 'EUROPEAN_GRUDGE'
  | 'STANDARD';

export interface ClubRivalryRecord {
  clubA: string;
  clubB: string;
  rivalryName: string;
  intensity: Exclude<RivalryIntensity, 'STANDARD'>;
  preMatchStory: string;
}

export interface ClubRivalryInfo {
  rivalryName: string;
  intensity: RivalryIntensity;
  isRivalry: boolean;
  preMatchStory: string;
  aggressionBoost: number;
  leadershipFocusBonus: number;
}

export interface SupporterAtmosphereNarrative {
  preMatch: string;
  inMatch: string;
  postMatch: string;
}

const RIVALRY_CLUB_ALIASES: Record<string, string> = {
  barca: 'barcelona',
  fc_barcelona: 'barcelona',
  real: 'real_madrid',
  atletico: 'atletico_madrid',
  manchester_united: 'man_united',
  manchester_city: 'man_city',
  spurs: 'tottenham',
  tottenham_hotspur: 'tottenham',
  bayern: 'bayern_munich',
  dortmund: 'borussia_dortmund',
  leverkusen: 'bayer_leverkusen',
  inter: 'inter_milan',
  milan: 'ac_milan',
  roma: 'as_roma',
  juve: 'juventus',
  paris_saint_germain: 'psg',
  olympique_marseille: 'marseille',
  porto: 'fc_porto',
  sl_benfica: 'benfica',
  ssc_napoli: 'napoli',
  leipzig: 'rb_leipzig',
  schalke_04: 'schalke',
  ss_lazio: 'lazio',
  afc_ajax: 'ajax',
  feyenoord_rotterdam: 'feyenoord',
};

function normalizeRivalryClubId(clubId: string, clubName?: string): string {
  const clean = clubId.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
  if (RIVALRY_CLUB_ALIASES[clean]) return RIVALRY_CLUB_ALIASES[clean];
  const hay = `${clean} ${(clubName ?? '').toLowerCase()}`;
  const keywords: Array<[string, string]> = [
    ['real madrid', 'real_madrid'],
    ['atletico', 'atletico_madrid'],
    ['barcelona', 'barcelona'],
    ['manchester united', 'man_united'],
    ['man_united', 'man_united'],
    ['manchester city', 'man_city'],
    ['man_city', 'man_city'],
    ['liverpool', 'liverpool'],
    ['tottenham', 'tottenham'],
    ['arsenal', 'arsenal'],
    ['chelsea', 'chelsea'],
    ['bayern', 'bayern_munich'],
    ['dortmund', 'borussia_dortmund'],
    ['schalke', 'schalke'],
    ['leverkusen', 'bayer_leverkusen'],
    ['leipzig', 'rb_leipzig'],
    ['inter', 'inter_milan'],
    ['ac milan', 'ac_milan'],
    ['ac_milan', 'ac_milan'],
    ['juventus', 'juventus'],
    ['roma', 'as_roma'],
    ['lazio', 'lazio'],
    ['napoli', 'napoli'],
    ['paris', 'psg'],
    ['psg', 'psg'],
    ['marseille', 'marseille'],
    ['ajax', 'ajax'],
    ['feyenoord', 'feyenoord'],
    ['benfica', 'benfica'],
    ['porto', 'fc_porto'],
  ];
  for (const [needle, target] of keywords) {
    if (hay.includes(needle)) return target;
  }
  return clean;
}

export const CLUB_RIVALRY_DATABASE: ClubRivalryRecord[] = [
  {
    clubA: 'barcelona',
    clubB: 'real_madrid',
    rivalryName: 'El Clásico',
    intensity: 'HISTORIC_DERBY',
    preMatchStory:
      'Dua kutub terbesar sepak bola Spanyol kembali berhadap-hadapan dalam El Clásico. Sorotan seluruh dunia tertuju pada benturan harga diri, sejarah panjang, dan filosofi yang saling bertolak belakang sejak peluit pertama.',
  },
  {
    clubA: 'real_madrid',
    clubB: 'atletico_madrid',
    rivalryName: 'Derbi Madrileño',
    intensity: 'HISTORIC_DERBY',
    preMatchStory:
      'Ibu kota Spanyol terbelah dua saat Derbi Madrileño digelar. Duel fisik tanpa kompromi dan gengsi menguasai Madrid selalu membuat setiap bola perebutan menjadi pertarungan hidup-mati.',
  },
  {
    clubA: 'liverpool',
    clubB: 'man_united',
    rivalryName: 'North West Derby',
    intensity: 'HISTORIC_DERBY',
    preMatchStory:
      'Rivalitas paling bersejarah di Inggris kembali memanas dalam North West Derby. Beban tradisi puluhan trofi membuat setiap umpan dan tekel terasa dua kali lebih berat.',
  },
  {
    clubA: 'man_city',
    clubB: 'man_united',
    rivalryName: 'Manchester Derby',
    intensity: 'HISTORIC_DERBY',
    preMatchStory:
      'Warna langit Manchester menjadi taruhan malam ini. Manchester Derby mempertemukan kekuatan penguasaan modern melawan kebanggaan sejarah tradisional yang pantang menyerah.',
  },
  {
    clubA: 'arsenal',
    clubB: 'tottenham',
    rivalryName: 'North London Derby',
    intensity: 'HISTORIC_DERBY',
    preMatchStory:
      'Utara London membara! Dalam North London Derby, taktik kerap bercampur emosi murni dan dukungan tanpa henti dari tribun membuat tempo pertandingan melesat sejak menit awal.',
  },
  {
    clubA: 'bayern_munich',
    clubB: 'borussia_dortmund',
    rivalryName: 'Der Klassiker',
    intensity: 'HISTORIC_DERBY',
    preMatchStory:
      'Der Klassiker kembali mempertemukan dua raksasa Bundesliga dalam duel tempo tinggi. Setiap musim, pertemuan ini menjadi tolok ukur supremasi sepak bola Jerman.',
  },
  {
    clubA: 'borussia_dortmund',
    clubB: 'schalke',
    rivalryName: 'Revierderby',
    intensity: 'HISTORIC_DERBY',
    preMatchStory:
      'Lembah Ruhr bergemuruh menyambut Revierderby. Posisi klasemen sering tak lagi berarti ketika dua rival abadi ini bertarung habis-habisan demi kebanggaan daerah.',
  },
  {
    clubA: 'inter_milan',
    clubB: 'ac_milan',
    rivalryName: 'Derby della Madonnina',
    intensity: 'HISTORIC_DERBY',
    preMatchStory:
      'Dua penghuni San Siro kembali memperebutkan tahta kota mode dalam Derby della Madonnina. Koreografi raksasa kedua curva mengubah malam sepak bola menjadi panggung drama kolosal.',
  },
  {
    clubA: 'juventus',
    clubB: 'inter_milan',
    rivalryName: "Derby d'Italia",
    intensity: 'HISTORIC_DERBY',
    preMatchStory:
      "Derby d'Italia selalu dipenuhi tensi taktis tingkat tinggi dan aroma permusuhan klasik Serie A. Kedua klub membawa sejarah panjang rivalitas yang tak pernah benar-benar mereda.",
  },
  {
    clubA: 'as_roma',
    clubB: 'lazio',
    rivalryName: 'Derby della Capitale',
    intensity: 'HISTORIC_DERBY',
    preMatchStory:
      'Kota Abadi mendidih menjelang Derby della Capitale. Setiap duel udara dan tekel di lini tengah diiringi gemuruh tribun yang menggetarkan.',
  },
  {
    clubA: 'psg',
    clubB: 'marseille',
    rivalryName: 'Le Classique',
    intensity: 'HISTORIC_DERBY',
    preMatchStory:
      'Paris dan selatan Prancis kembali berseteru dalam Le Classique. Atmosfer panas dan dendam lama selalu menjadikan laga ini sarat kartu serta tensi tinggi.',
  },
  {
    clubA: 'ajax',
    clubB: 'feyenoord',
    rivalryName: 'De Klassieker',
    intensity: 'HISTORIC_DERBY',
    preMatchStory:
      'Amsterdam kontra Rotterdam dalam De Klassieker—duel tradisi, gengsi kota, dan intensitas tanpa kompromi yang menjadi jantung sepak bola Belanda.',
  },
  {
    clubA: 'benfica',
    clubB: 'fc_porto',
    rivalryName: 'O Clássico',
    intensity: 'HISTORIC_DERBY',
    preMatchStory:
      'Lisbon dan Porto bertatap muka dalam O Clássico Portugal. Tekanan sejarah dan persaingan gelar abadi membuat setiap menit laga terasa menegangkan.',
  },
  {
    clubA: 'arsenal',
    clubB: 'chelsea',
    rivalryName: 'London Derby',
    intensity: 'FIERCE_RIVALRY',
    preMatchStory:
      'Gengsi ibu kota Inggris kembali dipertaruhkan dalam London Derby antara Arsenal dan Chelsea—duel ketat yang kerap ditentukan oleh satu momen brilian.',
  },
  {
    clubA: 'chelsea',
    clubB: 'tottenham',
    rivalryName: 'London Derby',
    intensity: 'FIERCE_RIVALRY',
    preMatchStory:
      'London Derby yang terkenal panas dan penuh tekel keras! Pertemuan Chelsea dan Tottenham jarang berjalan tenang dari awal hingga peluit panjang.',
  },
  {
    clubA: 'napoli',
    clubB: 'as_roma',
    rivalryName: 'Derby del Sole',
    intensity: 'FIERCE_RIVALRY',
    preMatchStory:
      'Derby del Sole mempertemukan gairah panas selatan Italia melawan militansi ibu kota. Setiap serangan balik memantik sorakan dan ketegangan sepanjang laga.',
  },
  {
    clubA: 'barcelona',
    clubB: 'atletico_madrid',
    rivalryName: 'Duelo de Gigantes',
    intensity: 'FIERCE_RIVALRY',
    preMatchStory:
      'Benturan gaya ekstrem di Spanyol: dominasi bola Barcelona menghadapi tembok kolektif dan serangan balik militan Atlético Madrid.',
  },
  {
    clubA: 'ac_milan',
    clubB: 'juventus',
    rivalryName: 'Classico Serie A',
    intensity: 'FIERCE_RIVALRY',
    preMatchStory:
      'Dua pemegang trofi terbanyak Italia berduel dalam atmosfer penuh hormat sekaligus tensi tinggi demi menegaskan status penguasa Serie A.',
  },
  {
    clubA: 'inter_milan',
    clubB: 'napoli',
    rivalryName: 'Sfida Scudetto',
    intensity: 'FIERCE_RIVALRY',
    preMatchStory:
      'Utara vs selatan Italia dalam persaingan langsung memperebutkan supremasi liga. Pertarungan lini tengah diperkirakan berlangsung sengit tanpa ruang bernapas.',
  },
  {
    clubA: 'arsenal',
    clubB: 'man_city',
    rivalryName: 'Title Showdown',
    intensity: 'FIERCE_RIVALRY',
    preMatchStory:
      'Catur taktik kelas tertinggi Premier League—kedua tim yang terbiasa mendominasi penguasaan bola saling mengincar celah sekecil apa pun.',
  },
  {
    clubA: 'liverpool',
    clubB: 'man_city',
    rivalryName: 'Modern Classic Premier League',
    intensity: 'FIERCE_RIVALRY',
    preMatchStory:
      'Duel berintensitas badai antara pressing tanpa henti Liverpool dan kontrol presisi Manchester City—setiap transisi bisa langsung berujung gol.',
  },
  {
    clubA: 'chelsea',
    clubB: 'man_united',
    rivalryName: 'Classic English Rivalry',
    intensity: 'FIERCE_RIVALRY',
    preMatchStory:
      'Dua klub besar Inggris yang penuh kenangan final dan perebutan gelar kembali bertemu dalam laga sarat gengsi dan tekanan media.',
  },
  {
    clubA: 'bayern_munich',
    clubB: 'bayer_leverkusen',
    rivalryName: 'Bundesliga Topspiel',
    intensity: 'FIERCE_RIVALRY',
    preMatchStory:
      'Pertemuan puncak sepak bola Jerman saat ini: pengalaman juara Bayern diuji keberanian taktik kolektif Leverkusen.',
  },
  {
    clubA: 'real_madrid',
    clubB: 'bayern_munich',
    rivalryName: 'European Clásico',
    intensity: 'EUROPEAN_GRUDGE',
    preMatchStory:
      'Duel abadi panggung Eropa! Real Madrid dan Bayern Munich membawa segudang cerita dramatis masa lalu ke setiap pertemuan baru mereka.',
  },
  {
    clubA: 'real_madrid',
    clubB: 'man_city',
    rivalryName: 'New European Rivalry',
    intensity: 'EUROPEAN_GRUDGE',
    preMatchStory:
      'Rivalitas modern paling panas di Eropa kembali tersaji—mempertemukan aura juara Madrid melawan presisi taktis Manchester City.',
  },
  {
    clubA: 'barcelona',
    clubB: 'psg',
    rivalryName: 'European Grudge Match',
    intensity: 'EUROPEAN_GRUDGE',
    preMatchStory:
      'Luka lama dan kenangan comeback dramatis membayangi pertemuan Barcelona dan PSG, memanaskan tensi sejak sesi pemanasan.',
  },
  {
    clubA: 'liverpool',
    clubB: 'real_madrid',
    rivalryName: 'Final Rematch Classic',
    intensity: 'EUROPEAN_GRUDGE',
    preMatchStory:
      'Dua kolektor sejarah Eropa kembali bertatap muka dengan aroma balas dendam final masa lalu yang masih melekat di benak kedua kubu.',
  },
  {
    clubA: 'barcelona',
    clubB: 'bayern_munich',
    rivalryName: 'European Heavyweight Clash',
    intensity: 'EUROPEAN_GRUDGE',
    preMatchStory:
      'Benturan dua raksasa Eropa yang sarat sejarah skor mencolok—setiap kesalahan kecil bisa dibayar mahal sepanjang sembilan puluh menit.',
  },
  {
    clubA: 'juventus',
    clubB: 'napoli',
    rivalryName: 'Sfida del Nord e Sud',
    intensity: 'FIERCE_RIVALRY',
    preMatchStory:
      'Duel sarat emosi antara Turin dan Naples selalu menghadirkan atmosfer panas, tekel keras, dan tekad membara di kedua kubu.',
  },
  {
    clubA: 'ac_milan',
    clubB: 'napoli',
    rivalryName: 'Serie A Big Match',
    intensity: 'FIERCE_RIVALRY',
    preMatchStory:
      'Pertemuan klasik dua klub penuh gairah Italia yang dikenal tak pernah ragu bermain terbuka di partai besar.',
  },
];

export function evaluateClubRivalry(
  homeClub: { id: string; name?: string },
  awayClub: { id: string; name?: string }
): ClubRivalryInfo {
  const aKey = normalizeRivalryClubId(homeClub.id, homeClub.name);
  const bKey = normalizeRivalryClubId(awayClub.id, awayClub.name);

  const match = CLUB_RIVALRY_DATABASE.find(
    (r) =>
      (r.clubA === aKey && r.clubB === bKey) ||
      (r.clubA === bKey && r.clubB === aKey)
  );

  if (!match) {
    return {
      rivalryName: 'Laga Liga Reguler',
      intensity: 'STANDARD',
      isRivalry: false,
      preMatchStory: `${homeClub.name ?? 'Tuan rumah'} menjamu ${awayClub.name ?? 'tim tamu'} dalam pertandingan liga penuh gengsi untuk memperebutkan tiga poin penting.`,
      aggressionBoost: 0,
      leadershipFocusBonus: 0,
    };
  }

  const aggressionBoost =
    match.intensity === 'HISTORIC_DERBY'
      ? 6.5
      : match.intensity === 'FIERCE_RIVALRY'
        ? 4.2
        : 3.0;
  const leadershipFocusBonus =
    match.intensity === 'HISTORIC_DERBY'
      ? 0.55
      : match.intensity === 'FIERCE_RIVALRY'
        ? 0.35
        : 0.25;

  return {
    rivalryName: match.rivalryName,
    intensity: match.intensity,
    isRivalry: true,
    preMatchStory: match.preMatchStory,
    aggressionBoost,
    leadershipFocusBonus,
  };
}

export type RivalryDynamicTag =
  | 'GRITTY_DEADLOCK'
  | 'HIGH_CARD_WARZONE'
  | 'BALANCED_DERBY'
  | 'NORMAL';

export interface RivalryMatchImpact {
  rivalryDynamicTag: RivalryDynamicTag;
  isGrittyDeadlock: boolean;
  isHighCardWarzone: boolean;
  extremeStyleClash: boolean;
  tightScoreAt60: boolean;
  ovrDiff: number;
  combinedAvgAggression: number;
  shotVolumeMultiplier: number;
  foulMultiplier: number;
  yellowCardMultiplier: number;
  secondYellowChanceBonus: number;
  straightRedLateBonus: number;
  reasons: string[];
}

export interface SeasonHeadToHeadMeeting {
  matchweek: number;
  homeClubId: string;
  homeClubName: string;
  awayClubId: string;
  awayClubName: string;
  homeGoals: number;
  awayGoals: number;
}

export type HeadToHeadAngle =
  | 'FIRST_MEETING'
  | 'HUMILIATION_REVENGE'
  | 'CLOSE_REVENGE'
  | 'STALEMATE_REMATCH'
  | 'DOMINANCE_SWEEP';

export interface AllTimeHeadToHeadRecord {
  pairKey: string; // canonical sorted: `${minClubId}__vs__${maxClubId}`
  clubAId: string;
  clubAName: string;
  clubBId: string;
  clubBName: string;
  totalMatches: number;
  clubAWins: number;
  clubBWins: number;
  draws: number;
  clubAGoals: number;
  clubBGoals: number;
  biggestWinSummary: string;
  unbeatenStreakClubId: string | null;
  unbeatenStreakCount: number;
  lastResultSummary: string;
}

export function getCanonicalPairKey(id1: string, id2: string): string {
  return id1 <= id2 ? `${id1}__vs__${id2}` : `${id2}__vs__${id1}`;
}

function parseSummaryMarginAndTotal(summary: string): {
  margin: number;
  total: number;
} {
  const m = summary.match(/(\d+)\s*-\s*(\d+)/);
  if (!m) return { margin: -1, total: -1 };
  const g1 = Number(m[1]);
  const g2 = Number(m[2]);
  return { margin: Math.abs(g1 - g2), total: g1 + g2 };
}

export function updateAllTimeHeadToHeadMap(
  records: Record<string, AllTimeHeadToHeadRecord> | undefined,
  matchSummary: {
    season: number;
    homeClubId: string;
    homeClubName: string;
    awayClubId: string;
    awayClubName: string;
    homeGoals: number;
    awayGoals: number;
  }
): Record<string, AllTimeHeadToHeadRecord> {
  const next: Record<string, AllTimeHeadToHeadRecord> = { ...(records ?? {}) };
  const {
    season,
    homeClubId,
    homeClubName,
    awayClubId,
    awayClubName,
    homeGoals,
    awayGoals,
  } = matchSummary;

  const isHomeClubA = homeClubId <= awayClubId;
  const pairKey = getCanonicalPairKey(homeClubId, awayClubId);
  const clubAId = isHomeClubA ? homeClubId : awayClubId;
  const clubAName = isHomeClubA ? homeClubName : awayClubName;
  const clubBId = isHomeClubA ? awayClubId : homeClubId;
  const clubBName = isHomeClubA ? awayClubName : homeClubName;

  const prev: AllTimeHeadToHeadRecord = next[pairKey] ?? {
    pairKey,
    clubAId,
    clubAName,
    clubBId,
    clubBName,
    totalMatches: 0,
    clubAWins: 0,
    clubBWins: 0,
    draws: 0,
    clubAGoals: 0,
    clubBGoals: 0,
    biggestWinSummary: '',
    unbeatenStreakClubId: null,
    unbeatenStreakCount: 0,
    lastResultSummary: '',
  };

  const goalsForA = isHomeClubA ? homeGoals : awayGoals;
  const goalsForB = isHomeClubA ? awayGoals : homeGoals;
  const margin = Math.abs(homeGoals - awayGoals);
  const totalGoals = homeGoals + awayGoals;

  let clubAWins = prev.clubAWins;
  let clubBWins = prev.clubBWins;
  let draws = prev.draws;
  let unbeatenStreakClubId = prev.unbeatenStreakClubId;
  let unbeatenStreakCount = prev.unbeatenStreakCount;
  let biggestWinSummary = prev.biggestWinSummary;

  const lastResultSummary = `${homeClubName} ${homeGoals}-${awayGoals} ${awayClubName} (Musim ${season})`;

  if (homeGoals === awayGoals) {
    draws += 1;
    if (prev.unbeatenStreakClubId) {
      unbeatenStreakCount = prev.unbeatenStreakCount + 1;
    } else {
      unbeatenStreakClubId = null;
      unbeatenStreakCount = 0;
    }
  } else {
    const winnerId = homeGoals > awayGoals ? homeClubId : awayClubId;
    const winnerName = homeGoals > awayGoals ? homeClubName : awayClubName;
    const loserName = homeGoals > awayGoals ? awayClubName : homeClubName;
    const winGoals = Math.max(homeGoals, awayGoals);
    const loseGoals = Math.min(homeGoals, awayGoals);

    if (winnerId === clubAId) clubAWins += 1;
    else clubBWins += 1;

    if (prev.unbeatenStreakClubId === winnerId) {
      unbeatenStreakCount = prev.unbeatenStreakCount + 1;
    } else {
      unbeatenStreakClubId = winnerId;
      unbeatenStreakCount = 1;
    }

    const prevBest = parseSummaryMarginAndTotal(prev.biggestWinSummary);
    if (
      !prev.biggestWinSummary ||
      margin > prevBest.margin ||
      (margin === prevBest.margin && totalGoals > prevBest.total)
    ) {
      biggestWinSummary = `${winnerName} ${winGoals}-${loseGoals} ${loserName} (Musim ${season})`;
    }
  }

  next[pairKey] = {
    pairKey,
    clubAId,
    clubAName,
    clubBId,
    clubBName,
    totalMatches: prev.totalMatches + 1,
    clubAWins,
    clubBWins,
    draws,
    clubAGoals: prev.clubAGoals + goalsForA,
    clubBGoals: prev.clubBGoals + goalsForB,
    biggestWinSummary,
    unbeatenStreakClubId,
    unbeatenStreakCount,
    lastResultSummary,
  };

  return next;
}

export interface SeasonHeadToHeadEvaluation {
  meetings: SeasonHeadToHeadMeeting[];
  homeWins: number;
  awayWins: number;
  draws: number;
  angle: HeadToHeadAngle;
  angleBadge: string;
  revengeSeekerSide: 'HOME' | 'AWAY' | 'NONE';
  revengePhaseBonus: number;
  headlineNote: string;
  preMatchNarrative: string;
  allTimeRecord?: AllTimeHeadToHeadRecord;
  allTimeMilestoneBroken?: boolean;
  allTimeMilestoneNote?: string;
}

function buildAllTimeContextSentence(
  homeClubId: string,
  homeClubName: string,
  awayClubName: string,
  allTimeRecord?: AllTimeHeadToHeadRecord
): string {
  if (!allTimeRecord || allTimeRecord.totalMatches <= 0) return '';

  const isHomeA = allTimeRecord.clubAId === homeClubId;
  const homeAllTimeWins = isHomeA
    ? allTimeRecord.clubAWins
    : allTimeRecord.clubBWins;
  const awayAllTimeWins = isHomeA
    ? allTimeRecord.clubBWins
    : allTimeRecord.clubAWins;
  const total = allTimeRecord.totalMatches;

  if (homeAllTimeWins === 0 && total >= 2) {
    return ` Dalam ${total} pertemuan sepanjang masa, ${homeClubName} belum pernah menang atas ${awayClubName} (${awayAllTimeWins} kalah, ${allTimeRecord.draws} imbang)${allTimeRecord.biggestWinSummary ? ` dengan rekor terbesar ${allTimeRecord.biggestWinSummary}` : ''}.`;
  }
  if (awayAllTimeWins === 0 && total >= 2) {
    return ` Dalam ${total} pertemuan sepanjang masa, ${awayClubName} belum pernah menang atas ${homeClubName} (${homeAllTimeWins} kalah, ${allTimeRecord.draws} imbang)${allTimeRecord.biggestWinSummary ? ` dengan rekor terbesar ${allTimeRecord.biggestWinSummary}` : ''}.`;
  }
  if (
    allTimeRecord.unbeatenStreakClubId &&
    allTimeRecord.unbeatenStreakCount >= 3
  ) {
    const streakClubName =
      allTimeRecord.unbeatenStreakClubId === allTimeRecord.clubAId
        ? allTimeRecord.clubAName
        : allTimeRecord.clubBName;
    return ` Ini menjadi pertemuan ke-${total + 1} sepanjang masa: ${streakClubName} datang membawa rentetan ${allTimeRecord.unbeatenStreakCount} laga beruntun tanpa terkalahkan dalam duel ini.`;
  }
  return ` Pertemuan ke-${total + 1} sepanjang masa kedua klub ini menyisakan catatan seimbang: ${homeClubName} mengoleksi ${homeAllTimeWins} kemenangan, ${awayClubName} ${awayAllTimeWins} kemenangan, dan ${allTimeRecord.draws} kali imbang${allTimeRecord.lastResultSummary ? ` (terakhir: ${allTimeRecord.lastResultSummary})` : ''}.`;
}

export function evaluateSeasonHeadToHead(
  homeClubId: string,
  homeClubName: string,
  awayClubId: string,
  awayClubName: string,
  seasonMeetings: SeasonHeadToHeadMeeting[] = [],
  allTimeRecord?: AllTimeHeadToHeadRecord
): SeasonHeadToHeadEvaluation {
  const meetings = seasonMeetings
    .filter(
      (m) =>
        (m.homeClubId === homeClubId && m.awayClubId === awayClubId) ||
        (m.homeClubId === awayClubId && m.awayClubId === homeClubId)
    )
    .sort((a, b) => a.matchweek - b.matchweek);

  let homeWins = 0;
  let awayWins = 0;
  let draws = 0;

  for (const m of meetings) {
    if (m.homeGoals === m.awayGoals) {
      draws += 1;
      continue;
    }
    const winnerClubId = m.homeGoals > m.awayGoals ? m.homeClubId : m.awayClubId;
    if (winnerClubId === homeClubId) homeWins += 1;
    else if (winnerClubId === awayClubId) awayWins += 1;
  }

  const allTimeSentence = buildAllTimeContextSentence(
    homeClubId,
    homeClubName,
    awayClubName,
    allTimeRecord
  );

  if (meetings.length === 0) {
    return {
      meetings: [],
      homeWins: 0,
      awayWins: 0,
      draws: 0,
      angle: 'FIRST_MEETING',
      angleBadge: 'Pertemuan Perdana Musim Ini',
      revengeSeekerSide: 'NONE',
      revengePhaseBonus: 0,
      headlineNote: `Pertemuan pertama musim ini antara ${homeClubName} dan ${awayClubName}.`,
      preMatchNarrative: `Ini merupakan bentrokan perdana antara ${homeClubName} dan ${awayClubName} sepanjang musim ini. Tanpa beban skor sebelumnya, kedua pelatih bebas membaca kekuatan lawan sejak peluit pertama untuk mencuri pijakan awal dalam persaingan musim.${allTimeSentence}`,
      allTimeRecord,
    };
  }

  const last = meetings[meetings.length - 1];
  const margin = Math.abs(last.homeGoals - last.awayGoals);
  const lastScoreText = `${last.homeGoals}-${last.awayGoals}`;
  const totalRecordText = `(${homeClubName} ${homeWins} menang, ${awayClubName} ${awayWins} menang, ${draws} imbang musim ini)`;

  if (margin === 0) {
    return {
      meetings,
      homeWins,
      awayWins,
      draws,
      angle: 'STALEMATE_REMATCH',
      angleBadge: 'Ulangan Laga Imbang',
      revengeSeekerSide: 'NONE',
      revengePhaseBonus: 0.01,
      headlineNote: `Ulangan hasil imbang ${lastScoreText} pada Pekan ${last.matchweek} — kedua kubu memburu pemenang.`,
      preMatchNarrative: `Kenangan hasil imbang ${lastScoreText} pada Pekan ${last.matchweek} masih membekas di benak kedua kubu ${totalRecordText}. Kali ini, baik ${homeClubName} maupun ${awayClubName} sama-sama berambisi memecah kebuntuan dan membawa pulang kemenangan penuh.${allTimeSentence}`,
      allTimeRecord,
    };
  }

  const lastWinnerIsCurrentHome =
    (last.homeGoals > last.awayGoals ? last.homeClubId : last.awayClubId) ===
    homeClubId;
  const revengeSeekerSide: 'HOME' | 'AWAY' = lastWinnerIsCurrentHome
    ? 'AWAY'
    : 'HOME';
  const loserName = revengeSeekerSide === 'HOME' ? homeClubName : awayClubName;
  const winnerName = revengeSeekerSide === 'HOME' ? awayClubName : homeClubName;

  if (margin >= 3) {
    return {
      meetings,
      homeWins,
      awayWins,
      draws,
      angle: 'HUMILIATION_REVENGE',
      angleBadge: 'Misi Penebusan Harga Diri',
      revengeSeekerSide,
      revengePhaseBonus: 0.05,
      headlineNote: `${loserName} usung misi penebusan harga diri usai kalah ${lastScoreText} pada Pekan ${last.matchweek}.`,
      preMatchNarrative: `Atmosfer balas dendam menyelimuti stadion setelah ${loserName} dihajar telak ${lastScoreText} oleh ${winnerName} pada Pekan ${last.matchweek} lalu ${totalRecordText}. Kekalahan menyakitkan itu belum dilupakan — duel kali ini menjadi panggung penebusan harga diri dengan tensi dan fokus berlipat ganda.${allTimeSentence}`,
      allTimeRecord,
    };
  }

  return {
    meetings,
    homeWins,
    awayWins,
    draws,
    angle: 'CLOSE_REVENGE',
    angleBadge: 'Agenda Balas Dendam',
    revengeSeekerSide,
    revengePhaseBonus: 0.03,
    headlineNote: `${loserName} bertekad membalas kekalahan tipis ${lastScoreText} dari ${winnerName} pada Pekan ${last.matchweek}.`,
    preMatchNarrative: `Laga ini sarat agenda balas dendam setelah ${loserName} harus mengakui keunggulan tipis ${winnerName} dengan skor ${lastScoreText} pada Pekan ${last.matchweek} ${totalRecordText}. Rasa penasaran atas hasil ketat tersebut dipastikan memanaskan setiap duel perebutan bola sejak menit awal.${allTimeSentence}`,
    allTimeRecord,
  };
}

export function evaluateRivalryMatchImpact(params: {
  rivalry: ClubRivalryInfo;
  homeAvgOvr: number;
  awayAvgOvr: number;
  homeAvgAggression: number;
  awayAvgAggression: number;
  homeStrategyId: string;
  awayStrategyId: string;
  tightScoreAt60?: boolean;
  revengeSeekerSide?: 'HOME' | 'AWAY' | 'NONE';
}): RivalryMatchImpact {
  const {
    rivalry,
    homeAvgOvr,
    awayAvgOvr,
    homeAvgAggression,
    awayAvgAggression,
    homeStrategyId,
    awayStrategyId,
    tightScoreAt60 = false,
    revengeSeekerSide = 'NONE',
  } = params;

  const hasRevengeTension = revengeSeekerSide !== 'NONE';
  const ovrDiff = Number(Math.abs(homeAvgOvr - awayAvgOvr).toFixed(2));
  const combinedAvgAggression = Number(
    ((homeAvgAggression + awayAvgAggression) / 2).toFixed(1)
  );
  const tensionAdjustedAggression =
    combinedAvgAggression + (hasRevengeTension ? 3 : 0);

  const highPressStyles = new Set(['gegenpressing', 'high_line_offside']);
  const lowBlockStyles = new Set(['catenaccio', 'park_the_bus']);
  const extremeStyleClash =
    (highPressStyles.has(homeStrategyId) && lowBlockStyles.has(awayStrategyId)) ||
    (lowBlockStyles.has(homeStrategyId) && highPressStyles.has(awayStrategyId));

  const isGrittyDeadlock =
    (rivalry.intensity === 'HISTORIC_DERBY' ||
      rivalry.intensity === 'FIERCE_RIVALRY') &&
    ovrDiff < 3.5;

  const isHighCardWarzone =
    rivalry.intensity !== 'STANDARD' &&
    (tensionAdjustedAggression >= 68 || extremeStyleClash || tightScoreAt60);

  const reasons: string[] = [];
  if (isGrittyDeadlock) {
    reasons.push(
      `selisih kualitas kedua Starting XI sangat tipis (${ovrDiff.toFixed(1)} poin) di laga sarat gengsi`
    );
  }
  if (isHighCardWarzone) {
    if (tensionAdjustedAggression >= 68) {
      reasons.push(
        `karakter bermain kedua tim tergolong keras dan agresif`
      );
    }
    if (extremeStyleClash) {
      reasons.push(
        `benturan filosofi ekstrem antara tekanan garis tinggi dan blok pertahanan rapat`
      );
    }
    if (tightScoreAt60) {
      reasons.push(
        `skor masih ketat memasuki menit ke-60 sehingga duel tensi tinggi tak terelakkan`
      );
    }
  } else if (rivalry.isRivalry) {
    reasons.push(`atribut rivalitas klasik tetap menjaga tensi perebutan bola`);
  }
  if (hasRevengeTension) {
    reasons.push(
      `tensi ekstra akibat misi balas dendam dari pertemuan sebelumnya`
    );
  }

  const shotVolumeMultiplier = isGrittyDeadlock ? 0.83 : 1.0;

  const foulMultiplier = isHighCardWarzone
    ? Number(
        clamp(
          1.35 +
            (rivalry.intensity === 'HISTORIC_DERBY' ? 0.1 : 0.05) +
            (extremeStyleClash ? 0.05 : 0) +
            (tightScoreAt60 ? 0.05 : 0) +
            (hasRevengeTension ? 0.05 : 0),
          1.35,
          1.6
        ).toFixed(2)
      )
    : hasRevengeTension
      ? 1.08
      : 1.0;

  const yellowCardMultiplier = isHighCardWarzone
    ? Number(
        clamp(
          1.7 +
            (rivalry.intensity === 'HISTORIC_DERBY' ? 0.25 : 0.12) +
            (extremeStyleClash ? 0.15 : 0) +
            (tensionAdjustedAggression >= 72 ? 0.1 : 0) +
            (hasRevengeTension ? 0.08 : 0),
          1.7,
          2.28
        ).toFixed(2)
      )
    : hasRevengeTension
      ? 1.12
      : 1.0;

  const rivalryDynamicTag: RivalryDynamicTag = isHighCardWarzone
    ? 'HIGH_CARD_WARZONE'
    : isGrittyDeadlock
      ? 'GRITTY_DEADLOCK'
      : rivalry.isRivalry
        ? 'BALANCED_DERBY'
        : 'NORMAL';

  return {
    rivalryDynamicTag,
    isGrittyDeadlock,
    isHighCardWarzone,
    extremeStyleClash,
    tightScoreAt60,
    ovrDiff,
    combinedAvgAggression,
    shotVolumeMultiplier,
    foulMultiplier,
    yellowCardMultiplier,
    secondYellowChanceBonus: isHighCardWarzone ? 0.22 : hasRevengeTension ? 0.04 : 0,
    straightRedLateBonus: isHighCardWarzone ? 0.07 : 0,
    reasons,
  };
}


export function buildSupporterAtmosphereNarrative(params: {
  homeClubName: string;
  awayClubName: string;
  supporterImpact: MatchSupporterImpact;
  rivalry: ClubRivalryInfo;
  homePhilosophy: ClubPhilosophyEvaluation;
  awayPhilosophy: ClubPhilosophyEvaluation;
  homeGoals: number;
  awayGoals: number;
  outcome: 'HOME_WIN' | 'DRAW' | 'AWAY_WIN';
  homeStats: TeamMatchStatistics;
  awayStats: TeamMatchStatistics;
  homeStrategyId: string;
  awayStrategyId: string;
}): SupporterAtmosphereNarrative {
  const {
    homeClubName,
    awayClubName,
    supporterImpact,
    rivalry,
    homePhilosophy,
    outcome,
    homeGoals,
    awayGoals,
    homeStats,
    awayStats,
    homeStrategyId,
    awayStrategyId,
  } = params;

  const { stadiumName, ultrasGroup, fanaticismIndex } = supporterImpact.homeProfile;
  const atm = supporterImpact.effectiveMatchdayAtmosphere;
  const homePassive =
    homeStrategyId === 'park_the_bus' || homeStrategyId === 'catenaccio';
  const awayPassive =
    awayStrategyId === 'park_the_bus' || awayStrategyId === 'catenaccio';

  let preMatch = '';
  if (rivalry.intensity === 'HISTORIC_DERBY') {
    preMatch = pickRandom([
      `Saat pemain keluar dari lorong ${stadiumName}, lautan koreografi tifo raksasa bentukan ${ultrasGroup} membentang memenuhi tribun. Nyanyian serentak menggema menyambut ${rivalry.rivalryName}, sementara siulan memekakkan telinga langsung menghantam kubu ${awayClubName}.`,
      `${stadiumName} berubah menjadi kawah mendidih menjelang ${rivalry.rivalryName}! Ribuan syal terangkat tinggi oleh ${ultrasGroup} disertai nyanyian penuh intimidasi yang mengiringi setiap langkah pertama pemain ${awayClubName} di atas rumput.`,
    ]);
  } else if (atm >= 92 || fanaticismIndex >= 92) {
    preMatch = pickRandom([
      `Gemuruh ${ultrasGroup} menggetarkan atap ${stadiumName} begitu kedua tim melangkah keluar terowongan. Koreografi megah dan chant tanpa henti menciptakan atmosfer luar biasa yang memompa adrenalin ${homeClubName}.`,
      `Puluhan ribu suporter ${homeClubName} menyatukan suara di ${stadiumName}, membentuk dinding akustik intimidatif yang membuat pemain tamu terlihat waspada bahkan sebelum kickoff.`,
    ]);
  } else if (atm >= 84) {
    preMatch = pickRandom([
      `Tribun ${stadiumName} terisi penuh dengan dukungan hangat ${ultrasGroup}. Chant penuh semangat mengalir dari kedua sisi gawang memberi dorongan percaya diri bagi ${homeClubName}.`,
      `Atmosfer kompetitif menyelimuti ${stadiumName} saat laga dimulai; para pendukung setia ${homeClubName} menyanyikan lagu kebesaran klub sambil menanti awal agresif dari tim kesayangannya.`,
    ]);
  } else {
    preMatch = `Suasana tertib namun penuh antusiasme mewarnai ${stadiumName}. Para pendukung ${homeClubName} menyambut pemain dengan tepuk tangan meriah berharap permainan rapi dan menghibur.`;
  }

  let inMatch = '';
  if (homePhilosophy.tier === 'BENTURAN_FILOSOFI') {
    inMatch = pickRandom([
      `Sepanjang laga, kegelisahan terdengar jelas dari tribun ${stadiumName}. Permainan ${homeClubName} yang terasa asing dan bertentangan dengan DNA ${homePhilosophy.profile.philosophyName} memicu gumaman kecewa setiap kali bola dikembalikan ke belakang.`,
      `Suporter ${homeClubName} tampak frustrasi menyaksikan timnya kehilangan identitas di atas lapangan; beberapa siulan tajam terdengar saat skema yang diterapkan gagal memicu gelombang serangan.`,
    ]);
  } else if (awayPassive && awayStats.possession <= 43) {
    inMatch = pickRandom([
      `Gelombang serangan ${homeClubName} disambut gemuruh tiada henti dari ${ultrasGroup}, diselingi siulan tajam setiap kali pemain ${awayClubName} tampak memperlambat tempo atau mengulur waktu.`,
      `Tekanan konstan tuan rumah membuat ${stadiumName} bergemuruh bak ombak; publik terus mencemooh taktik bertahan rapat ${awayClubName} sambil menuntut gol pemecah kebuntuan.`,
    ]);
  } else if (homePassive && homeStats.shots <= 7) {
    inMatch = `Publik ${stadiumName} sempat terlihat tidak sabar melihat ${homeClubName} bermain terlalu hati-hati di kandang sendiri, menanti keberanian lebih besar saat memasuki sepertiga akhir.`;
  } else if (homeStats.shots >= 14 || homeStats.bigChances >= 3) {
    inMatch = pickRandom([
      `Setiap kali ${homeClubName} menyerbu kotak penalti, tribun ${stadiumName} bangkit serentak. Sorakan menggema tiap tembakan mengarah ke gawang dan menambah tekanan berat bagi lini belakang ${awayClubName}.`,
      `Irama serangan bertubi-tubi ${homeClubName} menyalakan api di ${ultrasGroup}; nyanyian dukungan terus mengeras hingga detik-detik akhir pertandingan.`,
    ]);
  } else {
    inMatch = `Chant ${ultrasGroup} tetap setia mengawal jalannya laga yang ketat, memberi napas tambahan bagi ${homeClubName} setiap kali duel lini tengah memanas.`;
  }

  let postMatch = '';
  const goalDiff = homeGoals - awayGoals;
  if (outcome === 'HOME_WIN') {
    postMatch =
      rivalry.isRivalry || goalDiff >= 2
        ? `Peluit panjang disambut ledakan euforia di ${stadiumName}! Para pemain ${homeClubName} merayakan kemenangan ${homeGoals}-${awayGoals} di depan ${ultrasGroup} yang menolak beranjak dari tribun.`
        : `Tepuk tangan berdiri mengalir di seluruh sudut ${stadiumName} setelah ${homeClubName} berhasil mengamankan kemenangan penting ${homeGoals}-${awayGoals}.`;
  } else if (outcome === 'DRAW') {
    postMatch =
      homePhilosophy.tier === 'BENTURAN_FILOSOFI'
        ? `Hasil imbang ${homeGoals}-${awayGoals} diakhiri dengan campuran tepuk tangan tipis dan siulan kecewa; pendukung ${homeClubName} menuntut kembalinya identitas sejati klub.`
        : `Publik ${stadiumName} memberikan apresiasi atas perjuangan keras ${homeClubName} meski harus puas berbagi angka ${homeGoals}-${awayGoals} di akhir laga.`;
  } else {
    postMatch =
      goalDiff <= -2 || atm >= 90
        ? `Hening sesaat diikuti kekecewaan tajam menyelimuti ${stadiumName}. Kekalahan ${homeGoals}-${awayGoals} di hadapan ${ultrasGroup} meninggalkan tekanan berat bagi ruang ganti ${homeClubName}.`
        : `${awayClubName} meninggalkan ${stadiumName} di tengah riuh kecil para pendukung tamunya, sementara publik tuan rumah pulang dengan rasa getir usai tumbang ${homeGoals}-${awayGoals}.`;
  }

  return { preMatch, inMatch, postMatch };
}

export interface CareerAwards {
  goldenBoot: number;
  goldenGlove: number;
  ballonDor: number;
  playmaker?: number;
  defenderOfSeason?: number;
  midfielderOfSeason?: number;
  youngPlayerOfSeason?: number;
  teamOfTheSeason?: number;
}

export interface Player {
  id: string;
  name: string;
  age: number;
  nationality: string;
  originClubId: string;
  currentClubId: string;
  clubId?: string | null;
  squadTier?: SquadTier;
  primaryPos: PositionCode;
  primaryPosition?: PositionCode;
  secondaryPos: PositionCode | null;
  secondaryPositions?: PositionCode[];
  shirtNumber?: number;
  consecutiveStarterWeeks?: number;
  matchSharpness?: number; // 40..100 (diperoleh dari laga uji coba & laga resmi)
  justRecoveredFromInjury?: boolean;
  baseOvr: number;
  overall?: number;
  potential?: number;
  pace?: number;
  shooting?: number;
  passing?: number;
  dribbling?: number;
  defending?: number;
  physical?: number;
  vision?: number;
  heading?: number;
  goalkeeping?: number;
  ovrProgress?: number;
  form: number;
  morale?: number;
  leadership?: number;
  weeksAtClub?: number;
  stamina: number;
  aggression?: number;
  tmYellowCards?: number;
  tmRedCards?: number;
  tmMatchesPlayed?: number;
  yellowCards: number;
  yellowCardsAccumulated?: number;
  suspendedWeeks: number;
  suspendedMatchesRemaining?: number;
  activeSuspensionReason?: string;
  injuryWeeks: number;
  injuredMatchesRemaining?: number;
  injuryMatchesRemaining?: number;
  activeInjuryDiagnosis?: string;
  activeInjuryCause?: InjuryCauseType;
  activeInjurySeverity?: InjurySeverityTier;
  rhythmRecoveryMatchesRemaining?: number;
  contract?: PlayerContract;
  marketValue?: number;
  seasonApps: number;
  seasonAppearances?: number;
  seasonMinutes?: number;
  seasonSubsOn?: number;
  seasonGoals: number;
  seasonAssists: number;
  seasonCleanSheets: number;
  seasonConceded: number;
  seasonSaves: number;
  seasonInterceptions?: number;
  seasonClearances?: number;
  seasonShotsBlocked?: number;
  seasonPassesCompleted?: number;
  seasonPassesAttempted?: number;
  seasonDribblesCompleted?: number;
  seasonDribblesAttempted?: number;
  seasonTacklesAndInterceptions?: number;
  seasonTechnicalTotals?: PlayerSeasonTechnicalTotals;
  seasonKeyDuelsWon: number;
  seasonMotmCount: number;
  seasonYellowCards?: number;
  seasonRedCards: number;
  seasonBlunders?: number;
  seasonH2hDeltaSum: number;
  seasonRatingSum?: number;
  seasonAvgRating?: number;
  seasonOvrDelta?: number;
  careerApps?: number;
  careerGoals?: number;
  careerAssists?: number;
  careerCleanSheets?: number;
  careerMotm?: number;
  careerStats?: {
    apps: number;
    goals: number;
    assists: number;
    cleanSheets: number;
    motm: number;
    trophies: number;
  };
  careerAwards: CareerAwards;
  traits?: DynamicTrait[];
}

export interface Coach {
  id: string;
  name: string;
  nationality: string;
  age: number;
  rating: number;
  tacticalRating?: number;
  playerDevelopment?: number;
  preferredPhilosophy?: string;
  preferredFormations: string[];
  preferredTactic: string;
  contractYearsRemaining?: number;
  annualSalary?: number;
  aggressionRating?: number;
  formationMastery?: Record<string, number>;
  tacticMastery?: Record<string, number>;
  formationUsageCount?: Record<string, number>;
  tacticUsageCount?: Record<string, number>;
  touchlineBanRemaining?: number;
  traits?: DynamicTrait[];
  currentClubId?: string | null;
  isUnemployed?: boolean;
  isInterim?: boolean;
  lastClubId?: string | null;
  lastFiredWeek?: number;
  inspiredArchetype?: string;
  careerNote?: string;
}

export interface FormationSlot {
  slotIndex: number;
  pos: PositionCode;
  zone: PitchZone;
  x: number;
  y: number;
}

export interface Formation {
  id: string;
  name: string;
  category: 'Attacking' | 'Balanced' | 'Control' | 'Defensive' | string;
  hasWingPresence: boolean;
  slots: FormationSlot[];
}

export interface StrategyQuantumParams {
  basePhaseRad: number;
  tunnelKappa: number;
  fermiTemp: number;
}

export interface Strategy {
  id: string;
  name: string;
  description: string;
  staminaDrain: number;
  wingZoneBonus: number;
  strongAgainst: string[];
  weakAgainst: string[];
  idealFormations: string[];
  quantumParams: StrategyQuantumParams;
}

export interface QuantumMatrix {
  description?: string;
  coachAlignmentPhaseShift: {
    fullMatch: number;
    partialMatch: number;
    mismatch: number;
  };
  formationTacticHarmonyShift: {
    idealFormation: number;
    standardFormation: number;
    wingPlayWithoutWingPenalty: number;
  };
  phaseDiffMatrix: Record<string, Record<string, number>>;
}

export interface ClubSetup {
  id: string;
  name: string;
  shortName: string;
  coach: Coach;
  formation: Formation;
  strategy: Strategy;
  selectedFormationIds?: string[]; // Pilihan langsung maksimal 3 formasi
  selectedTacticIds?: string[]; // Pilihan langsung maksimal 2 taktik
  startingXI: Player[];
  bench?: Player[];
  consecutiveStrategyWeeks?: number;
  captainId?: string;
  viceCaptainId?: string;
  isGamer?: boolean;
  coachRotationDelegated?: boolean;
  isFriendlyMatch?: boolean;
  previousStarterIds?: string[];
  lastStrategyId?: string;
  tacticChangedThisWeek?: boolean;
  leagueRank?: number;
  isTopTableDuel?: boolean;
  nextMatchHarmonyBonus?: number;
  nextMatchOvrTempBonus?: number;
  campTacticalBonus?: number;
  campInjuryReduction?: number;
  presidentTraits?: DynamicTrait[];
  supporterFanaticism?: number;
  supporterMood?: number;
  marketTier?: 'ELITE' | 'CONTENDER' | 'MID_TABLE' | 'CHALLENGER';
  rivalryModifiers?: {
    hasRivalry: boolean;
    highestTierLabel?: string;
    stadiumEnergyBoost: number;
    cardRiskMultiplier: number;
    intensityXgBoost: number;
  };
}

// Validasi pemilihan langsung 3 formasi & 2 taktik klub
export function validateSelectedTacticalLoadout(params: {
  selectedFormationIds: string[];
  selectedTacticIds: string[];
  allFormations: Formation[];
  allStrategies: Strategy[];
  activeFormationId?: string;
  activeStrategyId?: string;
}): {
  selectedFormations: Formation[];
  selectedTactics: Strategy[];
  activeFormation: Formation;
  activeStrategy: Strategy;
} {
  const {
    selectedFormationIds,
    selectedTacticIds,
    allFormations,
    allStrategies,
    activeFormationId,
    activeStrategyId,
  } = params;

  const uniqueFormIds = Array.from(new Set(selectedFormationIds)).filter((id) =>
    allFormations.some((f) => f.id === id)
  );
  for (const f of allFormations) {
    if (uniqueFormIds.length >= 3) break;
    if (!uniqueFormIds.includes(f.id)) uniqueFormIds.push(f.id);
  }
  const selectedFormations = uniqueFormIds
    .slice(0, 3)
    .map((id) => allFormations.find((f) => f.id === id)!)
    .filter(Boolean);

  const uniqueTacIds = Array.from(new Set(selectedTacticIds)).filter((id) =>
    allStrategies.some((s) => s.id === id)
  );
  for (const s of allStrategies) {
    if (uniqueTacIds.length >= 2) break;
    if (!uniqueTacIds.includes(s.id)) uniqueTacIds.push(s.id);
  }
  const selectedTactics = uniqueTacIds
    .slice(0, 2)
    .map((id) => allStrategies.find((s) => s.id === id)!)
    .filter(Boolean);

  const activeFormation =
    selectedFormations.find((f) => f.id === activeFormationId) ??
    selectedFormations[0] ??
    allFormations[0];

  const activeStrategy =
    selectedTactics.find((s) => s.id === activeStrategyId) ??
    selectedTactics[0] ??
    allStrategies[0];

  return {
    selectedFormations,
    selectedTactics,
    activeFormation,
    activeStrategy,
  };
}

export interface PositionNeedSummary {
  pos: PositionCode;
  maxStartersIn3Formations: number;
  benchAllocation: number;
  neededTotal: number;
  ownedPrimary: number;
  ownedSecondary: number;
  remainingNeeded: number;
}

export interface SquadNeedsReport {
  totalTarget: number;
  totalOwned: number;
  totalRemaining: number;
  positions: PositionNeedSummary[];
  compactTargetLabel: string;
  compactProgressLabel: string;
}

export interface ClubAggressionProfile {
  overallAggression: number;
  strategyAggression: number;
  coachAggression: number;
  squadAggression: number;
  tacticalDiscipline: number;
}

export interface EvaluatedPlayerSlot {
  player: Player;
  slotIndex: number;
  assignedPos: PositionCode;
  zone: PitchZone;
  positionMultiplier: number;
  staminaMultiplier: number;
  synergyBonus: number;
  harmonyScore: number;
  moraleScore: number;
  formBonus: number;
  aggressionFactor: number;
  effectiveOvr: number;
  h2hDelta: number;
  matchRating: number;
  isCaptain: boolean;
  isViceCaptain: boolean;
  isSubstitute?: boolean;
  enteredMinute: number;
  exitedMinute: number;
  entangledPartnerIds?: string[];
  quantumEntanglementBonus?: number;
  observerEffectPole?: 'POSITIVE' | 'NEGATIVE' | 'NEUTRAL';
  quantumZenoHarmonyPenalty?: number;
}

export type SubstitutionReason =
  | 'EARLY_FATIGUE'
  | 'INJURY'
  | 'FATIGUE'
  | 'TACTICAL';

export interface MatchSubstitutionEvent {
  minute: number;
  teamId: string;
  playerOutId: string;
  playerOutName: string;
  playerOutPos: PositionCode;
  playerInId: string;
  playerInName: string;
  playerInPos: PositionCode;
  reason: SubstitutionReason;
}

export type MatchEventType =
  | 'GOAL'
  | 'SUB'
  | 'CARD'
  | 'INJURY'
  | 'SAVE'
  | 'BIG_CHANCE_MISSED'
  | 'WOODWORK'
  | 'GREAT_SAVE'
  | 'HARD_TACKLE'
  | 'BLUNDER'
  | 'INTERCEPT'
  | 'CLEARANCE'
  | 'SHOT_BLOCKED'
  | 'GK_SWEEPER_RUSH'
  | 'PITCH_BRAWL';

export interface BlunderEvent {
  minute: number;
  playerId: string;
  playerName: string;
  teamId: string;
  opponentClubId: string;
  assignedPos: PositionCode;
  blunderType: 'FATAL_BACKPASS' | 'HEAVY_TOUCH' | 'AERIAL_MISJUDGMENT';
  causeLabels: string[];
  ratingPenalty: number;
  resultedInGoal: boolean;
  narrative: string;
}

export interface PitchBrawlEvent {
  minute: number;
  triggerTeamId: string;
  provokerPlayerId: string;
  provokerPlayerName: string;
  victimPlayerId?: string;
  victimPlayerName?: string;
  doubleRed: boolean;
  redCardPlayerIds: string[];
  yellowCardPlayerIds: string[];
  headline: string;
  narrative: string;
}

export interface MatchEvent {
  minute: number;
  type: MatchEventType;
  teamId: string;
  playerId?: string;
  playerName?: string;
  opponentPlayerId?: string;
  opponentPlayerName?: string;
  icon: string;
  title: string;
  narrative: string;
}

export interface ChronologicalHighlightEvent {
  minute: number;
  category:
    | 'GOAL'
    | 'SUB'
    | 'CARD'
    | 'INJURY'
    | 'SAVE'
    | 'BIG_CHANCE_MISSED'
    | 'WOODWORK'
    | 'GREAT_SAVE'
    | 'HARD_TACKLE'
    | 'BLUNDER'
    | 'INTERCEPT'
    | 'CLEARANCE'
    | 'SHOT_BLOCKED'
    | 'GK_SWEEPER_RUSH'
    | 'PITCH_BRAWL';
  teamId: string;
  icon: string;
  title: string;
  narrative: string;
}

export interface PlayerMatchStatLine {
  playerId: string;
  playerName: string;
  teamId: string;
  assignedPos: PositionCode;
  isStarter: boolean;
  isCaptain: boolean;
  isViceCaptain: boolean;
  minutesPlayed: number;
  subInMinute?: number;
  subOutMinute?: number;
  subReason?: SubstitutionReason;
  goals: number;
  assists: number;
  shots: number;
  shotsOnTarget: number;
  keyDuelsWon: number;
  foulsCommitted: number;
  saves: number;
  goalsConceded: number;
  passesCompleted?: number;
  passesAttempted?: number;
  dribblesCompleted?: number;
  dribblesAttempted?: number;
  tacklesAndInterceptions?: number;
  technicalCommentary?: string;
  yellowCard: boolean;
  redCard: boolean;
  ownGoals: number;
  harmonyScore: number;
  moraleBefore: number;
  moraleAfter: number;
  matchRating: number;
  ovrDelta: number;
}

export interface PlayerMatchPerformanceStats {
  playerId: string;
  playerName: string;
  position: string;
  minutesPlayed: number;
  goals: number;
  assists: number;
  shots: number;
  shotsOnTarget: number;
  bigChancesMissed: number;
  woodworkHits: number;
  keyPasses: number;
  tacticalHighlights: number; // kontribusi posisi (overlap, regista, playmaker, winger, hold-up)
  interceptions: number;
  clearances: number;
  shotsBlocked: number;
  saves: number;
  sweeperActions: number;
  foulsCommitted: number;
  yellowCards: number;
  redCards: number;
  blunders: number;
  goalsConcededWhileOnPitch: number;
  ratingDeltaSummary: string[]; // contoh: ["+1.15 Gol", "+0.32 Intersep", "-0.30 Kartu Kuning"]
  finalRating: number; // 4.0 - 10.0
}

export type InjuryCauseType =
  | 'MUSCLE_OVEREXERTION'
  | 'TACKLE_IMPACT'
  | 'PITCH_SLIP_TWIST'
  | 'AERIAL_COLLISION';

export type InjurySeverityTier = 'MINOR_1' | 'MODERATE_2_4' | 'SEVERE_5_10';

export interface DetailedInjuryReport {
  cause: InjuryCauseType;
  severity: InjurySeverityTier;
  diagnosisLabel: string;
  matchesOut: number;
  commentaryNote: string;
}

export type CardInfractionCause =
  | 'TACTICAL_CYNICAL_FOUL'
  | 'RECKLESS_LATE_TACKLE'
  | 'DISSENT_TIME_WASTING'
  | 'SERIOUS_FOUL_PLAY'
  | 'VIOLENT_CONDUCT_BRAWL';

export interface DetailedCardIncident {
  cause: CardInfractionCause;
  cardKind: 'YELLOW' | 'SECOND_YELLOW' | 'RED';
  suspensionMatches: number;
  disciplineLabel: string;
}

export interface PlayerSeasonAwardCandidate {
  playerId: string;
  playerName: string;
  clubId: string;
  clubName?: string;
  position: string;
  age: number;
  appearances: number;
  minutesPlayed: number;
  goals: number;
  assists: number;
  cleanSheets: number;
  saves: number;
  interceptions: number;
  clearances: number;
  shotsBlocked: number;
  tacticalHighlights: number;
  avgRating: number;
  motmCount?: number;
  yellowCards?: number;
  redCards?: number;
  blunders?: number;
  goalsConceded?: number;
  clubRank?: number;
}

export type SeasonAwardKey =
  | 'PLAYER_OF_THE_SEASON'
  | 'GOLDEN_BOOT'
  | 'PLAYMAKER_AWARD'
  | 'BEST_DEFENDER'
  | 'BEST_MIDFIELDER'
  | 'GOLDEN_GLOVE'
  | 'YOUNG_PLAYER_OF_THE_SEASON';

export interface SeasonAwardRankedEntry {
  candidate: PlayerSeasonAwardCandidate;
  score: number;
  summaryStatLine: string;
}

export interface SeasonAwardResult {
  awardKey: SeasonAwardKey;
  awardLabel: string;
  winner: PlayerSeasonAwardCandidate | null;
  runnerUp?: PlayerSeasonAwardCandidate | null;
  score: number;
  qualificationThresholdUsed: number;
  reliabilityMultiplierApplied: number;
  summaryStatLine: string;
  topRankedCandidates?: SeasonAwardRankedEntry[];
  eligibilityFallbackLabel?: string;
}

export interface UnifiedMatchLedgerEntry {
  minute: number;
  side: 'HOME' | 'AWAY';
  eventType:
    | 'GOAL'
    | 'BIG_CHANCE_MISSED'
    | 'WOODWORK'
    | 'GREAT_SAVE'
    | 'GK_SWEEPER_RUSH'
    | 'INTERCEPT'
    | 'CLEARANCE'
    | 'SHOT_BLOCKED'
    | 'FULLBACK_WINGBACK'
    | 'ANCHOR_REGISTA'
    | 'PLAYMAKER_MIDFIELDER'
    | 'WINGER_FLANK'
    | 'FORWARD_HOLDUP'
    | 'HARD_TACKLE'
    | 'INJURY'
    | 'CARD'
    | 'PITCH_BRAWL'
    | 'BLUNDER'
    | 'SUBSTITUTION'
    | 'STALEMATE';
  primaryPlayerId?: string;
  primaryPlayerName?: string;
  secondaryPlayerId?: string; // misalnya pemberi assist atau kiper yang melakukan save
  secondaryPlayerName?: string;
  defenderPlayerId?: string;
  defenderPlayerName?: string;
  cardKind?: 'YELLOW' | 'SECOND_YELLOW' | 'RED';
  cardIncident?: DetailedCardIncident;
  injuryReport?: DetailedInjuryReport;
  isLateDecisive?: boolean;
  ledToGoal?: boolean;
  isOwnGoal?: boolean;
  isPenalty?: boolean;
  isQuantumTunneling?: boolean;
  goalType?: GoalEvent['goalType'];
  subReason?: SubstitutionReason;
  subOutPlayerId?: string;
  subOutPlayerName?: string;
  doubleRed?: boolean;
  suspendedNextWeek?: boolean;
  quantumPrincipleTag?: 'ENTANGLEMENT' | 'OBSERVER_EFFECT' | 'QUANTUM_TUNNELING';
  quantumDetailNote?: string;
}

export interface PlayerSeasonContext {
  playerId: string;
  seasonAppearances: number;
  seasonGoals: number;
  seasonAssists: number;
  seasonAvgRating: number; // contoh: 7.45
  isTopClubPerformer?: boolean; // rating tertinggi di klub musim ini
  isInGoalOrAssistStreak?: boolean;
  isInFormSlump?: boolean; // seasonAvgRating < 6.35 setelah >= 3 laga
}

export type MatchWeatherCondition =
  | 'CLEAR_CRISP'
  | 'LIGHT_RAIN_SLICK'
  | 'HEAVY_DOWNPOUR'
  | 'GUSTY_WIND'
  | 'HUMID_WARM';

export interface MatchPitchAndWeather {
  weather: MatchWeatherCondition;
  weatherLabel: string;
  pitchConditionLabel: string;
  tempoNote: string;
}

export interface CommentaryContinuityState {
  activeHomeIds: Set<string>;
  activeAwayIds: Set<string>;
  subbedInRecord: Record<
    string,
    { minute: number; replacedName: string; reason: string; side: 'HOME' | 'AWAY' }
  >;
  yellowCardedPlayers: Record<string, { minute: number; name: string }>;
  lastMajorThread: {
    minute: number;
    type: string;
    side: 'HOME' | 'AWAY';
    playerName?: string;
    keeperName?: string;
  } | null;
}

export function rollRealisticMatchWeather(
  rng: () => number = Math.random
): MatchPitchAndWeather {
  const r = rng();
  if (r < 0.48) {
    return {
      weather: 'CLEAR_CRISP',
      weatherLabel: 'Cerah Sejuk',
      pitchConditionLabel: 'Rumput Karpet Ideal',
      tempoNote: 'Kondisi ideal mendukung aliran umpan pendek cepat dan kontrol bola bersih.',
    };
  }
  if (r < 0.7) {
    return {
      weather: 'LIGHT_RAIN_SLICK',
      weatherLabel: 'Gerimis Ringan',
      pitchConditionLabel: 'Rumput Basah Cepat',
      tempoNote: 'Permukaan licin membuat bola meluncur lebih cepat (zippy turf) di atas rumput.',
    };
  }
  if (r < 0.8) {
    return {
      weather: 'HEAVY_DOWNPOUR',
      weatherLabel: 'Hujan Deras',
      pitchConditionLabel: 'Basah & Tergenang Tipis',
      tempoNote: 'Genangan tipis memicu lebih banyak duel fisik, umpan tertahan, dan tekel meluncur.',
    };
  }
  if (r < 0.9) {
    return {
      weather: 'GUSTY_WIND',
      weatherLabel: 'Angin Kencang',
      pitchConditionLabel: 'Normal Berangin',
      tempoNote: 'Embusan angin menguji akurasi umpan lambung jauh, sepak pojok, dan tendangan gawang.',
    };
  }
  return {
    weather: 'HUMID_WARM',
    weatherLabel: 'Hangat & Lembap',
    pitchConditionLabel: 'Kering & Menguras Stamina',
    tempoNote: 'Udara lembap membuat konsumsi stamina pemain terasa jauh lebih berat di 20 menit terakhir.',
  };
}

export interface LeadershipImpactSummary {
  activeLeaderId: string | null;
  activeLeaderName: string | null;
  role: 'CAPTAIN' | 'VICE_CAPTAIN' | 'NONE';
  leadershipLevel: number;
  composureBonus: number;
  decoherenceResistance: number;
}

export interface ZoneDuelSummary {
  zoneName: 'MIDFIELD' | 'LEFT_FLANK' | 'RIGHT_FLANK' | 'PENALTY_BOX';
  homeScore: number;
  awayScore: number;
  delta: number;
}

export interface StoppageTimeBreakdown {
  firstHalfSeconds: number;
  secondHalfSeconds: number;
  firstHalfMinutes: number;
  secondHalfMinutes: number;
  firstHalfDetails: {
    goalsSec: number;
    subsSec: number;
    injuriesSec: number;
    yellowsSec: number;
    redsSec: number;
    varSaotSec: number;
    coolingBreakSec: number;
  };
  secondHalfDetails: {
    goalsSec: number;
    subsSec: number;
    injuriesSec: number;
    yellowsSec: number;
    redsSec: number;
    varSaotSec: number;
    timeWastingSec: number;
    coolingBreakSec: number;
  };
}

export interface CoolingBreakRecord {
  minute: 30 | 75;
  reason: string;
  staminaRecoveryPct: number;
  addedStoppageSeconds: number;
}

export interface WalkoverForfeitResult {
  triggered: boolean;
  forfeitingClubId: string;
  forfeitingClubName: string;
  beneficiaryClubId: string;
  beneficiaryClubName: string;
  activePlayersRemaining: number;
  minute: number;
  awardedScore: '3-0' | '0-3';
  reason: string;
}

export interface GoalEvent {
  minute: number;
  stoppageExtraMinute?: number;
  displayMinuteLabel?: string;
  teamId: string;
  scorerId: string;
  scorerName: string;
  assistId?: string;
  assistName?: string;
  assistType?: string;
  goalType: GoalProcessType;
  goalTypeLabel: string;
  isPenalty: boolean;
  isOwnGoal: boolean;
  isQuantumTunneling: boolean;
  concededPenaltyById?: string;
  concededPenaltyByName?: string;
  scoreAfterGoal: string;
  narrative: string;
}

export interface DisciplineInjuryEvent {
  minute: number;
  stoppageExtraMinute?: number;
  displayMinuteLabel?: string;
  playerId: string;
  playerName: string;
  teamId: string;
  type: 'YELLOW_CARD' | 'RED_CARD' | 'INJURY';
  injurySource?: 'OPPONENT_FOUL' | 'MATCH_STRAIN';
  causedByTeamId?: string;
  injuryWeeks?: number;
  injuryReport?: DetailedInjuryReport;
  isSecondYellow?: boolean;
  isConcussion?: boolean;
  cardIncident?: DetailedCardIncident;
  suspendedNextWeek: boolean;
}

export interface TeamMatchStatistics {
  possession: number;
  shots: number;
  shotsOnTarget: number;
  bigChances: number;
  saves: number;
  corners: number;
  fouls: number;
  offsides: number;
  yellowCards: number;
  redCards: number;
  passAccuracy: number;
  teamHarmony: number;
  teamMorale: number;
  teamAggression: number;
  coachFormationMastery: number;
  coachTacticMastery: number;
  supporterFanaticism: number;
  interceptions?: number;
  clearances?: number;
  shotsBlocked?: number;
  sweeperRushes?: number;
}

export type MatchEditorialPattern =
  | 'WASTED_DOMINANCE'
  | 'GOALKEEPER_HEROICS'
  | 'LATE_DRAMA'
  | 'PHILOSOPHY_CLASH'
  | 'BRUISING_DERBY'
  | 'BALANCED_AFFAIR';

export interface DynamicPostMatchEditorial {
  pattern: MatchEditorialPattern;
  opening: string;
  turningPoint: string;
  closing: string;
  fullText: string;
}

export interface LiveCommentaryEntry {
  id?: string;
  minute: number;
  stoppageExtraMinute?: number;
  displayMinuteLabel?: string;
  periodLabel:
    | 'BABAK PERTAMA'
    | 'TURUN MINUM'
    | 'BABAK KEDUA'
    | 'MASA INJURY TIME';
  eventType:
    | 'KICKOFF'
    | 'GOAL'
    | 'BIG_CHANCE_MISSED'
    | 'WOODWORK'
    | 'GREAT_SAVE'
    | 'HARD_TACKLE'
    | 'INJURY'
    | 'CARD'
    | 'SUBSTITUTION'
    | 'HALFTIME'
    | 'FULLTIME'
    | 'BLUNDER'
    | 'INTERCEPT'
    | 'CLEARANCE'
    | 'SHOT_BLOCKED'
    | 'GK_SWEEPER_RUSH'
    | 'PITCH_BRAWL'
    | 'TACTICAL_NOTE'
    | 'TACTICAL_SHIFT'
    | 'ATMOSPHERE';
  badge: string;
  headline: string;
  commentary: string;
  runningHomeGoals: number;
  runningAwayGoals: number;
  isHighlight: boolean;
  teamSide?: 'HOME' | 'AWAY' | 'NEUTRAL';
  newFormation?: FormationId;
  newPhilosophy?: PlayingPhilosophyId;
  voiceCueEn?: string;
  voiceEmotion?: CommentaryVoiceEmotion;
  expressiveCommentaryEn?: string;
  consequenceNote?: string;
  commentaryTemplateId?: string;
  commentaryIntensity?: CommentaryIntensity;
  momentumDelta?: number;
  liveMomentumSnapshot?: {
    userMomentum: number;
    stadiumEnergy: number;
    opponentComposure: number;
  };
  forceImmediateSub?: boolean;
  isVarEvent?: boolean;
  isSaotOffside?: boolean;
  isCoolingBreak?: boolean;
  isAddedTimeChance?: boolean;
  animationCue?: MatchAnimationCue;
}

export type MatchMotionPattern =
  | 'DRIBBLE_SOLO_RUN'
  | 'WING_CROSS_HEADER'
  | 'THROUGH_BALL_1V1'
  | 'LONG_SHOT_THUNDERBOLT'
  | 'TIKI_TAKA_ONE_TWO'
  | 'COUNTER_SPRINT'
  | 'SET_PIECE_AERIAL'
  | 'GK_PARRY_DIVE'
  | 'SLIDE_TACKLE_FOUL'
  | 'SUB_WALK_OFF_ON'
  | 'TACTICAL_REORG'
  | 'MIDFIELD_BUILDUP';

export type PitchAttackZone =
  | 'LEFT_FLANK'
  | 'CENTER_BOX'
  | 'RIGHT_FLANK'
  | 'EDGE_OF_BOX'
  | 'MIDFIELD_CIRCLE';

export interface MatchAnimationCue {
  pattern: MatchMotionPattern;
  actorPlayerId?: string;
  actorPlayerName?: string;
  actorPosition?: string;
  partnerPlayerId?: string;
  partnerPlayerName?: string;
  partnerPosition?: string;
  goalkeeperId?: string;
  goalkeeperName?: string;
  zone: PitchAttackZone;
  isLoftedBall?: boolean;
}

export type FormationId =
  | '4-3-3-attack'
  | '4-3-3-holding'
  | '4-3-3'
  | '4-2-3-1'
  | '4-4-2-flat'
  | '4-4-2'
  | '4-4-2-diamond'
  | '3-5-2'
  | '3-4-3'
  | '3-4-2-1'
  | '3-4-1-2'
  | '5-3-2'
  | '5-4-1'
  | '4-1-4-1'
  | '4-3-2-1'
  | '4-2-2-2'
  | '4-5-1'
  | string;

export type PlayingPhilosophyId =
  | 'Gegenpressing'
  | 'Tiki-Taka'
  | 'Counter-Attack'
  | 'Wing Play'
  | 'Park the Bus'
  | 'Total Football'
  | 'Direct Long Ball'
  | 'Catenaccio'
  | 'Overload Midfield'
  | 'High Line & Offside Trap'
  | string;

export interface MatchTimelineEvent {
  minute: number;
  type:
    | 'GOAL'
    | 'BIG_CHANCE_SAVED'
    | 'BIG_CHANCE_MISSED'
    | 'WOODWORK'
    | 'YELLOW_CARD'
    | 'RED_CARD'
    | 'SUBSTITUTION'
    | 'INJURY'
    | 'TACTICAL_SHIFT';
  teamId?: string;
  side?: 'HOME' | 'AWAY' | 'NEUTRAL';
  playerId?: string;
  playerName?: string;
  detailBadge?: string;
  headline?: string;
  narrative?: string;
  newFormation?: FormationId;
  newPhilosophy?: PlayingPhilosophyId;
  executionMultiplier?: number;
  voiceCueEn?: string;
  voiceEmotion?: CommentaryVoiceEmotion;
  animationCue?: MatchAnimationCue;
}

export interface IntervalSimulationTrace {
  interval: '1-45' | '46-70' | '71-90+';
  homeActiveFormation: FormationId;
  awayActiveFormation: FormationId;
  homeActivePhilosophy: PlayingPhilosophyId;
  awayActivePhilosophy: PlayingPhilosophyId;
  homeGoals: number;
  awayGoals: number;
  homeEffectiveStrength: number;
  awayEffectiveStrength: number;
  events: MatchTimelineEvent[];
}

export interface RichActorRef {
  id?: string;
  name: string;
  primaryPos?: PositionCode;
  secondaryPos?: PositionCode | null;
  baseOvr?: number;
  age?: number;
  heading?: number;
  vision?: number;
  pace?: number;
  finishing?: number;
}

function deriveRichPlayerAttr(
  actor: RichActorRef | undefined,
  stat: 'heading' | 'vision' | 'pace' | 'finishing'
): number {
  if (!actor) return 68;
  const explicit = actor[stat];
  if (typeof explicit === 'number') return explicit;
  const ovr = actor.baseOvr ?? 72;
  const pos = actor.primaryPos ?? 'CM';
  const age = actor.age ?? 25;
  switch (stat) {
    case 'heading':
      if (pos === 'ST' || pos === 'CB') return ovr + 6;
      if (pos === 'CF') return ovr + 3;
      return ovr - 4;
    case 'vision':
      if (pos === 'CAM' || pos === 'CM') return ovr + 7;
      if (pos === 'CDM' || pos === 'LW' || pos === 'RW') return ovr + 3;
      return ovr - 5;
    case 'pace': {
      const ageMod = age <= 24 ? 5 : age >= 31 ? -6 : 1;
      if (pos === 'LW' || pos === 'RW' || pos === 'LB' || pos === 'RB') {
        return ovr + 7 + ageMod;
      }
      if (pos === 'ST' || pos === 'CF') return ovr + 4 + ageMod;
      return ovr - 3 + ageMod;
    }
    case 'finishing':
      if (pos === 'ST' || pos === 'CF') return ovr + 7;
      if (pos === 'LW' || pos === 'RW' || pos === 'CAM') return ovr + 2;
      return ovr - 7;
  }
}

function isWideOrFullbackRole(actor?: RichActorRef): boolean {
  if (!actor) return false;
  const check = (p?: PositionCode | null) =>
    p === 'LW' || p === 'RW' || p === 'LB' || p === 'RB';
  return check(actor.primaryPos) || check(actor.secondaryPos);
}

export function selectActorByRole<
  T extends {
    player: { id: string; primaryPos?: PositionCode };
    assignedPos?: PositionCode;
  },
>(
  activeXI: T[],
  allowedRoles: PositionCode[],
  excludeId?: string
): T | undefined {
  const pool = excludeId
    ? activeXI.filter((s) => s.player.id !== excludeId)
    : activeXI;
  if (pool.length === 0) return undefined;
  const matching = pool.filter((s) => {
    const pos = s.assignedPos ?? s.player.primaryPos;
    return pos ? allowedRoles.includes(pos) : false;
  });
  if (matching.length > 0) {
    return matching[Math.floor(Math.random() * matching.length)];
  }
  const nonGk = pool.filter((s) => (s.assignedPos ?? s.player.primaryPos) !== 'GK');
  if (nonGk.length > 0) {
    return nonGk[Math.floor(Math.random() * nonGk.length)];
  }
  return pool[Math.floor(Math.random() * pool.length)];
}

export function buildRichGoalAndActionCommentary(params: {
  kind:
    | 'GOAL_OPEN_PLAY'
    | 'GOAL_SET_PIECE'
    | 'BIG_CHANCE_SAVED'
    | 'YELLOW_CARD'
    | 'RED_CARD'
    | 'TACTICAL_SUB'
    | 'INJURY_SUB'
    | 'TACTICAL_SHIFT'
    | 'FLOW';
  scorer?: RichActorRef;
  assister?: RichActorRef;
  shooter?: RichActorRef;
  opponentGk?: RichActorRef;
  offender?: RichActorRef;
  victim?: RichActorRef;
  inPlayer?: RichActorRef;
  outPlayer?: RichActorRef;
  philosophy?: string;
  goalType?: GoalEvent['goalType'];
  activeTeamPlayers?: RichActorRef[];
  rng?: () => number;
}): {
  animationCue: MatchAnimationCue;
  commentaryText?: string;
} {
  const rng = params.rng ?? Math.random;
  const philLower = (params.philosophy ?? '').toLowerCase();
  const formatWithPos = (actor: RichActorRef): string => {
    const posLabel = actor.primaryPos ? getIndonesianPositionLabel(actor.primaryPos) : '';
    return posLabel ? `${actor.name} (${posLabel})` : actor.name;
  };

  if (params.kind === 'GOAL_SET_PIECE') {
    const scorer = params.scorer ?? { name: 'Penyerang' };
    const assister = params.assister;
    const animationCue: MatchAnimationCue = {
      pattern: 'SET_PIECE_AERIAL',
      actorPlayerId: scorer.id,
      actorPlayerName: scorer.name,
      ...(scorer.primaryPos ? { actorPosition: scorer.primaryPos } : {}),
      ...(assister?.id ? { partnerPlayerId: assister.id } : {}),
      ...(assister?.name ? { partnerPlayerName: assister.name } : {}),
      ...(assister?.primaryPos ? { partnerPosition: assister.primaryPos } : {}),
      zone: 'LEFT_FLANK',
      isLoftedBall: true,
    };
    const commentaryText = assister
      ? `Skema bola mati dieksekusi melengkung oleh ${formatWithPos(assister)} ke jantung kotak penalti, disambut tandukan keras ${formatWithPos(scorer)} yang merobek jala gawang!`
      : `Dari situasi bola mati, ${formatWithPos(scorer)} melompat paling tinggi di kotak penalti dan menghunjamkan bola ke dalam gawang!`;
    return { animationCue, commentaryText };
  }

  if (params.kind === 'GOAL_OPEN_PLAY') {
    const scorer = params.scorer ?? { name: 'Penyerang' };
    const assister = params.assister;
    const scorerPos = scorer.primaryPos;
    const scorerIsHeaderRole =
      !scorerPos || scorerPos === 'ST' || scorerPos === 'CF' || scorerPos === 'CB';
    const scorerHeading = deriveRichPlayerAttr(scorer, 'heading');
    const scorerPace = deriveRichPlayerAttr(scorer, 'pace');
    const scorerFinishing = deriveRichPlayerAttr(scorer, 'finishing');
    const assisterVision = deriveRichPlayerAttr(assister, 'vision');
    const isTikiTakaPhil =
      philLower.includes('tiki') ||
      philLower.includes('total') ||
      philLower.includes('possession');
    const canWingCrossHeader = Boolean(
      assister && isWideOrFullbackRole(assister) && scorerIsHeaderRole
    );

    let pattern: MatchMotionPattern = 'MIDFIELD_BUILDUP';
    if (
      params.goalType === 'LONG_RANGE_SCREAMER' ||
      (!params.goalType && scorerFinishing >= 80 && rng() < 0.24)
    ) {
      pattern = 'LONG_SHOT_THUNDERBOLT';
    } else if (
      canWingCrossHeader &&
      (params.goalType === 'HEADER' ||
        ((scorerHeading >= 76 || isWideOrFullbackRole(assister)) && rng() < 0.65))
    ) {
      pattern = 'WING_CROSS_HEADER';
    } else if (assister && isTikiTakaPhil && rng() < 0.7) {
      pattern = 'TIKI_TAKA_ONE_TWO';
    } else if (
      assister &&
      (assisterVision >= 78 || scorerPace >= 80 || params.goalType === 'COUNTER_ATTACK')
    ) {
      pattern = 'THROUGH_BALL_1V1';
    } else if (!assister || scorerPace >= 82) {
      pattern = 'DRIBBLE_SOLO_RUN';
    } else {
      const pool: MatchMotionPattern[] = canWingCrossHeader
        ? [
            'WING_CROSS_HEADER',
            'THROUGH_BALL_1V1',
            'DRIBBLE_SOLO_RUN',
            'LONG_SHOT_THUNDERBOLT',
            'TIKI_TAKA_ONE_TWO',
          ]
        : [
            'THROUGH_BALL_1V1',
            'DRIBBLE_SOLO_RUN',
            'LONG_SHOT_THUNDERBOLT',
            'TIKI_TAKA_ONE_TWO',
          ];
      pattern = pool[Math.floor(rng() * pool.length)];
    }

    switch (pattern) {
      case 'WING_CROSS_HEADER': {
        const flank: PitchAttackZone = rng() > 0.5 ? 'LEFT_FLANK' : 'RIGHT_FLANK';
        const flankLabel = flank === 'LEFT_FLANK' ? 'kiri' : 'kanan';
        const creatorLabel = assister ? formatWithPos(assister) : 'rekan setimnya';
        return {
          animationCue: {
            pattern: 'WING_CROSS_HEADER',
            actorPlayerId: scorer.id,
            actorPlayerName: scorer.name,
            ...(scorer.primaryPos ? { actorPosition: scorer.primaryPos } : {}),
            ...(assister?.id ? { partnerPlayerId: assister.id } : {}),
            ...(assister?.name ? { partnerPlayerName: assister.name } : {}),
            ...(assister?.primaryPos ? { partnerPosition: assister.primaryPos } : {}),
            zone: flank,
            isLoftedBall: true,
          },
          commentaryText: `${creatorLabel} menyisir sisi sayap ${flankLabel} dengan cepat lalu melepas umpan silang melengkung yang disundul masuk dengan sempurna oleh ${formatWithPos(scorer)}!`,
        };
      }
      case 'THROUGH_BALL_1V1': {
        const creatorLabel = assister ? formatWithPos(assister) : 'lini tengah';
        return {
          animationCue: {
            pattern: 'THROUGH_BALL_1V1',
            actorPlayerId: scorer.id,
            actorPlayerName: scorer.name,
            ...(scorer.primaryPos ? { actorPosition: scorer.primaryPos } : {}),
            ...(assister?.id ? { partnerPlayerId: assister.id } : {}),
            ...(assister?.name ? { partnerPlayerName: assister.name } : {}),
            ...(assister?.primaryPos ? { partnerPosition: assister.primaryPos } : {}),
            zone: 'CENTER_BOX',
            isLoftedBall: false,
          },
          commentaryText: `${creatorLabel} mengirim umpan terobosan membelah dua bek tengah yang diselesaikan dingin oleh ${formatWithPos(scorer)} dalam duel satu lawan satu!`,
        };
      }
      case 'DRIBBLE_SOLO_RUN':
        return {
          animationCue: {
            pattern: 'DRIBBLE_SOLO_RUN',
            actorPlayerId: scorer.id,
            actorPlayerName: scorer.name,
            ...(scorer.primaryPos ? { actorPosition: scorer.primaryPos } : {}),
            zone: 'CENTER_BOX',
            isLoftedBall: false,
          },
          commentaryText: `Aksi individu memukau! ${formatWithPos(scorer)} meliuk-liuk melewati kawalan bek lawan sebelum menaklukkan kiper dengan tembakan terukur!`,
        };
      case 'LONG_SHOT_THUNDERBOLT':
        return {
          animationCue: {
            pattern: 'LONG_SHOT_THUNDERBOLT',
            actorPlayerId: scorer.id,
            actorPlayerName: scorer.name,
            ...(scorer.primaryPos ? { actorPosition: scorer.primaryPos } : {}),
            ...(assister?.id ? { partnerPlayerId: assister.id } : {}),
            ...(assister?.name ? { partnerPlayerName: assister.name } : {}),
            ...(assister?.primaryPos ? { partnerPosition: assister.primaryPos } : {}),
            zone: 'EDGE_OF_BOX',
            isLoftedBall: false,
          },
          commentaryText: `${formatWithPos(scorer)} melepas tembakan keras jarak jauh dari depan kotak penalti yang meluncur deras menghujam pojok gawang!`,
        };
      case 'TIKI_TAKA_ONE_TWO': {
        const creatorLabel = assister ? formatWithPos(assister) : 'rekan setimnya';
        return {
          animationCue: {
            pattern: 'TIKI_TAKA_ONE_TWO',
            actorPlayerId: scorer.id,
            actorPlayerName: scorer.name,
            ...(scorer.primaryPos ? { actorPosition: scorer.primaryPos } : {}),
            ...(assister?.id ? { partnerPlayerId: assister.id } : {}),
            ...(assister?.name ? { partnerPlayerName: assister.name } : {}),
            ...(assister?.primaryPos ? { partnerPosition: assister.primaryPos } : {}),
            zone: 'CENTER_BOX',
            isLoftedBall: false,
          },
          commentaryText: `Kombinasi umpan satu-dua cepat antara ${creatorLabel} dan ${formatWithPos(scorer)} di kotak penalti membongkar pertahanan lawan sebelum bola bersarang di gawang!`,
        };
      }
      default:
        return {
          animationCue: {
            pattern: 'MIDFIELD_BUILDUP',
            actorPlayerId: scorer.id,
            actorPlayerName: scorer.name,
            ...(scorer.primaryPos ? { actorPosition: scorer.primaryPos } : {}),
            zone: 'CENTER_BOX',
            isLoftedBall: false,
          },
        };
    }
  }

  if (params.kind === 'BIG_CHANCE_SAVED') {
    const shooter = params.shooter ?? { name: 'penyerang' };
    const gk = params.opponentGk ?? { name: 'kiper' };
    return {
      animationCue: {
        pattern: 'GK_PARRY_DIVE',
        actorPlayerId: shooter.id,
        actorPlayerName: shooter.name,
        ...(shooter.primaryPos ? { actorPosition: shooter.primaryPos } : {}),
        goalkeeperId: gk.id,
        goalkeeperName: gk.name,
        zone: 'CENTER_BOX',
        isLoftedBall: false,
      },
    };
  }

  if (params.kind === 'YELLOW_CARD' || params.kind === 'RED_CARD') {
    const offender = params.offender ?? { name: 'pemain' };
    const victim = params.victim;
    return {
      animationCue: {
        pattern: 'SLIDE_TACKLE_FOUL',
        actorPlayerId: offender.id,
        actorPlayerName: offender.name,
        ...(offender.primaryPos ? { actorPosition: offender.primaryPos } : {}),
        ...(victim?.id ? { partnerPlayerId: victim.id } : {}),
        ...(victim?.name ? { partnerPlayerName: victim.name } : {}),
        ...(victim?.primaryPos ? { partnerPosition: victim.primaryPos } : {}),
        zone: 'MIDFIELD_CIRCLE',
        isLoftedBall: false,
      },
    };
  }

  if (params.kind === 'TACTICAL_SUB' || params.kind === 'INJURY_SUB') {
    const outP = params.outPlayer ?? { name: 'pemain keluar' };
    const inP = params.inPlayer ?? { name: 'pemain pengganti' };
    return {
      animationCue: {
        pattern: 'SUB_WALK_OFF_ON',
        actorPlayerId: outP.id,
        actorPlayerName: outP.name,
        ...(outP.primaryPos ? { actorPosition: outP.primaryPos } : {}),
        partnerPlayerId: inP.id,
        partnerPlayerName: inP.name,
        ...(inP.primaryPos ? { partnerPosition: inP.primaryPos } : {}),
        zone: 'MIDFIELD_CIRCLE',
        isLoftedBall: false,
      },
    };
  }

  if (params.kind === 'TACTICAL_SHIFT') {
    return {
      animationCue: {
        pattern: 'TACTICAL_REORG',
        zone: 'MIDFIELD_CIRCLE',
        isLoftedBall: false,
      },
    };
  }

  // FLOW / normal buildup: pick active outfield players on the ball & match team philosophy
  const activePool = (params.activeTeamPlayers ?? []).filter(
    (p) => p.primaryPos !== 'GK'
  );
  const firstIdx =
    activePool.length > 0 ? Math.floor(rng() * activePool.length) : -1;
  const secondIdx =
    activePool.length > 1
      ? (firstIdx + 1 + Math.floor(rng() * (activePool.length - 1))) %
        activePool.length
      : -1;
  const actor = firstIdx >= 0 ? activePool[firstIdx] : undefined;
  const partner = secondIdx >= 0 ? activePool[secondIdx] : undefined;

  let flowPattern: MatchMotionPattern = 'MIDFIELD_BUILDUP';
  let flowZone: PitchAttackZone = 'MIDFIELD_CIRCLE';
  if (
    philLower.includes('counter') ||
    philLower.includes('direct') ||
    philLower.includes('long ball') ||
    philLower.includes('gegenpress')
  ) {
    flowPattern = 'COUNTER_SPRINT';
    flowZone = rng() > 0.5 ? 'RIGHT_FLANK' : 'LEFT_FLANK';
  } else if (
    philLower.includes('tiki') ||
    philLower.includes('total') ||
    philLower.includes('overload')
  ) {
    flowPattern = 'TIKI_TAKA_ONE_TWO';
    flowZone = 'EDGE_OF_BOX';
  } else if (philLower.includes('wing')) {
    flowPattern = 'COUNTER_SPRINT';
    flowZone = rng() > 0.5 ? 'LEFT_FLANK' : 'RIGHT_FLANK';
  }

  return {
    animationCue: {
      pattern: flowPattern,
      ...(actor?.id ? { actorPlayerId: actor.id } : {}),
      ...(actor?.name ? { actorPlayerName: actor.name } : {}),
      ...(actor?.primaryPos ? { actorPosition: actor.primaryPos } : {}),
      ...(partner?.id ? { partnerPlayerId: partner.id } : {}),
      ...(partner?.name ? { partnerPlayerName: partner.name } : {}),
      ...(partner?.primaryPos ? { partnerPosition: partner.primaryPos } : {}),
      zone: flowZone,
      isLoftedBall: false,
    },
  };
}

export interface ThreePhaseMatchBroadcast {
  phase1PreMatch: {
    kicker: string;
    headline: string;
    stadiumAtmosphere: string;
    rivalryStory: string;
    headToHeadBadge: string;
    headToHeadStory: string;
    tacticalAndPhilosophyPreview: string;
    keyPlayersSpotlight: string;
  };
  phase2LiveMatch: {
    broadcastTitle: string;
    entries: LiveCommentaryEntry[];
    initialMomentumState?: LiveMatchMomentumState;
    finalMomentumState?: LiveMatchMomentumState;
    matchDisciplineState?: InMatchDisciplineAndMedicalState;
    forceInjurySubMinutes?: number[];
    hadVarControversyInMatch?: boolean;
    stoppageTimeFirstHalf?: number;
    stoppageTimeSecondHalf?: number;
    stoppageTimeBreakdown?: StoppageTimeBreakdown;
    coolingBreaks?: CoolingBreakRecord[];
    walkoverResult?: WalkoverForfeitResult | null;
  };
  phase3PostMatch: {
    newspaperKicker: string;
    newspaperHeadline: string;
    subHeadline: string;
    uniqueAngleBadge: string;
    mediaHeadlines: string[];
    leadParagraph: string;
    bodyParagraphs: string[];
    supporterReaction: string;
    tacticalVerdict: string;
    motmSummary: string;
  };
}

export interface MatchNarrative {
  headline: string;
  summary: string;
  tacticalNote: string;
  highlights: string[];
  chronologicalHighlights: ChronologicalHighlightEvent[];
  editorial?: DynamicPostMatchEditorial;
}

export interface MatchSimulationResult {
  homeClubId: string;
  awayClubId: string;
  homeGoals: number;
  awayGoals: number;
  outcome: 'HOME_WIN' | 'DRAW' | 'AWAY_WIN';
  bornProbabilities: {
    pHome: number;
    pDraw: number;
    pAway: number;
  };
  interferenceCosine: number;
  effectivePhaseRad: number;
  decoherenceFactor: number;
  supporterImpact: MatchSupporterImpact;
  supporterAtmosphere: SupporterAtmosphereNarrative;
  rivalry: ClubRivalryInfo;
  headToHead: SeasonHeadToHeadEvaluation;
  homePhilosophy: ClubPhilosophyEvaluation;
  awayPhilosophy: ClubPhilosophyEvaluation;
  zoneDuels: ZoneDuelSummary[];
  goals: GoalEvent[];
  events: DisciplineInjuryEvent[];
  matchEvents: MatchEvent[];
  substitutions: MatchSubstitutionEvent[];
  homeEvaluatedXI: EvaluatedPlayerSlot[];
  awayEvaluatedXI: EvaluatedPlayerSlot[];
  homePlayerStats: PlayerMatchStatLine[];
  awayPlayerStats: PlayerMatchStatLine[];
  homeLeadership: LeadershipImpactSummary;
  awayLeadership: LeadershipImpactSummary;
  playerStaminaLoss: Record<string, number>;
  playerStaminaRecovery: Record<string, number>;
  playerNextForm: Record<string, number>;
  playerNextMorale: Record<string, number>;
  playerOvrDelta: Record<string, number>;
  playerMinutesPlayed: Record<string, number>;
  homeGkSaves: number;
  awayGkSaves: number;
  homeFouls: number;
  awayFouls: number;
  homeYellowCards: number;
  awayYellowCards: number;
  homeRedCards: number;
  awayRedCards: number;
  rivalryDynamicTag: RivalryDynamicTag;
  blunder?: BlunderEvent | null;
  pitchBrawl?: PitchBrawlEvent | null;
  matchStats: {
    home: TeamMatchStatistics;
    away: TeamMatchStatistics;
  };
  motmPlayerId: string;
  motmPlayerName: string;
  motmRating: number;
  narrative: MatchNarrative;
  editorial: DynamicPostMatchEditorial;
  threePhaseBroadcast: ThreePhaseMatchBroadcast;
  matchLedger?: UnifiedMatchLedgerEntry[];
  playerPerformanceStats?: Record<string, PlayerMatchPerformanceStats>;
  postMatchConsequences?: Record<string, PostMatchPlayerConsequence>;
  pitchAndWeather?: MatchPitchAndWeather;
  quantumPrinciplesSummary?: {
    entangledPairCount: number;
    observerPressureActive: boolean;
    homeTunnelBreakthrough: boolean;
    awayTunnelBreakthrough: boolean;
    homeSuperpositionActive: boolean;
    awaySuperpositionActive: boolean;
    homeZenoOverTinker: boolean;
    awayZenoOverTinker: boolean;
  };
  tacticalShifts?: MatchTimelineEvent[];
  intervalTraces?: IntervalSimulationTrace[];
  staminaDrainApplied: {
    home: number;
    away: number;
  };
  liveMomentumState?: LiveMatchMomentumState;
  matchDisciplineState?: InMatchDisciplineAndMedicalState;
  forceInjurySubMinutes?: number[];
  hadVarControversyInMatch?: boolean;
  stoppageTimeFirstHalf?: number;
  stoppageTimeSecondHalf?: number;
  stoppageTimeBreakdown?: StoppageTimeBreakdown;
  coolingBreaks?: CoolingBreakRecord[];
  walkoverResult?: WalkoverForfeitResult | null;
  coachDirectives?: CoachDirectivesMatchSummary;
  refereeScrutiny?: MatchRefereeScrutinyReport;
  coachRotationSummary?: CoachRotationMatchReport | null;
  isFriendlyMatch?: boolean;
}

export interface PostMatchPlayerConsequence {
  playerId: string;
  playerName: string;
  minutesPlayed: number;
  finalRating: number;
  staminaDelta: number; // negatif = kelelahan bersih setelah laga
  moraleDelta: number;
  ovrDelta: number;
  yellowCardsEarned: number;
  redCardEarned: boolean;
  suspendedMatchesAdded: number; // 1 (kuning kedua/DOGSO), 2 (pelanggaran brutal), 3-4 (keributan)
  injuredMatchesAdded: number; // 1 (minor), 2-4 (moderate), 5-10 (severe)
  injuryReason?: string;
  injuryReport?: DetailedInjuryReport;
  cardIncident?: DetailedCardIncident;
}

export interface PlayerMatchRatingV3 {
  playerId: string;
  playerName: string;
  clubId: string;
  position: string;
  minutesPlayed: number;
  rating: number;
  goals: number;
  assists: number;
  tackles: number;
  saves: number;
  yellowCards: number;
  redCards: number;
  isManOfTheMatch: boolean;
}

export interface MatchSimulationResultV3 {
  matchweek: number;
  homeClubId: string;
  awayClubId: string;
  homeClubName: string;
  awayClubName: string;
  homeGoals: number;
  awayGoals: number;
  homeFanaticismDelta: number;
  awayFanaticismDelta: number;
  playerRatings: PlayerMatchRatingV3[];
}

export function toMatchSimulationResultV3(
  result: MatchSimulationResult,
  meta: {
    matchweek: number;
    homeClubName: string;
    awayClubName: string;
  }
): MatchSimulationResultV3 {
  const goalDiff = result.homeGoals - result.awayGoals;
  const isDerby = Boolean(result.rivalry?.isRivalry);
  const derbyMult = isDerby ? 1 : 0;

  let homeFanaticismDelta = 0;
  let awayFanaticismDelta = 0;
  if (goalDiff > 0) {
    homeFanaticismDelta = (goalDiff >= 3 ? 3 : 1) + derbyMult;
    awayFanaticismDelta = (goalDiff >= 3 ? -2 : -1) - derbyMult;
  } else if (goalDiff < 0) {
    awayFanaticismDelta = (Math.abs(goalDiff) >= 3 ? 3 : 1) + derbyMult;
    homeFanaticismDelta = (Math.abs(goalDiff) >= 3 ? -2 : -1) - derbyMult;
  } else if (result.homeGoals + result.awayGoals >= 4) {
    homeFanaticismDelta = 1;
    awayFanaticismDelta = 1;
  }

  const playerRatings: PlayerMatchRatingV3[] = [
    ...result.homePlayerStats,
    ...result.awayPlayerStats,
  ]
    .filter((line) => line.minutesPlayed > 0)
    .map((line) => {
      const perf = result.playerPerformanceStats?.[line.playerId];
      const tackles =
        (perf?.interceptions ?? 0) +
        (perf?.clearances ?? 0) +
        (perf?.shotsBlocked ?? 0) +
        line.keyDuelsWon;
      return {
        playerId: line.playerId,
        playerName: line.playerName,
        clubId: line.teamId,
        position: line.assignedPos,
        minutesPlayed: line.minutesPlayed,
        rating: Number(
          (perf?.finalRating ?? line.matchRating).toFixed(2)
        ),
        goals: line.goals,
        assists: line.assists,
        tackles,
        saves: perf?.saves ?? line.saves,
        yellowCards: line.yellowCard ? 1 : 0,
        redCards: line.redCard ? 1 : 0,
        isManOfTheMatch: line.playerId === result.motmPlayerId,
      };
    });

  return {
    matchweek: meta.matchweek,
    homeClubId: result.homeClubId,
    awayClubId: result.awayClubId,
    homeClubName: meta.homeClubName,
    awayClubName: meta.awayClubName,
    homeGoals: result.homeGoals,
    awayGoals: result.awayGoals,
    homeFanaticismDelta,
    awayFanaticismDelta,
    playerRatings,
  };
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function safeExp(exponent: number): number {
  return Math.exp(clamp(exponent, -50, 50));
}

function average(nums: number[]): number {
  if (nums.length === 0) return 60;
  return nums.reduce((acc, v) => acc + v, 0) / nums.length;
}

function pickRandom<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

function sampleGaussian(stdDev = 1): number {
  const u1 = Math.max(1e-6, Math.random());
  const u2 = Math.random();
  const z0 = Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
  return z0 * stdDev;
}

function samplePoissonOrganic(mean: number, minVal = 0, maxVal = 28): number {
  const safeLambda = clamp(mean, 0.05, maxVal);
  const L = Math.exp(-safeLambda);
  let k = 0;
  let p = 1.0;
  do {
    k++;
    p *= Math.random();
  } while (p > L && k <= maxVal + 1);
  return clamp(k - 1, minVal, maxVal);
}

const POSITION_DISPLAY_ORDER: PositionCode[] = [
  'GK',
  'CB',
  'LB',
  'RB',
  'CDM',
  'CM',
  'CAM',
  'LW',
  'RW',
  'CF',
  'ST',
];

const POSITION_COMPATIBILITY: Record<string, PositionCode[]> = {
  GK: ['GK'],
  CB: ['CB', 'CDM', 'LB', 'RB'],
  LB: ['LB', 'CB', 'CDM'],
  RB: ['RB', 'CB', 'CDM'],
  LWB: ['LB', 'CDM', 'LW'],
  RWB: ['RB', 'CDM', 'RW'],
  CDM: ['CDM', 'CM', 'CB'],
  CM: ['CM', 'CDM', 'CAM'],
  CAM: ['CAM', 'CM', 'CF', 'LW', 'RW'],
  LM: ['LW', 'CM', 'LB', 'CAM'],
  RM: ['RW', 'CM', 'RB', 'CAM'],
  LW: ['LW', 'RW', 'CAM', 'CF', 'ST'],
  RW: ['RW', 'LW', 'CAM', 'CF', 'ST'],
  CF: ['CF', 'ST', 'CAM', 'LW', 'RW'],
  ST: ['ST', 'CF', 'LW', 'RW'],
};

export type StrictPositionFitTier = 'NATURAL' | 'SECONDARY' | 'OUT_OF_POSITION';

export interface StrictPositionFitResult {
  fitMultiplier: number;
  tier: StrictPositionFitTier;
  color: 'GREEN' | 'YELLOW' | 'RED';
  label: string;
  isForbiddenCrossLine: boolean;
}

export function getTacticalLineBucket(pos: string): 'GK' | 'DEF' | 'MID' | 'FWD' {
  const code = String(pos || 'CM').toUpperCase();
  if (code === 'GK') return 'GK';
  if (['CB', 'LB', 'RB', 'LWB', 'RWB'].includes(code)) return 'DEF';
  if (['LW', 'RW', 'CF', 'ST'].includes(code)) return 'FWD';
  return 'MID';
}

/**
 * Memastikan pemain berstatus Tim Utama ('MAIN') dan bebas cedera/skorsing untuk Susunan Kilat & Matchday 18.
 */
export function isMainSquadTierPlayer(player: Player | undefined | null): player is Player {
  if (!player) return false;
  if (player.originClubId === 'academy' || player.currentClubId === 'free_agent') {
    return false;
  }
  const explicitTier = player.squadTier;
  if (explicitTier && explicitTier !== 'MAIN') {
    return false;
  }
  const contractTier = (player.contract as { tier?: string; isTwoWay?: boolean } | undefined)?.tier;
  if (contractTier && contractTier !== 'MAIN') {
    return false;
  }
  if (!explicitTier && player.contract?.isTwoWay) {
    return false;
  }
  return true;
}

/**
 * Matriks Kecocokan Posisi Presisi (Strict Positional Compatibility Matrix):
 * - Hijau (NATURAL, 100% / 1.00): posisi utama pemain sama persis dengan slot formasi.
 * - Kuning (SECONDARY, 85% / 0.85): posisi sekunder terdaftar atau posisi berdekatan dalam koridor lini yang sah.
 * - Merah (OUT_OF_POSITION, 0.55): penempatan lintas lini terlarang (GK <-> Outfield, DEF <-> FWD) yang hanya dipakai pada darurat ekstrem.
 */
export function evaluateStrictPositionFit(
  player: Pick<Player, 'primaryPos' | 'primaryPosition' | 'secondaryPos' | 'secondaryPositions'>,
  targetSlot: string
): StrictPositionFitResult {
  const primary = String(player.primaryPosition ?? player.primaryPos ?? 'CM').toUpperCase();
  const slot = String(targetSlot || 'CM').toUpperCase();

  if (primary === slot) {
    return {
      fitMultiplier: 1.0,
      tier: 'NATURAL',
      color: 'GREEN',
      label: 'Natural',
      isForbiddenCrossLine: false,
    };
  }

  // Slot GK wajib diisi GK; kiper tidak boleh dimainkan di slot outfield kecuali darurat ekstrem
  if (slot === 'GK' || primary === 'GK') {
    return {
      fitMultiplier: 0.35,
      tier: 'OUT_OF_POSITION',
      color: 'RED',
      label: slot === 'GK' ? 'Darurat GK' : 'Kiper Outfield',
      isForbiddenCrossLine: true,
    };
  }

  const secondarySet = new Set<string>(
    (player.secondaryPositions ?? []).map((s) => String(s).toUpperCase())
  );
  if (player.secondaryPos) {
    secondarySet.add(String(player.secondaryPos).toUpperCase());
  }

  const playerLine = getTacticalLineBucket(primary);
  const slotLine = getTacticalLineBucket(slot);
  const adjacentPool = POSITION_COMPATIBILITY[slot] ?? [];

  // Larangan lintas lini ekstrem: DEF <-> FWD tidak boleh kecuali darurat (walaupun tercantum)
  const isStrictCrossLineDefFwd =
    (playerLine === 'DEF' && slotLine === 'FWD') ||
    (playerLine === 'FWD' && slotLine === 'DEF');

  if (secondarySet.has(slot) && !isStrictCrossLineDefFwd) {
    return {
      fitMultiplier: 0.85,
      tier: 'SECONDARY',
      color: 'YELLOW',
      label: 'Sekunder',
      isForbiddenCrossLine: false,
    };
  }

  if (
    !isStrictCrossLineDefFwd &&
    (adjacentPool.includes(primary as PositionCode) ||
      Array.from(secondarySet).some((sec) => adjacentPool.includes(sec as PositionCode)))
  ) {
    return {
      fitMultiplier: 0.85,
      tier: 'SECONDARY',
      color: 'YELLOW',
      label: 'Sekunder',
      isForbiddenCrossLine: false,
    };
  }

  return {
    fitMultiplier: isStrictCrossLineDefFwd ? 0.55 : 0.65,
    tier: 'OUT_OF_POSITION',
    color: 'RED',
    label: 'Luar Posisi',
    isForbiddenCrossLine: isStrictCrossLineDefFwd || playerLine !== slotLine,
  };
}

/**
 * Menyusun tepat maksimal 7 pemain Bangku Cadangan Matchday dengan komposisi seimbang:
 * 1 GK + 2 DEF + 2 MID + 2 FWD terbaik tersisa (dengan backfill otomatis jika sektor kurang).
 */
export function buildBalancedMatchdayBench7(
  candidates: Player[],
  maxBench = 7
): Player[] {
  const sortedPool = [...candidates].sort((a, b) => {
    const scoreA =
      (a.overall ?? a.baseOvr) +
      ((a.stamina ?? 80) - 75) * 0.22 +
      ((a.matchSharpness ?? 84) - 80) * 0.1;
    const scoreB =
      (b.overall ?? b.baseOvr) +
      ((b.stamina ?? 80) - 75) * 0.22 +
      ((b.matchSharpness ?? 84) - 80) * 0.1;
    return scoreB - scoreA;
  });

  const pickedIds = new Set<string>();
  const bench: Player[] = [];

  const pickSector = (bucket: 'GK' | 'DEF' | 'MID' | 'FWD', quota: number) => {
    let rem = quota;
    for (const cand of sortedPool) {
      if (bench.length >= maxBench || rem <= 0) break;
      if (pickedIds.has(cand.id)) continue;
      if (getTacticalLineBucket(cand.primaryPosition ?? cand.primaryPos) === bucket) {
        bench.push(cand);
        pickedIds.add(cand.id);
        rem -= 1;
      }
    }
  };

  pickSector('GK', 1);
  pickSector('DEF', 2);
  pickSector('MID', 2);
  pickSector('FWD', 2);

  // Backfill bila ada sektor yang kekurangan stok agar tetap berjumlah 7
  for (const cand of sortedPool) {
    if (bench.length >= maxBench) break;
    if (pickedIds.has(cand.id)) continue;
    bench.push(cand);
    pickedIds.add(cand.id);
  }

  return bench;
}

export function computeSquadPositionNeeds(
  selectedFormations: Formation[],
  currentRoster: Player[],
  totalSquadTarget = 23
): SquadNeedsReport {
  const activeFormations = selectedFormations.slice(0, 3);
  const maxStartersMap: Record<PositionCode, number> = {
    GK: 1,
    CB: 0,
    LB: 0,
    RB: 0,
    CDM: 0,
    CM: 0,
    CAM: 0,
    LW: 0,
    RW: 0,
    CF: 0,
    ST: 0,
  };

  const appearanceCountMap: Record<PositionCode, number> = {
    GK: activeFormations.length,
    CB: 0,
    LB: 0,
    RB: 0,
    CDM: 0,
    CM: 0,
    CAM: 0,
    LW: 0,
    RW: 0,
    CF: 0,
    ST: 0,
  };

  for (const form of activeFormations) {
    const countsInForm: Partial<Record<PositionCode, number>> = {};
    for (const slot of form.slots) {
      countsInForm[slot.pos] = (countsInForm[slot.pos] ?? 0) + 1;
    }
    for (const pos of POSITION_DISPLAY_ORDER) {
      const c = countsInForm[pos] ?? 0;
      if (c > maxStartersMap[pos]) {
        maxStartersMap[pos] = c;
      }
      if (c > 0) {
        appearanceCountMap[pos] += 1;
      }
    }
  }

  const activePositions = POSITION_DISPLAY_ORDER.filter(
    (pos) => maxStartersMap[pos] > 0
  );

  const benchMap: Record<PositionCode, number> = {
    GK: 2,
    CB: 0,
    LB: 0,
    RB: 0,
    CDM: 0,
    CM: 0,
    CAM: 0,
    LW: 0,
    RW: 0,
    CF: 0,
    ST: 0,
  };

  for (const pos of activePositions) {
    if (pos === 'GK') continue;
    benchMap[pos] = 1;
  }

  const currentSum = () =>
    activePositions.reduce(
      (acc, pos) => acc + maxStartersMap[pos] + benchMap[pos],
      0
    );

  const priorityWeight: Record<PositionCode, number> = {
    CB: 10,
    CM: 9,
    ST: 8,
    CDM: 7,
    LB: 6,
    RB: 6,
    LW: 5,
    RW: 5,
    CAM: 4,
    CF: 3,
    GK: 1,
  };

  while (currentSum() < totalSquadTarget && activePositions.length > 0) {
    const candidates = activePositions
      .filter((pos) => pos !== 'GK')
      .sort((a, b) => {
        const ratioA =
          (maxStartersMap[a] + benchMap[a]) / Math.max(1, maxStartersMap[a]);
        const ratioB =
          (maxStartersMap[b] + benchMap[b]) / Math.max(1, maxStartersMap[b]);
        if (Math.abs(ratioA - ratioB) > 0.15) return ratioA - ratioB;
        if (appearanceCountMap[b] !== appearanceCountMap[a]) {
          return appearanceCountMap[b] - appearanceCountMap[a];
        }
        return priorityWeight[b] - priorityWeight[a];
      });
    const pick = candidates[0] ?? 'CM';
    benchMap[pick] += 1;
  }

  while (currentSum() > totalSquadTarget) {
    const trimCandidates = activePositions
      .filter((pos) => pos !== 'GK' && benchMap[pos] > 0)
      .sort((a, b) => {
        if (benchMap[b] !== benchMap[a]) return benchMap[b] - benchMap[a];
        return priorityWeight[a] - priorityWeight[b];
      });
    if (trimCandidates.length === 0) break;
    benchMap[trimCandidates[0]] -= 1;
  }

  const validRoster = currentRoster.filter((p) => p.originClubId !== 'academy');

  const positions: PositionNeedSummary[] = activePositions.map((pos) => {
    const neededTotal = maxStartersMap[pos] + benchMap[pos];
    const ownedPrimary = validRoster.filter((p) => p.primaryPos === pos).length;
    const ownedSecondary = validRoster.filter(
      (p) => p.primaryPos !== pos && p.secondaryPos === pos
    ).length;
    const remainingNeeded = Math.max(0, neededTotal - ownedPrimary);

    return {
      pos,
      maxStartersIn3Formations: maxStartersMap[pos],
      benchAllocation: benchMap[pos],
      neededTotal,
      ownedPrimary,
      ownedSecondary,
      remainingNeeded,
    };
  });

  const compactTargetLabel = positions
    .map((item) => `${item.pos}: ${item.neededTotal}`)
    .join(' / ');

  const compactProgressLabel = positions
    .map((item) => `${item.pos}: ${item.ownedPrimary}/${item.neededTotal}`)
    .join(' · ');

  return {
    totalTarget: totalSquadTarget,
    totalOwned: validRoster.length,
    totalRemaining: Math.max(0, totalSquadTarget - validRoster.length),
    positions,
    compactTargetLabel,
    compactProgressLabel,
  };
}

export function prepareSymmetricClubMatchSetup(params: {
  club: ClubSetup;
  fullRoster: Player[];
  allFormations: Formation[];
  allStrategies: Strategy[];
  isAiControlled: boolean;
  tacticExposureScore?: Record<string, number>;
  preserveClubTactics?: boolean;
}): ClubSetup {
  const {
    club,
    fullRoster,
    allFormations,
    allStrategies,
    isAiControlled,
    tacticExposureScore,
    preserveClubTactics,
  } = params;

  let chosenFormation = club.formation;
  let chosenStrategy = club.strategy;

  if (
    isAiControlled &&
    !preserveClubTactics &&
    allFormations.length > 0 &&
    allStrategies.length > 0
  ) {
    const philProfile = getClubPhilosophyProfile(club.id, club.name);

    chosenFormation =
      [...allFormations].sort((a, b) => {
        const aScore =
          getCoachFormationMastery(club.coach, a.id) +
          (philProfile.preferredFormations.includes(a.id) ? 10 : 0) -
          (philProfile.antiFormations.includes(a.id) ? 16 : 0);
        const bScore =
          getCoachFormationMastery(club.coach, b.id) +
          (philProfile.preferredFormations.includes(b.id) ? 10 : 0) -
          (philProfile.antiFormations.includes(b.id) ? 16 : 0);
        return bScore - aScore;
      })[0] ?? club.formation;

    const compatibleStrategies = [...allStrategies].sort((a, b) => {
      const aExposure = tacticExposureScore?.[a.id] ?? 0;
      const bExposure = tacticExposureScore?.[b.id] ?? 0;
      const aScore =
        getCoachTacticMastery(club.coach, a.id) +
        (a.idealFormations.includes(chosenFormation.id) ? 8 : 0) -
        (a.id === 'wing_play' && !chosenFormation.hasWingPresence ? 18 : 0) +
        (philProfile.coreTactics.includes(a.id) ? 10 : 0) -
        (philProfile.tabooTactics.includes(a.id) ? 16 : 0) -
        aExposure * 5.8;
      const bScore =
        getCoachTacticMastery(club.coach, b.id) +
        (b.idealFormations.includes(chosenFormation.id) ? 8 : 0) -
        (b.id === 'wing_play' && !chosenFormation.hasWingPresence ? 18 : 0) +
        (philProfile.coreTactics.includes(b.id) ? 10 : 0) -
        (philProfile.tabooTactics.includes(b.id) ? 16 : 0) -
        bExposure * 5.8;
      return bScore - aScore;
    });
    chosenStrategy = compatibleStrategies[0] ?? club.strategy;
  }

  // Kecualikan pemain cedera, skorsing, atau bukan squadTier 'MAIN'
  const eligibleRoster = fullRoster.filter(
    (p) =>
      isMainSquadTierPlayer(p) &&
      (p.injuredMatchesRemaining ?? p.injuryWeeks ?? 0) <= 0 &&
      (p.suspendedMatchesRemaining ?? p.suspendedWeeks ?? 0) <= 0
  );

  const usedIds = new Set<string>();
  const selectedXI: Player[] = new Array(chosenFormation.slots.length);

  // Prioritaskan slot GK terlebih dahulu, lalu posisi spesifik (CF/ST/LW/RW/CAM/CDM) sebelum slot umum
  const slotOrder = chosenFormation.slots
    .map((slot, idx) => ({ slot, idx }))
    .sort((a, b) => {
      if (a.slot.pos === 'GK') return -1;
      if (b.slot.pos === 'GK') return 1;
      return a.idx - b.idx;
    });

  // Tahap 0: Pertahankan starter manual gamer yang sah jika preset tersedia (saat simulasi langsung)
  if (!isAiControlled && club.startingXI.length > 0) {
    for (const { idx } of slotOrder) {
      if (club.startingXI[idx]) {
        const preset = eligibleRoster.find((p) => p.id === club.startingXI[idx].id);
        if (preset && !usedIds.has(preset.id)) {
          selectedXI[idx] = preset;
          usedIds.add(preset.id);
        }
      }
    }
  }

  const scoreCandidateForSlot = (p: Player, slotPos: PositionCode): number => {
    const strictFit = evaluateStrictPositionFit(p, slotPos);
    const staminaPenalty = p.stamina < 65 ? (65 - p.stamina) * 0.65 : 0;
    const sharpnessBonus = ((p.matchSharpness ?? 84) - 80) * 0.14;
    const ovr = p.overall ?? p.baseOvr;
    return (
      ovr * strictFit.fitMultiplier +
      (p.stamina - 75) * 0.24 -
      staminaPenalty +
      sharpnessBonus +
      (p.form ?? 0) * 1.4 +
      ((p.morale ?? 68) - 68) * 0.08
    );
  };

  // Tahap 1: Isi slot dengan Strict Positional Compatibility (hanya Natural 100% atau Sekunder 85%, larang lintas lini)
  for (const { slot, idx } of slotOrder) {
    if (selectedXI[idx]) continue;
    const validCandidates = eligibleRoster.filter((p) => {
      if (usedIds.has(p.id)) return false;
      const fit = evaluateStrictPositionFit(p, slot.pos);
      if (slot.pos === 'GK') return p.primaryPos === 'GK';
      return !fit.isForbiddenCrossLine;
    });
    if (validCandidates.length === 0) continue;

    let bestPlayer = validCandidates[0];
    let bestScore = -99999;
    for (const p of validCandidates) {
      const score = scoreCandidateForSlot(p, slot.pos);
      if (score > bestScore) {
        bestScore = score;
        bestPlayer = p;
      }
    }
    selectedXI[idx] = bestPlayer;
    usedIds.add(bestPlayer.id);
  }

  // Tahap 2 (Darurat Ekstrem): Jika ada slot kosong karena badai cedera/skorsing parah
  for (const { slot, idx } of slotOrder) {
    if (selectedXI[idx]) continue;
    const emergencyCandidates = eligibleRoster.filter((p) => !usedIds.has(p.id));
    if (emergencyCandidates.length === 0) continue;

    let bestPlayer = emergencyCandidates[0];
    let bestScore = -99999;
    for (const p of emergencyCandidates) {
      const score = scoreCandidateForSlot(p, slot.pos);
      if (score > bestScore) {
        bestScore = score;
        bestPlayer = p;
      }
    }
    selectedXI[idx] = bestPlayer;
    usedIds.add(bestPlayer.id);
  }

  const finalXI = selectedXI.filter(Boolean);

  // Bangku Cadangan Matchday tepat 7 pemain seimbang (1 GK + 2 DEF + 2 MID + 2 FWD)
  const remainingPool = eligibleRoster.filter((p) => !usedIds.has(p.id));
  const bench = buildBalancedMatchdayBench7(remainingPool, 7);

  const sortedLeaders = [...finalXI].sort(
    (a, b) => b.baseOvr + b.age * 0.4 - (a.baseOvr + a.age * 0.4)
  );
  const validCaptain =
    finalXI.find((p) => p.id === club.captainId)?.id ?? sortedLeaders[0]?.id;
  const validViceCaptain =
    finalXI.find((p) => p.id === club.viceCaptainId && p.id !== validCaptain)?.id ??
    sortedLeaders.find((p) => p.id !== validCaptain)?.id;

  return {
    ...club,
    formation: chosenFormation,
    strategy: chosenStrategy,
    startingXI: finalXI,
    bench,
    captainId: validCaptain,
    viceCaptainId: validViceCaptain,
  };
}

// ============================================================================
// EVOLUSI PENGUASAAN PELATIH & PROFIL AGRESIVITAS KLUB
// ============================================================================

const STRATEGY_AGGRESSION_INDEX: Record<string, number> = {
  gegenpressing: 82,
  high_line_offside: 73,
  catenaccio: 71,
  total_football: 67,
  long_ball: 65,
  park_the_bus: 62,
  overload_midfield: 58,
  wing_play: 54,
  counter_attack: 51,
  tiki_taka: 41,
};

export function getCoachFormationMastery(coach: Coach, formationId: string): number {
  if (coach.formationMastery && coach.formationMastery[formationId] !== undefined) {
    return clamp(coach.formationMastery[formationId], 25, 100);
  }
  return coach.preferredFormations.includes(formationId) ? 88 : 54;
}

export function getCoachTacticMastery(coach: Coach, strategyId: string): number {
  if (coach.tacticMastery && coach.tacticMastery[strategyId] !== undefined) {
    return clamp(coach.tacticMastery[strategyId], 25, 100);
  }
  return coach.preferredTactic === strategyId ? 90 : 52;
}

export function updateCoachMasteryAfterMatch(params: {
  coach: Coach;
  usedFormationId: string;
  usedStrategyId: string;
  allFormationIds: string[];
  allStrategyIds: string[];
  matchOutcome: 'WIN' | 'DRAW' | 'LOSS';
}): Coach {
  const {
    coach,
    usedFormationId,
    usedStrategyId,
    allFormationIds,
    allStrategyIds,
    matchOutcome,
  } = params;

  const outcomeMult =
    matchOutcome === 'WIN' ? 1.25 : matchOutcome === 'DRAW' ? 1.0 : 0.78;
  const intelligenceMult = 0.8 + (clamp(coach.rating, 60, 99) - 60) * 0.01;

  const nextFormationMastery: Record<string, number> = {};
  for (const fid of allFormationIds) {
    const current = getCoachFormationMastery(coach, fid);
    const innateFloor = coach.preferredFormations.includes(fid) ? 84 : 42;
    if (fid === usedFormationId) {
      const learningHeadroom = Math.max(0.18, (100 - current) / 48);
      const gain = 3.2 * learningHeadroom * outcomeMult * intelligenceMult;
      nextFormationMastery[fid] = Number(clamp(current + gain, 25, 100).toFixed(1));
    } else {
      const decay = current > innateFloor ? 0.65 : 0;
      nextFormationMastery[fid] = Number(
        Math.max(innateFloor, current - decay).toFixed(1)
      );
    }
  }

  const nextTacticMastery: Record<string, number> = {};
  for (const sid of allStrategyIds) {
    const current = getCoachTacticMastery(coach, sid);
    const innateFloor = coach.preferredTactic === sid ? 86 : 40;
    if (sid === usedStrategyId) {
      const learningHeadroom = Math.max(0.18, (100 - current) / 48);
      const gain = 3.4 * learningHeadroom * outcomeMult * intelligenceMult;
      nextTacticMastery[sid] = Number(clamp(current + gain, 25, 100).toFixed(1));
    } else {
      const decay = current > innateFloor ? 0.7 : 0;
      nextTacticMastery[sid] = Number(
        Math.max(innateFloor, current - decay).toFixed(1)
      );
    }
  }

  const masteredFormations = allFormationIds.filter(
    (fid) => nextFormationMastery[fid] >= 82
  );
  const updatedPreferredFormations = Array.from(
    new Set([...coach.preferredFormations, ...masteredFormations])
  );

  let updatedPreferredTactic = coach.preferredTactic;
  const usedTacticScore = nextTacticMastery[usedStrategyId] ?? 50;
  const oldTacticScore = nextTacticMastery[coach.preferredTactic] ?? 86;
  if (usedTacticScore >= 86 && usedTacticScore > oldTacticScore + 2) {
    updatedPreferredTactic = usedStrategyId;
  }

  return {
    ...coach,
    preferredFormations: updatedPreferredFormations,
    preferredTactic: updatedPreferredTactic,
    formationMastery: nextFormationMastery,
    tacticMastery: nextTacticMastery,
    formationUsageCount: {
      ...(coach.formationUsageCount ?? {}),
      [usedFormationId]: (coach.formationUsageCount?.[usedFormationId] ?? 0) + 1,
    },
    tacticUsageCount: {
      ...(coach.tacticUsageCount ?? {}),
      [usedStrategyId]: (coach.tacticUsageCount?.[usedStrategyId] ?? 0) + 1,
    },
  };
}

export function computePlayerTransfermarktAggression(player: Player): number {
  const posBaseAggression: Record<PositionCode, number> = {
    CDM: 76,
    CB: 74,
    LB: 68,
    RB: 68,
    CM: 64,
    ST: 60,
    CF: 56,
    CAM: 54,
    LW: 50,
    RW: 50,
    GK: 36,
  };

  let rawScore = player.aggression ?? posBaseAggression[player.primaryPos] ?? 60;

  if (player.tmYellowCards !== undefined || player.tmRedCards !== undefined) {
    const yellows = Math.max(0, player.tmYellowCards ?? 0);
    const reds = Math.max(0, player.tmRedCards ?? 0);
    const matches = Math.max(10, player.tmMatchesPlayed ?? 34);
    const disciplinePointsPerMatch = (yellows + reds * 3.0) / matches;
    const tmDerivedScore = clamp(34 + disciplinePointsPerMatch * 195, 25, 98);
    rawScore =
      player.aggression !== undefined
        ? player.aggression * 0.45 + tmDerivedScore * 0.55
        : tmDerivedScore;
  }

  return Number(clamp(0.55 + (rawScore / 100) * 1.12, 0.55, 1.7).toFixed(2));
}

export function computeClubAggressionProfile(
  coach: Coach,
  strategy: Strategy,
  evaluatedXI: EvaluatedPlayerSlot[]
): ClubAggressionProfile {
  const strategyAggression = STRATEGY_AGGRESSION_INDEX[strategy.id] ?? 58;
  const coachBaseAggro =
    coach.aggressionRating ??
    (STRATEGY_AGGRESSION_INDEX[coach.preferredTactic] ?? 58);

  const outfieldSlots = evaluatedXI.filter((s) => s.assignedPos !== 'GK');
  const avgSquadAggroFactor = average(
    outfieldSlots.map((s) => s.aggressionFactor)
  );
  const squadAggression = clamp(30 + ((avgSquadAggroFactor - 0.55) / 1.15) * 65, 30, 95);

  const overallAggression = Math.round(
    clamp(
      strategyAggression * 0.48 + coachBaseAggro * 0.27 + squadAggression * 0.25,
      25,
      96
    )
  );

  const tacticMastery = getCoachTacticMastery(coach, strategy.id);
  const tacticalDiscipline = clamp(
    0.55 + (coach.rating - 65) * 0.012 + (tacticMastery - 50) * 0.004,
    0.5,
    1.25
  );

  return {
    overallAggression,
    strategyAggression,
    coachAggression: Math.round(coachBaseAggro),
    squadAggression: Math.round(squadAggression),
    tacticalDiscipline: Number(tacticalDiscipline.toFixed(2)),
  };
}

export function getPlayerLeadershipScore(player: Player): number {
  if (typeof player.leadership === 'number' && Number.isFinite(player.leadership)) {
    return clamp(player.leadership, 0, 99);
  }
  return Math.round(
    clamp(56 + (player.baseOvr - 68) * 1.1 + (player.age - 22) * 1.4, 45, 96)
  );
}

function hasHighLeadershipCaptainOnPitch(
  participants: EvaluatedPlayerSlot[],
  events: DisciplineInjuryEvent[],
  minute?: number
): boolean {
  return participants.some((slot) => {
    if (!slot.isCaptain) return false;
    if (getPlayerLeadershipScore(slot.player) < 80) return false;
    if (typeof minute === 'number') {
      if (minute < slot.enteredMinute || minute > slot.exitedMinute) return false;
      const sentOff = events.some(
        (ev) => ev.type === 'RED_CARD' && ev.playerId === slot.player.id && ev.minute <= minute
      );
      return !sentOff;
    }
    const sentOffAnytime = events.some(
      (ev) => ev.type === 'RED_CARD' && ev.playerId === slot.player.id
    );
    return !sentOffAnytime && slot.exitedMinute >= 70;
  });
}

export function resolveClubLeadership(
  players: Player[],
  captainId?: string,
  viceCaptainId?: string
): LeadershipImpactSummary {
  const activeCaptain = captainId
    ? players.find((p) => p.id === captainId)
    : undefined;
  if (activeCaptain) {
    const leaderBonus = clamp(
      (activeCaptain.baseOvr - 72) * 0.08 + (activeCaptain.age - 24) * 0.05,
      0.6,
      2.2
    );
    return {
      activeLeaderId: activeCaptain.id,
      activeLeaderName: activeCaptain.name,
      role: 'CAPTAIN',
      leadershipLevel: 1.0,
      composureBonus: Number(leaderBonus.toFixed(2)),
      decoherenceResistance: 1.25,
    };
  }

  const activeVice = viceCaptainId
    ? players.find((p) => p.id === viceCaptainId)
    : undefined;
  if (activeVice) {
    const viceBonus = clamp(
      (activeVice.baseOvr - 72) * 0.06 + (activeVice.age - 24) * 0.04,
      0.4,
      1.6
    );
    return {
      activeLeaderId: activeVice.id,
      activeLeaderName: activeVice.name,
      role: 'VICE_CAPTAIN',
      leadershipLevel: 0.72,
      composureBonus: Number(viceBonus.toFixed(2)),
      decoherenceResistance: 1.15,
    };
  }

  if (captainId || viceCaptainId) {
    return {
      activeLeaderId: null,
      activeLeaderName: null,
      role: 'NONE',
      leadershipLevel: 0,
      composureBonus: -1.1,
      decoherenceResistance: 0.85,
    };
  }

  let fallbackLeader = players[0];
  let bestScore = -1;
  for (const p of players) {
    const s = p.baseOvr + p.age * 0.35 + (p.originClubId === 'academy' ? -25 : 0);
    if (s > bestScore) {
      bestScore = s;
      fallbackLeader = p;
    }
  }
  const autoBonus = fallbackLeader
    ? clamp((fallbackLeader.baseOvr - 72) * 0.08 + (fallbackLeader.age - 24) * 0.05, 0.6, 2.2)
    : 0.9;
  return {
    activeLeaderId: fallbackLeader?.id ?? null,
    activeLeaderName: fallbackLeader?.name ?? null,
    role: 'CAPTAIN',
    leadershipLevel: 1.0,
    composureBonus: Number(autoBonus.toFixed(2)),
    decoherenceResistance: 1.25,
  };
}

export function computePlayerHarmonyScore(params: {
  player: Player;
  assignedPos: PositionCode;
  sameClubCount: number;
  sameNationCount: number;
  coach: Coach;
  formation: Formation;
  strategy: Strategy;
  leadershipRole: 'CAPTAIN' | 'VICE_CAPTAIN' | 'NONE';
  consecutiveStrategyWeeks: number;
}): number {
  const {
    player,
    assignedPos,
    sameClubCount,
    sameNationCount,
    coach,
    formation,
    strategy,
    leadershipRole,
    consecutiveStrategyWeeks,
  } = params;

  let harmony = 52;

  if (player.primaryPos === assignedPos) {
    harmony += 13;
  } else if (
    player.secondaryPos === assignedPos ||
    player.secondaryPositions?.includes(assignedPos)
  ) {
    harmony += 7;
  } else {
    harmony -= 11;
  }

  // Chemistry murni satu timnas (tanpa bonus kesamaan klub asal)
  harmony += Math.min(9, sameNationCount * 1.8);

  const fMastery = getCoachFormationMastery(coach, formation.id);
  const tMastery = getCoachTacticMastery(coach, strategy.id);
  harmony += (fMastery - 65) * 0.14 + (tMastery - 65) * 0.16;

  if (strategy.idealFormations.includes(formation.id)) {
    harmony += 4;
  }
  if (strategy.id === 'wing_play' && !formation.hasWingPresence) {
    harmony -= 7;
  }

  const weeksAtClub = player.weeksAtClub ?? 12;
  if (weeksAtClub < 4 && player.originClubId !== 'academy') {
    harmony -= (4 - weeksAtClub) * 2.6;
  }
  if (consecutiveStrategyWeeks === 0) {
    harmony -= 3.5;
  } else if (consecutiveStrategyWeeks >= 3 && consecutiveStrategyWeeks <= 8) {
    harmony += 2.5;
  }

  if (leadershipRole === 'CAPTAIN') harmony += 4.5;
  else if (leadershipRole === 'VICE_CAPTAIN') harmony += 2.5;
  else if (leadershipRole === 'NONE') harmony -= 5.5;

  const morale = clamp(player.morale ?? 68, 25, 98);
  harmony += (morale - 68) * 0.16;

  return Math.round(clamp(harmony, 22, 98));
}

export interface StartingXIQuantumContext {
  isDerbyOrRivalry?: boolean;
  isTopTableDuel?: boolean;
  previousStarterIds?: string[];
  tacticChangedThisWeek?: boolean;
  isGamer?: boolean;
  nextMatchHarmonyBonus?: number;
  nextMatchOvrTempBonus?: number;
}

export function getPlayerSecondaryPositions(player: Player): PositionCode[] {
  const unique = new Set<PositionCode>();
  if (player.secondaryPos && player.secondaryPos !== player.primaryPos) {
    unique.add(player.secondaryPos);
  }
  if (Array.isArray(player.secondaryPositions)) {
    for (const pos of player.secondaryPositions) {
      if (pos && pos !== player.primaryPos) {
        unique.add(pos);
      }
    }
  }
  return Array.from(unique);
}

export function classifyObserverEffectPole(
  player: Player,
  moraleScore?: number
): 'POSITIVE' | 'NEGATIVE' | 'NEUTRAL' {
  const morale = clamp(moraleScore ?? player.morale ?? 68, 25, 98);
  if ((player.leadership ?? 0) >= 80 || (player.age >= 29 && morale >= 72)) {
    return 'POSITIVE';
  }
  if (player.age <= 21 && morale < 62) {
    return 'NEGATIVE';
  }
  return 'NEUTRAL';
}

export function computeTeamCreativityTunnelProbability(
  slots: ReadonlyArray<EvaluatedPlayerSlot>
): number {
  const creativeSlots = slots.filter(
    (s) =>
      s.assignedPos !== 'GK' &&
      ['CAM', 'CM', 'LW', 'RW', 'LM', 'RM', 'ST', 'CF'].includes(
        s.assignedPos as string
      )
  );
  if (creativeSlots.length === 0) return 0.07;

  const hasPlaymaker = creativeSlots.some((s) =>
    ['CAM', 'CM'].includes(s.assignedPos as string)
  );
  const hasWinger = creativeSlots.some((s) =>
    ['LW', 'RW', 'LM', 'RM'].includes(s.assignedPos as string)
  );
  const hasHoldup = creativeSlots.some((s) =>
    ['ST', 'CF'].includes(s.assignedPos as string)
  );
  const archetypeCoverage =
    (hasPlaymaker ? 1 : 0) + (hasWinger ? 1 : 0) + (hasHoldup ? 1 : 0);

  const avgCreativeOvr = average(creativeSlots.map((s) => s.effectiveOvr));
  const ovrAmplitude = clamp((avgCreativeOvr - 68) / 24, 0, 1);
  const coverageAmplitude = archetypeCoverage / 3;
  const combinedAmplitude = clamp(
    ovrAmplitude * 0.65 + coverageAmplitude * 0.35,
    0,
    1
  );

  return Number((0.07 + 0.05 * combinedAmplitude).toFixed(4));
}

function isEntangledUnitPair(posA: PositionCode, posB: PositionCode): boolean {
  if (posA === 'CB' && posB === 'CB') return true;
  if ((posA === 'CM' && posB === 'CDM') || (posA === 'CDM' && posB === 'CM')) {
    return true;
  }
  if ((posA === 'LB' && posB === 'LW') || (posA === 'LW' && posB === 'LB')) {
    return true;
  }
  if ((posA === 'RB' && posB === 'RW') || (posA === 'RW' && posB === 'RB')) {
    return true;
  }
  return false;
}

export function evaluateStartingXI(
  players: Player[],
  formation: Formation,
  coach: Coach,
  strategy: Strategy,
  consecutiveStrategyWeeks = 2,
  captainId?: string,
  viceCaptainId?: string,
  venueContext?: {
    isHome: boolean;
    homeCrowdOvrBoost: number;
    visitorIntimidationOvrPenalty: number;
  },
  philosophyEval?: ClubPhilosophyEvaluation,
  quantumContext?: StartingXIQuantumContext
): EvaluatedPlayerSlot[] {
  const normalizedXI: Player[] = [...players];
  while (normalizedXI.length < 11) {
    const idx = normalizedXI.length;
    const targetSlot = formation.slots[idx];
    normalizedXI.push({
      id: `academy_standin_${idx}`,
      name: `Academy Stand-In #${idx + 1}`,
      age: 18,
      nationality: 'Local',
      originClubId: 'academy',
      currentClubId: 'academy',
      primaryPos: targetSlot ? targetSlot.pos : 'CM',
      secondaryPos: null,
      baseOvr: 55,
      form: 0,
      morale: 65,
      weeksAtClub: 12,
      stamina: 100,
      aggression: 55,
      yellowCards: 0,
      suspendedWeeks: 0,
      injuryWeeks: 0,
      seasonApps: 0,
      seasonGoals: 0,
      seasonAssists: 0,
      seasonCleanSheets: 0,
      seasonConceded: 0,
      seasonSaves: 0,
      seasonKeyDuelsWon: 0,
      seasonMotmCount: 0,
      seasonRedCards: 0,
      seasonH2hDeltaSum: 0,
      careerAwards: { goldenBoot: 0, goldenGlove: 0, ballonDor: 0, playmaker: 0 },
    });
  }

  const leadership = resolveClubLeadership(normalizedXI, captainId, viceCaptainId);

  // 5. Efek Zeno Kuantum: >= 5 pergantian starter + ganti taktik membekukan harmoni (-3)
  let zenoHarmonyPenalty = 0;
  if (
    quantumContext?.previousStarterIds &&
    quantumContext.previousStarterIds.length > 0 &&
    quantumContext.tacticChangedThisWeek
  ) {
    const prevSet = new Set(quantumContext.previousStarterIds);
    const starterChanges = normalizedXI.filter(
      (p) => p.originClubId !== 'academy' && !prevSet.has(p.id)
    ).length;
    if (starterChanges >= 5) {
      zenoHarmonyPenalty = -3;
    }
  }

  // 1. Keterikatan Duet (Quantum Entanglement): CB-CB, CM-CDM, LB-LW, RB-RW starter >= 3 pekan beruntun
  const entangledPartnersByIdx: string[][] = Array.from({ length: 11 }, () => []);
  const getStarterStreak = (p: Player): number =>
    p.consecutiveStarterWeeks !== undefined
      ? p.consecutiveStarterWeeks
      : p.seasonAppearances ?? p.seasonApps ?? 0;

  for (let i = 0; i < formation.slots.length; i++) {
    const pA = normalizedXI[i];
    const slotA = formation.slots[i];
    if (!pA || !slotA || pA.originClubId === 'academy') continue;
    if (getStarterStreak(pA) < 3) continue;

    for (let j = i + 1; j < formation.slots.length; j++) {
      const pB = normalizedXI[j];
      const slotB = formation.slots[j];
      if (!pB || !slotB || pB.originClubId === 'academy') continue;
      if (getStarterStreak(pB) < 3) continue;

      if (isEntangledUnitPair(slotA.pos, slotB.pos)) {
        if (!entangledPartnersByIdx[i].includes(pB.id)) {
          entangledPartnersByIdx[i].push(pB.id);
        }
        if (!entangledPartnersByIdx[j].includes(pA.id)) {
          entangledPartnersByIdx[j].push(pA.id);
        }
      }
    }
  }

  const isObserverHighPressure = Boolean(
    quantumContext?.isDerbyOrRivalry || quantumContext?.isTopTableDuel
  );

  return formation.slots.map((slot, idx) => {
    const player = normalizedXI[idx];
    const assignedPos = slot.pos;

    const positionMultiplier = getPositionFitMultiplier(player, assignedPos);

    const staminaMultiplier = computeStaminaPerformanceMultiplier(player.stamina);

    // Hitung chemistry khusus satu timnas (0% bonus kesamaan klub asal)
    const chemEntities: DynastyPlayerEntity[] = normalizedXI.map((xp) => ({
      id: xp.id,
      name: xp.name,
      age: xp.age,
      nationality: xp.nationality,
      shirtNumber: xp.shirtNumber ?? 10,
      primaryPosition: (xp.primaryPos ?? 'CM') as TacticalPosition,
      secondaryPositions: [],
      attributes: {
        pace: xp.pace ?? xp.baseOvr,
        shooting: xp.shooting ?? xp.baseOvr,
        passing: xp.passing ?? xp.baseOvr,
        dribbling: xp.dribbling ?? xp.baseOvr,
        defending: xp.defending ?? xp.baseOvr,
        physical: xp.physical ?? xp.baseOvr,
        vision: xp.vision ?? xp.baseOvr,
        heading: xp.heading ?? xp.baseOvr,
        goalkeeping: xp.goalkeeping ?? 16,
      },
      overall: xp.overall ?? xp.baseOvr,
      potential: xp.potential ?? xp.baseOvr,
      stamina: xp.stamina,
      injuryMatchesRemaining: 0,
      yellowCardsAccumulated: 0,
      suspendedMatchesRemaining: 0,
      seasonStats: {
        appearances: xp.seasonApps,
        goals: xp.seasonGoals,
        assists: xp.seasonAssists,
        cleanSheets: xp.seasonCleanSheets,
        averageRating: xp.seasonAvgRating ?? 6.5,
      },
      contract: xp.contract ?? {
        annualSalary: 1,
        yearsRemaining: 1,
        contractType: 'STANDARD',
        yearsWithClub: 1,
        hasTeamOption: false,
        isTwoWay: false,
      },
    }));
    const nationalChem = computeNationalTeamChemistry(chemEntities);
    const sameClubCount = 0; // Bonus kesamaan klub asal dihapus 100%
    let sameNationCount = 0;
    for (let j = 0; j < 11; j++) {
      if (j === idx) continue;
      const teammate = normalizedXI[j];
      if (
        player.nationality &&
        player.nationality !== 'Local' &&
        teammate.nationality === player.nationality
      ) {
        sameNationCount++;
      }
    }

    const synergyBonus = Number(
      Math.min(6, (nationalChem.chemistryBonusMultiplier - 1) * 120).toFixed(2)
    );
    const formBonus = clamp(player.form ?? 0, -4, 4);
    const moraleScore = clamp(player.morale ?? 68, 25, 98);
    const aggressionFactor = computePlayerTransfermarktAggression(player);

    const baseHarmonyScore = computePlayerHarmonyScore({
      player,
      assignedPos,
      sameClubCount,
      sameNationCount,
      coach,
      formation,
      strategy,
      leadershipRole: leadership.role,
      consecutiveStrategyWeeks,
    });
    const alignmentMatch = (() => {
      const norm = (s: string | undefined) => (s ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');
      const prefForms = (coach.preferredFormations ?? []).map(norm);
      const activeForm = norm(formation.name);
      const activeFormId = norm(formation.id);
      const exactForm = prefForms.some((pf) => pf && (activeForm.includes(pf) || pf.includes(activeForm) || activeFormId.includes(pf)));
      const activeBack = formation.name.match(/\d/)?.[0] ?? '4';
      const prefBack = String(coach.preferredFormations?.[0] ?? formation.name).match(/\d/)?.[0] ?? '4';
      const fScore = exactForm ? 55 : activeBack === prefBack ? 34 : 18;

      const prefPhil = norm(coach.preferredPhilosophy ?? coach.preferredTactic ?? 'Seimbang');
      const activeStrat = norm(`${strategy.name} ${strategy.id}`);
      const exactPhil = Boolean(prefPhil) && (activeStrat.includes(prefPhil.slice(0, 5)) || prefPhil.includes(activeStrat.slice(0, 5)));
      const pScore = exactPhil ? 45 : activeStrat.includes('balanced') || prefPhil.includes('balanced') || prefPhil.includes('seimbang') ? 30 : 20;
      const total = clamp(fScore + pScore, 25, 100);
      if (total >= 80) return 5;
      if (total >= 60) return 0;
      // Adaptasi bertahap: berkurang dari -3 menjadi 0 setelah 3 pekan taktik berjalan
      return -Math.max(0, 3 - Math.min(3, consecutiveStrategyWeeks));
    })();

    const harmonyScore = Math.round(
      clamp(
        baseHarmonyScore +
          (philosophyEval?.harmonyMod ?? 0) +
          alignmentMatch +
          zenoHarmonyPenalty +
          (quantumContext?.nextMatchHarmonyBonus ?? 0),
        22,
        98
      )
    );

    const isCaptain =
      leadership.role === 'CAPTAIN' && leadership.activeLeaderId === player.id;
    const isViceCaptain =
      leadership.role === 'VICE_CAPTAIN' && leadership.activeLeaderId === player.id;

    let leadershipOvrBoost = 0;
    if (isCaptain) {
      leadershipOvrBoost = 1.5;
    } else if (isViceCaptain) {
      leadershipOvrBoost = 1.0;
    } else if (leadership.role !== 'NONE' && player.age <= 23) {
      leadershipOvrBoost = leadership.role === 'CAPTAIN' ? 1.0 : 0.7;
    } else if (leadership.role === 'NONE') {
      leadershipOvrBoost = -0.85;
    }

    const harmonyOvrMod = (harmonyScore - 65) * 0.11;
    const moraleOvrMod = (moraleScore - 68) * 0.08;

    let supporterOvrMod = 0;
    if (venueContext) {
      if (venueContext.isHome) {
        const youthEnergyMult = player.age <= 24 ? 1.15 : 1.0;
        supporterOvrMod = venueContext.homeCrowdOvrBoost * youthEnergyMult;
      } else {
        const resilience =
          isCaptain || isViceCaptain
            ? 0.45
            : moraleScore >= 75
            ? 0.65
            : moraleScore < 60
            ? 1.25
            : 1.0;
        supporterOvrMod = -venueContext.visitorIntimidationOvrPenalty * resilience;
      }
    }

    const entangledPartnerIds = entangledPartnersByIdx[idx];
    const quantumEntanglementBonus = entangledPartnerIds.length > 0 ? 0.3 : 0;

    const observerEffectPole = classifyObserverEffectPole(player, moraleScore);
    const observerOvrMod = isObserverHighPressure
      ? observerEffectPole === 'POSITIVE'
        ? 0.45
        : observerEffectPole === 'NEGATIVE'
          ? -0.45
          : 0
      : 0;

    const hasNaturalLeaderTeammate = normalizedXI.some((p) =>
      p.traits?.some((t) => t.id === 'NATURAL_LEADER' || t.id === 'PLT_34')
    );
    const leaderMoralStabilizer =
      player.traits?.some((t) => t.id === 'NATURAL_LEADER' || t.id === 'PLT_34')
        ? 0.65
        : hasNaturalLeaderTeammate && moraleScore < 68
          ? 0.35
          : 0;
    const pTraitMods = computePlayerTraitModifiers({
      playerTraits: player.traits ?? [],
      currentStamina: player.stamina,
      isBigMatchOrDerby: isObserverHighPressure,
      matchSeed:
        Math.round(player.stamina * 7 + player.age * 13 + idx * 5) +
        (player.seasonApps ?? 0),
    });

    const sharpnessOvrMod = clamp(((player.matchSharpness ?? 84) - 82) * 0.06, -1.5, 1.2);
    const baseEffectiveOvr =
      player.baseOvr * positionMultiplier * staminaMultiplier +
      synergyBonus * 0.5 +
      formBonus +
      sharpnessOvrMod +
      leadershipOvrBoost +
      leaderMoralStabilizer +
      harmonyOvrMod +
      moraleOvrMod +
      supporterOvrMod +
      (philosophyEval?.ovrMod ?? 0) +
      quantumEntanglementBonus +
      observerOvrMod +
      (quantumContext?.nextMatchOvrTempBonus ?? 0);
    const effectiveOvr =
      baseEffectiveOvr * clamp(pTraitMods.performanceMult, 0.96, 1.045);

    return {
      player,
      slotIndex: slot.slotIndex,
      assignedPos,
      zone: slot.zone,
      positionMultiplier,
      staminaMultiplier,
      synergyBonus,
      harmonyScore,
      moraleScore,
      formBonus,
      aggressionFactor,
      effectiveOvr,
      h2hDelta: 0,
      matchRating: 6.0,
      isCaptain,
      isViceCaptain,
      isSubstitute: false,
      enteredMinute: 0,
      exitedMinute: 90,
      entangledPartnerIds:
        entangledPartnerIds.length > 0 ? entangledPartnerIds : undefined,
      quantumEntanglementBonus,
      observerEffectPole,
      quantumZenoHarmonyPenalty: zenoHarmonyPenalty,
    };
  });
}

export function evaluateTacticalTriangle(
  coach: Coach,
  formation: Formation,
  strategy: Strategy,
  quantumMatrix: QuantumMatrix,
  philosophyEval?: ClubPhilosophyEvaluation,
  pitchAndWeather?: MatchPitchAndWeather,
  startingXI?: Player[],
  isBigMatchOrDerby = false,
  isHomeMatch = false
): {
  effectiveCoachRating: number;
  coachMultiplier: number;
  phaseShiftRad: number;
  formationMastery: number;
  tacticMastery: number;
  superpositionBonusApplied?: boolean;
} {
  const fMastery = getCoachFormationMastery(coach, formation.id);
  const tMastery = getCoachTacticMastery(coach, strategy.id);
  const avgMastery = (fMastery + tMastery) / 2;

  const coachTraitMods = computeCoachTraitModifiers({
    coachTraits: coach.traits ?? [],
    isBigMatchOrDerby,
    isLeadingAtHalfTime: false,
    isHomeMatch,
  });

  const coachMultiplier = clamp(
    (0.68 + (avgMastery / 100) * 0.36) * coachTraitMods.tacticalEffectivenessMult,
    0.75,
    1.12
  );

  const masteryNormalized = clamp((avgMastery - 45) / 45, 0, 1);
  const coachPhaseShift =
    quantumMatrix.coachAlignmentPhaseShift.mismatch * (1 - masteryNormalized) +
    quantumMatrix.coachAlignmentPhaseShift.fullMatch * masteryNormalized;

  const isIdealFormation = strategy.idealFormations.includes(formation.id);
  let harmonyShift = isIdealFormation
    ? quantumMatrix.formationTacticHarmonyShift.idealFormation
    : quantumMatrix.formationTacticHarmonyShift.standardFormation;

  if (strategy.id === 'wing_play' && !formation.hasWingPresence) {
    harmonyShift +=
      quantumMatrix.formationTacticHarmonyShift.wingPlayWithoutWingPenalty;
  }

  let weatherPhaseShift = 0;
  if (pitchAndWeather) {
    const isWetPitch =
      pitchAndWeather.weather === 'HEAVY_DOWNPOUR' ||
      pitchAndWeather.weather === 'LIGHT_RAIN_SLICK';
    if (isWetPitch && strategy.id === 'tiki_taka') {
      weatherPhaseShift -= 0.04;
    }
    if (
      pitchAndWeather.weather === 'GUSTY_WIND' &&
      (strategy.id === 'long_ball' || strategy.id === 'wing_play')
    ) {
      weatherPhaseShift -= 0.05;
    }
  }

  // 4. Superposisi Bentuk (Tactical Superposition): >= 2 pemain serbabisa (secondaryPositions.length >= 2)
  const versatileCount = (startingXI ?? []).filter(
    (p) => getPlayerSecondaryPositions(p).length >= 2
  ).length;
  const superpositionBonusApplied = versatileCount >= 2;
  const superpositionPhaseShift = superpositionBonusApplied ? 0.05 : 0;

  // 5. Keselarasan Taktik Manajer vs Preferensi Pelatih Kepala (Tactical Alignment)
  const normTok = (s: string | undefined) => (s ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const prefFormToks = (coach.preferredFormations ?? []).map(normTok);
  const fTok = normTok(formation.name);
  const fIdTok = normTok(formation.id);
  const formMatch = prefFormToks.some((pf) => pf && (fTok.includes(pf) || pf.includes(fTok) || fIdTok.includes(pf)));
  const aBack = formation.name.match(/\d/)?.[0] ?? '4';
  const pBack = String(coach.preferredFormations?.[0] ?? formation.name).match(/\d/)?.[0] ?? '4';
  const alignFormScore = formMatch ? 55 : aBack === pBack ? 34 : 18;
  const prefPhilTok = normTok(coach.preferredPhilosophy ?? coach.preferredTactic ?? 'Seimbang');
  const stratTok = normTok(`${strategy.name} ${strategy.id}`);
  const philMatch = Boolean(prefPhilTok) && (stratTok.includes(prefPhilTok.slice(0, 5)) || prefPhilTok.includes(stratTok.slice(0, 5)));
  const alignPhilScore = philMatch ? 45 : stratTok.includes('balanced') || prefPhilTok.includes('balanced') || prefPhilTok.includes('seimbang') ? 30 : 20;
  const tacticalAlignmentScore = clamp(alignFormScore + alignPhilScore, 25, 100);
  const alignmentPhaseMod = tacticalAlignmentScore >= 80 ? 0.03 : tacticalAlignmentScore >= 60 ? 0 : -0.015;

  return {
    effectiveCoachRating: coach.rating * coachMultiplier,
    coachMultiplier,
    phaseShiftRad:
      coachPhaseShift +
      harmonyShift +
      (philosophyEval?.phaseShiftMod ?? 0) +
      weatherPhaseShift +
      superpositionPhaseShift +
      alignmentPhaseMod,
    formationMastery: fMastery,
    tacticMastery: tMastery,
    superpositionBonusApplied,
  };
}

// ============================================================================
// DUEL ZONA KHUSUS PEMAIN DI DALAM PITCH (KIPER TIDAK DILIBATKAN)
// ============================================================================

export function computeFourZoneDuels(
  homeXI: EvaluatedPlayerSlot[],
  awayXI: EvaluatedPlayerSlot[],
  homeFormation: Formation,
  awayFormation: Formation,
  homeStrategy: Strategy,
  awayStrategy: Strategy,
  homeCoachMultiplier: number,
  awayCoachMultiplier: number,
  homeAdvantage = 1.02
): {
  duels: ZoneDuelSummary[];
  homeWeightedRating: number;
  awayWeightedRating: number;
  homeAttackVsAwayDefDelta: number;
  awayAttackVsHomeDefDelta: number;
  leftFlankHomeNet: number;
  leftFlankAwayNet: number;
  rightFlankHomeNet: number;
  rightFlankAwayNet: number;
} {
  const getOutfieldZoneAvg = (
    xi: EvaluatedPlayerSlot[],
    zones: PitchZone[],
    fallbackZones: PitchZone[] = ['MID_CENTER']
  ): number => {
    const matched = xi.filter(
      (s) => s.assignedPos !== 'GK' && s.zone !== 'GK' && zones.includes(s.zone)
    );
    if (matched.length > 0) {
      return average(matched.map((s) => s.effectiveOvr));
    }
    const fallback = xi.filter(
      (s) =>
        s.assignedPos !== 'GK' &&
        s.zone !== 'GK' &&
        fallbackZones.includes(s.zone)
    );
    return fallback.length > 0
      ? average(fallback.map((s) => s.effectiveOvr)) * 0.88
      : 65;
  };

  const hDiscipline = 0.64 + 0.36 * homeCoachMultiplier;
  const aDiscipline = 0.64 + 0.36 * awayCoachMultiplier;

  const hWingBonus = homeFormation.hasWingPresence ? 1 + homeStrategy.wingZoneBonus : 1;
  const aWingBonus = awayFormation.hasWingPresence ? 1 + awayStrategy.wingZoneBonus : 1;

  const hMid = getOutfieldZoneAvg(homeXI, ['MID_CENTER']) * hDiscipline * homeAdvantage;
  const aMid = getOutfieldZoneAvg(awayXI, ['MID_CENTER']) * aDiscipline;
  const midDelta = hMid - aMid;

  const hAttLeft =
    getOutfieldZoneAvg(homeXI, ['ATT_LEFT']) * hWingBonus * hDiscipline * homeAdvantage;
  const aDefRight = getOutfieldZoneAvg(awayXI, ['DEF_RIGHT'], ['DEF_CENTER']) * aDiscipline;
  const aAttRight =
    getOutfieldZoneAvg(awayXI, ['ATT_RIGHT']) * aWingBonus * aDiscipline;
  const hDefLeft =
    getOutfieldZoneAvg(homeXI, ['DEF_LEFT'], ['DEF_CENTER']) *
    hDiscipline *
    homeAdvantage;

  const leftFlankHomeNet = hAttLeft - aDefRight;
  const leftFlankAwayNet = aAttRight - hDefLeft;
  const leftFlankDelta = (leftFlankHomeNet - leftFlankAwayNet) / 2;

  const hAttRight =
    getOutfieldZoneAvg(homeXI, ['ATT_RIGHT']) *
    hWingBonus *
    hDiscipline *
    homeAdvantage;
  const aDefLeft = getOutfieldZoneAvg(awayXI, ['DEF_LEFT'], ['DEF_CENTER']) * aDiscipline;
  const aAttLeft =
    getOutfieldZoneAvg(awayXI, ['ATT_LEFT']) * aWingBonus * aDiscipline;
  const hDefRight =
    getOutfieldZoneAvg(homeXI, ['DEF_RIGHT'], ['DEF_CENTER']) *
    hDiscipline *
    homeAdvantage;

  const rightFlankHomeNet = hAttRight - aDefLeft;
  const rightFlankAwayNet = aAttLeft - hDefRight;
  const rightFlankDelta = (rightFlankHomeNet - rightFlankAwayNet) / 2;

  const hAttCenter =
    getOutfieldZoneAvg(homeXI, ['ATT_CENTER']) * hDiscipline * homeAdvantage;
  const aBoxDef =
    getOutfieldZoneAvg(awayXI, ['DEF_CENTER'], ['MID_CENTER']) * aDiscipline;

  const aAttCenter = getOutfieldZoneAvg(awayXI, ['ATT_CENTER']) * aDiscipline;
  const hBoxDef =
    getOutfieldZoneAvg(homeXI, ['DEF_CENTER'], ['MID_CENTER']) *
    hDiscipline *
    homeAdvantage;

  const homeBoxAttackNet = hAttCenter - aBoxDef;
  const awayBoxAttackNet = aAttCenter - hBoxDef;
  const boxDelta = (homeBoxAttackNet - awayBoxAttackNet) / 2;

  for (const slot of homeXI) {
    if (slot.assignedPos === 'GK' || slot.zone === 'GK') {
      slot.h2hDelta = 0;
    } else if (slot.zone === 'MID_CENTER') {
      slot.h2hDelta = midDelta;
    } else if (slot.zone === 'ATT_LEFT') {
      slot.h2hDelta = leftFlankHomeNet;
    } else if (slot.zone === 'DEF_LEFT') {
      slot.h2hDelta = -leftFlankAwayNet;
    } else if (slot.zone === 'ATT_RIGHT') {
      slot.h2hDelta = rightFlankHomeNet;
    } else if (slot.zone === 'DEF_RIGHT') {
      slot.h2hDelta = -rightFlankAwayNet;
    } else if (slot.zone === 'ATT_CENTER') {
      slot.h2hDelta = homeBoxAttackNet;
    } else {
      slot.h2hDelta = -awayBoxAttackNet;
    }
  }

  for (const slot of awayXI) {
    if (slot.assignedPos === 'GK' || slot.zone === 'GK') {
      slot.h2hDelta = 0;
    } else if (slot.zone === 'MID_CENTER') {
      slot.h2hDelta = -midDelta;
    } else if (slot.zone === 'ATT_LEFT') {
      slot.h2hDelta = rightFlankAwayNet;
    } else if (slot.zone === 'DEF_LEFT') {
      slot.h2hDelta = -rightFlankHomeNet;
    } else if (slot.zone === 'ATT_RIGHT') {
      slot.h2hDelta = leftFlankAwayNet;
    } else if (slot.zone === 'DEF_RIGHT') {
      slot.h2hDelta = -leftFlankHomeNet;
    } else if (slot.zone === 'ATT_CENTER') {
      slot.h2hDelta = awayBoxAttackNet;
    } else {
      slot.h2hDelta = -homeBoxAttackNet;
    }
  }

  const homeWeightedRating =
    hMid * 0.36 +
    ((hAttCenter + hBoxDef) / 2) * 0.34 +
    ((hAttLeft + hDefLeft) / 2) * 0.15 +
    ((hAttRight + hDefRight) / 2) * 0.15;

  const awayWeightedRating =
    aMid * 0.36 +
    ((aAttCenter + aBoxDef) / 2) * 0.34 +
    ((aAttLeft + aDefLeft) / 2) * 0.15 +
    ((aAttRight + aDefRight) / 2) * 0.15;

  return {
    duels: [
      { zoneName: 'MIDFIELD', homeScore: hMid, awayScore: aMid, delta: midDelta },
      {
        zoneName: 'LEFT_FLANK',
        homeScore: (hAttLeft + hDefLeft) / 2,
        awayScore: (aAttRight + aDefRight) / 2,
        delta: leftFlankDelta,
      },
      {
        zoneName: 'RIGHT_FLANK',
        homeScore: (hAttRight + hDefRight) / 2,
        awayScore: (aAttLeft + aDefLeft) / 2,
        delta: rightFlankDelta,
      },
      {
        zoneName: 'PENALTY_BOX',
        homeScore: (hAttCenter + hBoxDef) / 2,
        awayScore: (aAttCenter + aBoxDef) / 2,
        delta: boxDelta,
      },
    ],
    homeWeightedRating,
    awayWeightedRating,
    homeAttackVsAwayDefDelta: homeBoxAttackNet,
    awayAttackVsHomeDefDelta: awayBoxAttackNet,
    leftFlankHomeNet,
    leftFlankAwayNet,
    rightFlankHomeNet,
    rightFlankAwayNet,
  };
}

export function computeTacticalDecoherence(
  homeStreak: number,
  awayStreak: number,
  homeResistance = 1.0,
  awayResistance = 1.0
): number {
  const gammaMin = 0.4;
  const tauH = 5.0 * homeResistance;
  const tauA = 5.0 * awayResistance;
  const gammaH = gammaMin + (1 - gammaMin) * safeExp(-Math.max(0, homeStreak) / tauH);
  const gammaA = gammaMin + (1 - gammaMin) * safeExp(-Math.max(0, awayStreak) / tauA);
  return Math.sqrt(gammaH * gammaA);
}

export function computePreMatchQuantumProbabilities(
  homeWeightedRating: number,
  awayWeightedRating: number,
  phaseDiffRad: number,
  decoherenceFactor = 1.0
): {
  probabilities: { pHome: number; pDraw: number; pAway: number };
  interferenceCosine: number;
} {
  const rH = homeWeightedRating / 100;
  const rA = awayWeightedRating / 100;
  const interferenceCosine = Math.cos(phaseDiffRad) * decoherenceFactor;

  const ampHomeSq = Math.max(
    0.04,
    Math.pow(rH, 2.2) + 0.14 * rH * rA * interferenceCosine
  );
  const ampAwaySq = Math.max(
    0.04,
    Math.pow(rA, 2.2) - 0.14 * rH * rA * interferenceCosine
  );

  const ratingGap = Math.abs(rH - rA);
  const balanceFactor = 1 - clamp(ratingGap * 2.4, 0, 1);
  const ampDrawSq = 0.28 * (0.35 + 0.65 * balanceFactor);

  const Z = ampHomeSq + ampDrawSq + ampAwaySq;
  const pHome = ampHomeSq / Z;
  const pDraw = ampDrawSq / Z;
  const pAway = ampAwaySq / Z;

  return {
    probabilities: { pHome, pDraw, pAway },
    interferenceCosine,
  };
}

export function checkQuantumTunnelingGoal(
  attackerOvr: number,
  defenseGkOvr: number,
  avgAttackStamina: number,
  baseTunnelKappa: number
): boolean {
  const barrierDelta = Math.max(0, defenseGkOvr - attackerOvr);
  const effectiveKappa = baseTunnelKappa * (2 - clamp(avgAttackStamina, 0, 100) / 100);
  const tunnelProb = safeExp(-2 * effectiveKappa * barrierDelta);

  return Math.random() < tunnelProb * 0.055;
}

function sampleHawkesGoalMinutes(
  totalGoals: number,
  homeLeadership: LeadershipImpactSummary,
  awayLeadership: LeadershipImpactSummary
): number[] {
  if (totalGoals <= 0) return [];
  const minutes: number[] = [];
  const avgLeaderDamping =
    1 - ((homeLeadership.leadershipLevel + awayLeadership.leadershipLevel) / 2) * 0.22;
  const alpha = 0.45 * avgLeaderDamping;
  const beta = 0.13;

  for (let g = 0; g < totalGoals; g++) {
    let acceptedMinute = Math.floor(Math.random() * 90) + 1;
    for (let attempt = 0; attempt < 25; attempt++) {
      const candidate = Math.floor(Math.random() * 90) + 1;
      const baseIntensity = candidate >= 76 ? 1.42 : candidate <= 15 ? 1.12 : 1.0;
      let excitation = 0;
      for (const prevT of minutes) {
        if (candidate > prevT) {
          excitation += alpha * safeExp(-beta * (candidate - prevT));
        }
      }
      const lambdaT = baseIntensity + excitation;
      if (Math.random() < lambdaT / 2.5) {
        acceptedMinute = candidate;
        break;
      }
    }
    minutes.push(acceptedMinute);
  }

  return minutes.sort((a, b) => a - b);
}

// ============================================================================
// PERGANTIAN OTOMATIS DI DALAM PERTANDINGAN (AWAL LAGA, CEDERA & BABAK KEDUA)
// ============================================================================

function getBenchPriorityBonus(benchIndex: number): number {
  switch (benchIndex) {
    case 0:
      return 6;
    case 1:
      return 4.5;
    case 2:
      return 3;
    case 3:
      return 1.5;
    case 4:
      return 0.5;
    default:
      return 0;
  }
}

function findBestBenchReplacement(
  benchPool: Player[],
  usedBenchIds: Set<string>,
  targetPos: PositionCode,
  minStamina = 48
): Player | null {
  const available = benchPool.filter(
    (p) =>
      !usedBenchIds.has(p.id) &&
      p.originClubId !== 'academy' &&
      (p.injuryWeeks ?? 0) <= 0 &&
      (p.suspendedWeeks ?? 0) <= 0 &&
      p.stamina >= minStamina
  );
  if (available.length === 0) return null;

  const roleFiltered =
    targetPos === 'GK'
      ? available.filter((p) => p.primaryPos === 'GK' || p.secondaryPos === 'GK')
      : available.filter((p) => p.primaryPos !== 'GK');

  if (targetPos !== 'GK' && roleFiltered.length === 0) return null;
  const pool = roleFiltered.length > 0 ? roleFiltered : available;
  const compatList = POSITION_COMPATIBILITY[targetPos] ?? [targetPos];

  let bestPlayer = pool[0];
  let bestScore = -999;

  for (const p of pool) {
    let posFit = 0.55;
    if (p.primaryPos === targetPos) posFit = 1.0;
    else if (p.secondaryPos === targetPos) posFit = 0.92;
    else if (compatList.includes(p.primaryPos)) posFit = 0.8;

    const benchIndex = benchPool.indexOf(p);
    const benchPriorityBonus = getBenchPriorityBonus(benchIndex);

    const score =
      p.baseOvr * posFit +
      (p.stamina - 70) * 0.28 +
      (p.form ?? 0) * 1.5 +
      ((p.morale ?? 68) - 68) * 0.1 +
      benchPriorityBonus;
    if (score > bestScore) {
      bestScore = score;
      bestPlayer = p;
    }
  }

  return bestPlayer;
}

function createSubEvaluatedSlot(params: {
  club: ClubSetup;
  starterSlot: EvaluatedPlayerSlot;
  replacement: Player;
  enteredMinute: number;
  captainId?: string;
  viceCaptainId?: string;
}): EvaluatedPlayerSlot {
  const { club, starterSlot, replacement, enteredMinute, captainId, viceCaptainId } =
    params;

  const posMult =
    replacement.primaryPos === starterSlot.assignedPos
      ? 1.0
      : replacement.secondaryPos === starterSlot.assignedPos
      ? 0.9
      : 0.72;
  const stamMult = computeStaminaPerformanceMultiplier(replacement.stamina);

  const subHarmony = computePlayerHarmonyScore({
    player: replacement,
    assignedPos: starterSlot.assignedPos,
    sameClubCount: 1,
    sameNationCount: 1,
    coach: club.coach,
    formation: club.formation,
    strategy: club.strategy,
    leadershipRole: 'CAPTAIN',
    consecutiveStrategyWeeks: club.consecutiveStrategyWeeks ?? 2,
  });

  const freshLegsBonus = enteredMinute >= 55 ? 1.2 : 0;

  return {
    player: replacement,
    slotIndex: starterSlot.slotIndex,
    assignedPos: starterSlot.assignedPos,
    zone: starterSlot.zone,
    positionMultiplier: posMult,
    staminaMultiplier: stamMult,
    synergyBonus: starterSlot.synergyBonus,
    harmonyScore: subHarmony,
    moraleScore: clamp(replacement.morale ?? 68, 25, 98),
    formBonus: clamp(replacement.form ?? 0, -4, 4),
    aggressionFactor: computePlayerTransfermarktAggression(replacement),
    effectiveOvr:
      replacement.baseOvr * posMult * stamMult +
      starterSlot.synergyBonus * 0.5 +
      clamp(replacement.form ?? 0, -4, 4) +
      (subHarmony - 65) * 0.1 +
      freshLegsBonus,
    h2hDelta: starterSlot.assignedPos === 'GK' ? 0 : starterSlot.h2hDelta * 0.9,
    matchRating: 6.0,
    isCaptain: replacement.id === captainId,
    isViceCaptain: replacement.id === viceCaptainId,
    isSubstitute: true,
    enteredMinute,
    exitedMinute: 90,
  };
}

function executeInMatchAutomaticSubstitutions(params: {
  club: ClubSetup;
  evaluatedXI: EvaluatedPlayerSlot[];
  teamEvents: DisciplineInjuryEvent[];
  captainId?: string;
  viceCaptainId?: string;
}): {
  allParticipants: EvaluatedPlayerSlot[];
  substitutions: MatchSubstitutionEvent[];
} {
  const { club, evaluatedXI, teamEvents, captainId, viceCaptainId } = params;
  const bench = club.bench ?? [];
  const allParticipants: EvaluatedPlayerSlot[] = [...evaluatedXI];
  const substitutions: MatchSubstitutionEvent[] = [];
  const usedBenchIds = new Set<string>();
  const subbedOutStarterIds = new Set<string>();
  const MAX_SUBS = 5;

  const redCardedIds = new Set<string>();
  for (const ev of teamEvents) {
    if (ev.type === 'RED_CARD') {
      redCardedIds.add(ev.playerId);
      const slot = evaluatedXI.find((s) => s.player.id === ev.playerId);
      if (slot) {
        slot.exitedMinute = ev.minute;
      }
    }
  }

  // 1. PERGANTIAN BABAK PERTAMA PROPORSIONAL STAMINA (MENIT 12'–45', KIPER DIKECUALIKAN)
  const initiallyExhaustedStarters = [...evaluatedXI]
    .filter(
      (s) =>
        s.assignedPos !== 'GK' &&
        s.player.originClubId !== 'academy' &&
        s.player.stamina <= FITNESS_THRESHOLDS.EARLY_SUB_MAX &&
        !redCardedIds.has(s.player.id)
    )
    .sort((a, b) => a.player.stamina - b.player.stamina);

  const usedEarlyMinutes = new Set<number>();
  for (let i = 0; i < initiallyExhaustedStarters.length; i++) {
    if (substitutions.length >= MAX_SUBS || i >= 2) break;
    const tiredStarter = initiallyExhaustedStarters[i];

    const replacement = findBestBenchReplacement(
      bench,
      usedBenchIds,
      tiredStarter.assignedPos,
      68
    );
    if (!replacement) continue;

    const st = tiredStarter.player.stamina;
    let minRange = 35;
    let maxRange = 45;
    if (st < 45) {
      minRange = 12;
      maxRange = 22;
    } else if (st <= 53) {
      minRange = 23;
      maxRange = 34;
    }

    let earlySubMin =
      minRange + Math.floor(Math.random() * (maxRange - minRange + 1));
    if (usedEarlyMinutes.has(earlySubMin)) {
      earlySubMin = clamp(earlySubMin + 2 <= maxRange ? earlySubMin + 2 : earlySubMin - 2, minRange, maxRange);
    }
    usedEarlyMinutes.add(earlySubMin);

    tiredStarter.exitedMinute = earlySubMin;
    subbedOutStarterIds.add(tiredStarter.player.id);
    usedBenchIds.add(replacement.id);

    const subSlot = createSubEvaluatedSlot({
      club,
      starterSlot: tiredStarter,
      replacement,
      enteredMinute: earlySubMin,
      captainId,
      viceCaptainId,
    });

    allParticipants.push(subSlot);
    substitutions.push({
      minute: earlySubMin,
      teamId: club.id,
      playerOutId: tiredStarter.player.id,
      playerOutName: tiredStarter.player.name,
      playerOutPos: tiredStarter.assignedPos,
      playerInId: replacement.id,
      playerInName: replacement.name,
      playerInPos: tiredStarter.assignedPos,
      reason: 'EARLY_FATIGUE',
    });
  }

  // 2. PERGANTIAN DARURAT AKIBAT CEDERA
  const injuryEvents = [...teamEvents]
    .filter((e) => e.type === 'INJURY' && !redCardedIds.has(e.playerId))
    .sort((a, b) => a.minute - b.minute);

  for (const inj of injuryEvents) {
    if (substitutions.length >= MAX_SUBS) break;
    const starterSlot = evaluatedXI.find((s) => s.player.id === inj.playerId);
    if (!starterSlot || subbedOutStarterIds.has(starterSlot.player.id)) continue;

    const replacement = findBestBenchReplacement(
      bench,
      usedBenchIds,
      starterSlot.assignedPos,
      48
    );
    if (!replacement) {
      starterSlot.exitedMinute = inj.minute;
      continue;
    }

    const subMin = clamp(inj.minute, 8, 86);
    starterSlot.exitedMinute = subMin;
    subbedOutStarterIds.add(starterSlot.player.id);
    usedBenchIds.add(replacement.id);

    const subSlot = createSubEvaluatedSlot({
      club,
      starterSlot,
      replacement,
      enteredMinute: subMin,
      captainId,
      viceCaptainId,
    });

    allParticipants.push(subSlot);
    substitutions.push({
      minute: subMin,
      teamId: club.id,
      playerOutId: starterSlot.player.id,
      playerOutName: starterSlot.player.name,
      playerOutPos: starterSlot.assignedPos,
      playerInId: replacement.id,
      playerInName: replacement.name,
      playerInPos: starterSlot.assignedPos,
      reason: 'INJURY',
    });
  }

  // 3. PERGANTIAN KELELAHAN & TAKTIK BABAK KEDUA (MENIT 58'–83')
  const fatigueCandidates = evaluatedXI
    .filter(
      (s) =>
        s.assignedPos !== 'GK' &&
        s.player.originClubId !== 'academy' &&
        !redCardedIds.has(s.player.id) &&
        !subbedOutStarterIds.has(s.player.id)
    )
    .map((s) => {
      const posLoad = getPositionExertionFactor(s.assignedPos);
      const projectedStaminaAt60 =
        s.player.stamina - club.strategy.staminaDrain * 0.65 * posLoad;
      const hasYellow = teamEvents.some(
        (e) => e.playerId === s.player.id && e.type === 'YELLOW_CARD'
      );
      const subThreshold = FITNESS_THRESHOLDS.SECOND_HALF_SUB_PROJECTION_MAX;
      const fatigueNeed =
        (projectedStaminaAt60 < subThreshold
          ? (subThreshold - projectedStaminaAt60) * 1.4
          : 0) +
        (s.h2hDelta < -2.5 ? Math.abs(s.h2hDelta) * 0.8 : 0) +
        (s.harmonyScore < 55 ? (55 - s.harmonyScore) * 0.35 : 0) +
        (hasYellow ? 5.5 : 0);
      return { slot: s, projectedStaminaAt60, fatigueNeed };
    })
    .filter((c) => c.fatigueNeed > 3.5 || Math.random() < 0.25)
    .sort((a, b) => b.fatigueNeed - a.fatigueNeed);

  const plannedSubCount = Math.min(
    MAX_SUBS - substitutions.length,
    fatigueCandidates.length,
    Math.floor(Math.random() * 3) + 2
  );

  const subWindows = [59, 65, 71, 77, 81];
  for (let i = 0; i < plannedSubCount; i++) {
    const candidate = fatigueCandidates[i];
    if (!candidate) break;

    const replacement = findBestBenchReplacement(
      bench,
      usedBenchIds,
      candidate.slot.assignedPos,
      48
    );
    if (!replacement) continue;

    const subMin = clamp(
      subWindows[i % subWindows.length] + Math.floor(Math.random() * 4) - 1,
      58,
      83
    );
    candidate.slot.exitedMinute = subMin;
    subbedOutStarterIds.add(candidate.slot.player.id);
    usedBenchIds.add(replacement.id);

    const reason: SubstitutionReason =
      candidate.projectedStaminaAt60 < FITNESS_THRESHOLDS.SECOND_HALF_SUB_PROJECTION_MAX
        ? 'FATIGUE'
        : 'TACTICAL';

    const subSlot = createSubEvaluatedSlot({
      club,
      starterSlot: candidate.slot,
      replacement,
      enteredMinute: subMin,
      captainId,
      viceCaptainId,
    });

    allParticipants.push(subSlot);
    substitutions.push({
      minute: subMin,
      teamId: club.id,
      playerOutId: candidate.slot.player.id,
      playerOutName: candidate.slot.player.name,
      playerOutPos: candidate.slot.assignedPos,
      playerInId: replacement.id,
      playerInName: replacement.name,
      playerInPos: candidate.slot.assignedPos,
      reason,
    });
  }

  substitutions.sort((a, b) => a.minute - b.minute);

  return { allParticipants, substitutions };
}

// ============================================================================
// 90-MINUTE ACTIVE SQUAD TRACKER, ROLE-AWARE ACTOR RESOLVER & TIMELINE AUDIT
// ============================================================================

export const POSITION_INDONESIAN_LABELS: Record<TacticalPosition, string> = {
  GK: 'kiper',
  CB: 'bek tengah',
  LB: 'bek sayap kiri',
  RB: 'bek sayap kanan',
  LWB: 'bek sayap kiri',
  RWB: 'bek sayap kanan',
  CDM: 'gelandang bertahan',
  CM: 'gelandang tengah',
  CAM: 'gelandang serang',
  LW: 'penyerang sayap kiri',
  RW: 'penyerang sayap kanan',
  CF: 'penyerang lubang',
  ST: 'penyerang utama',
};

export function getIndonesianPositionLabel(pos?: string | null): string {
  if (!pos) return '';
  const norm = pos.trim().toUpperCase();
  if (norm in POSITION_INDONESIAN_LABELS) {
    return POSITION_INDONESIAN_LABELS[norm as TacticalPosition];
  }
  if (norm === 'DEF') return 'bek';
  if (norm === 'MID') return 'gelandang';
  if (norm === 'FWD' || norm === 'SS') return 'penyerang';
  return 'pemain';
}

export interface ActivePitchParticipant {
  player: DynastyPlayerEntity;
  assignedPosition: TacticalPosition;
  slotIndex: number;
  enteredMinute: number;
  exitedMinute: number | null; // terisi saat diganti keluar atau kartu merah
  exitReason: 'SUBSTITUTED' | 'RED_CARD' | 'INJURY' | null;
  yellowCardsInMatch: number;
  isActingGoalkeeper: boolean;
}

export interface MatchTeamContext {
  clubId: string;
  clubName: string;
  shortName: string;
  participants: ActivePitchParticipant[]; // 11 starter + maksimal 9 cadangan (FIFA/IFAB)
  subsUsed: number; // maksimal 5 (+1 concussion sub bila cedera kepala)
}

export type MatchActionCategory =
  | 'OPEN_PLAY_GOAL'
  | 'SET_PIECE_GOAL'
  | 'SET_PIECE_HEADER'
  | 'WING_CROSS_HEADER'
  | 'COUNTER_ATTACK_GOAL'
  | 'PENALTY_GOAL'
  | 'PENALTY_FOUL'
  | 'SAVE'
  | 'BIG_CHANCE_MISSED'
  | 'WOODWORK'
  | 'FOUL_OR_CARD'
  | 'INTERCEPT_OR_CLEARANCE';

const MAX_MATCHDAY_SUBS = 5;
const MAX_MATCHDAY_BENCH = 9;

export function createMatchTeamContext(params: {
  clubId: string;
  clubName: string;
  shortName: string;
  startingLineup: LineupSlotAssignment[];
  roster: DynastyPlayerEntity[];
  benchPlayerIds?: string[];
}): MatchTeamContext {
  const { clubId, clubName, shortName, startingLineup, roster, benchPlayerIds = [] } =
    params;

  const rosterMap = new Map<string, DynastyPlayerEntity>(
    roster.map((p) => [p.id, p])
  );
  const participants: ActivePitchParticipant[] = [];
  const usedIds = new Set<string>();

  const sortedLineup = [...startingLineup]
    .sort((a, b) => a.slotIndex - b.slotIndex)
    .slice(0, 11);

  for (const slot of sortedLineup) {
    const player = rosterMap.get(slot.playerId);
    if (!player || usedIds.has(player.id)) continue;
    usedIds.add(player.id);
    const assignedPosition = slot.assignedPosition;
    participants.push({
      player,
      assignedPosition,
      slotIndex: slot.slotIndex,
      enteredMinute: 0,
      exitedMinute: null,
      exitReason: null,
      yellowCardsInMatch: 0,
      isActingGoalkeeper: assignedPosition === 'GK',
    });
  }

  // Fallback jika lineup belum lengkap 11
  for (const player of roster) {
    if (participants.length >= 11) break;
    if (usedIds.has(player.id)) continue;
    usedIds.add(player.id);
    const fallbackPos: TacticalPosition =
      participants.length === 0 ? 'GK' : player.primaryPosition;
    participants.push({
      player,
      assignedPosition: fallbackPos,
      slotIndex: participants.length,
      enteredMinute: 0,
      exitedMinute: null,
      exitReason: null,
      yellowCardsInMatch: 0,
      isActingGoalkeeper: fallbackPos === 'GK',
    });
  }

  let benchAdded = 0;
  for (const benchId of benchPlayerIds) {
    if (benchAdded >= MAX_MATCHDAY_BENCH) break;
    const benchPlayer = rosterMap.get(benchId);
    if (!benchPlayer || usedIds.has(benchPlayer.id)) continue;
    usedIds.add(benchPlayer.id);
    participants.push({
      player: benchPlayer,
      assignedPosition: benchPlayer.primaryPosition,
      slotIndex: 11 + benchAdded,
      enteredMinute: -1, // belum masuk lapangan
      exitedMinute: null,
      exitReason: null,
      yellowCardsInMatch: 0,
      isActingGoalkeeper: false,
    });
    benchAdded += 1;
  }

  return {
    clubId,
    clubName,
    shortName,
    participants,
    subsUsed: 0,
  };
}

export function getActivePitchPlayersAtMinute(
  context: MatchTeamContext,
  minute: number
): ActivePitchParticipant[] {
  const m = Math.max(0, minute);
  const active = context.participants.filter(
    (p) =>
      p.enteredMinute >= 0 &&
      p.enteredMinute <= m &&
      (p.exitedMinute === null || m < p.exitedMinute)
  );
  if (active.length > 0) return active;
  return context.participants.filter(
    (p) => p.enteredMinute >= 0 && p.exitReason !== 'RED_CARD'
  );
}

export function executeControlledSubstitution(params: {
  context: MatchTeamContext;
  minute: number;
  outPlayerId: string;
  inPlayer: DynastyPlayerEntity;
  assignedPositionOverride?: TacticalPosition;
  isConcussionSub?: boolean;
}): {
  success: boolean;
  reason: string;
  usedConcussionSlot?: boolean;
  outParticipant?: ActivePitchParticipant;
  inParticipant?: ActivePitchParticipant;
} {
  const {
    context,
    minute,
    outPlayerId,
    inPlayer,
    assignedPositionOverride,
    isConcussionSub = false,
  } = params;

  if (!isConcussionSub && context.subsUsed >= MAX_MATCHDAY_SUBS) {
    return {
      success: false,
      reason: `Kuota maksimal ${MAX_MATCHDAY_SUBS} pergantian pemain sudah habis.`,
    };
  }

  const outParticipant = context.participants.find(
    (p) =>
      p.player.id === outPlayerId &&
      p.enteredMinute >= 0 &&
      p.enteredMinute <= minute &&
      p.exitedMinute === null
  );
  if (!outParticipant) {
    return {
      success: false,
      reason: 'Pemain yang akan ditarik keluar tidak sedang aktif di lapangan.',
    };
  }

  if (outParticipant.player.id === inPlayer.id) {
    return {
      success: false,
      reason: 'Pemain keluar dan masuk tidak boleh sama.',
    };
  }

  const existingIn = context.participants.find((p) => p.player.id === inPlayer.id);
  if (existingIn && existingIn.enteredMinute >= 0) {
    return {
      success: false,
      reason: `${inPlayer.name} sudah pernah masuk atau masih bermain di lapangan.`,
    };
  }

  const targetPos = assignedPositionOverride ?? outParticipant.assignedPosition;
  outParticipant.exitedMinute = minute;
  outParticipant.exitReason = isConcussionSub ? 'INJURY' : 'SUBSTITUTED';

  let inParticipant: ActivePitchParticipant;
  if (existingIn) {
    existingIn.assignedPosition = targetPos;
    existingIn.slotIndex = outParticipant.slotIndex;
    existingIn.enteredMinute = minute;
    existingIn.exitedMinute = null;
    existingIn.exitReason = null;
    existingIn.isActingGoalkeeper =
      targetPos === 'GK' || outParticipant.isActingGoalkeeper;
    inParticipant = existingIn;
  } else {
    if (!isConcussionSub && context.participants.length >= 11 + MAX_MATCHDAY_BENCH) {
      return {
        success: false,
        reason: 'Daftar peserta hari laga sudah penuh (11 inti + 9 cadangan).',
      };
    }
    inParticipant = {
      player: inPlayer,
      assignedPosition: targetPos,
      slotIndex: outParticipant.slotIndex,
      enteredMinute: minute,
      exitedMinute: null,
      exitReason: null,
      yellowCardsInMatch: 0,
      isActingGoalkeeper:
        targetPos === 'GK' || outParticipant.isActingGoalkeeper,
    };
    context.participants.push(inParticipant);
  }

  if (!isConcussionSub) {
    context.subsUsed += 1;
  }

  return {
    success: true,
    usedConcussionSlot: isConcussionSub,
    reason: isConcussionSub
      ? `Slot Gegar Otak (+1): ${inPlayer.name} masuk menggantikan ${outParticipant.player.name} pada menit ${minute}'.`
      : `${inPlayer.name} masuk menggantikan ${outParticipant.player.name} pada menit ${minute}'.`,
    outParticipant,
    inParticipant,
  };
}

export function recordCardOnActivePlayer(params: {
  context: MatchTeamContext;
  minute: number;
  playerId: string;
  cardType: 'YELLOW' | 'RED' | 'SECOND_YELLOW';
  benchCandidates?: DynastyPlayerEntity[];
}): {
  recorded: boolean;
  isSentOff: boolean;
  isSecondYellow: boolean;
  emergencyGkSub?: {
    outOutfieldId: string;
    outOutfieldName: string;
    gkInId: string;
    gkInName: string;
  };
  actingGoalkeeper?: ActivePitchParticipant;
} {
  const { context, minute, playerId, cardType, benchCandidates = [] } = params;
  const target = context.participants.find(
    (p) =>
      p.player.id === playerId &&
      p.enteredMinute >= 0 &&
      p.enteredMinute <= minute &&
      p.exitedMinute === null
  );

  if (!target) {
    return { recorded: false, isSentOff: false, isSecondYellow: false };
  }

  let isSentOff = cardType === 'RED' || cardType === 'SECOND_YELLOW';
  let isSecondYellow = cardType === 'SECOND_YELLOW';

  if (cardType === 'YELLOW') {
    target.yellowCardsInMatch += 1;
    if (target.yellowCardsInMatch >= 2) {
      isSentOff = true;
      isSecondYellow = true;
    }
  } else if (isSecondYellow) {
    target.yellowCardsInMatch = Math.max(2, target.yellowCardsInMatch + 1);
  }

  if (!isSentOff) {
    return { recorded: true, isSentOff: false, isSecondYellow: false };
  }

  target.exitedMinute = minute;
  target.exitReason = 'RED_CARD';

  const wasGk = target.assignedPosition === 'GK' || target.isActingGoalkeeper;
  if (!wasGk) {
    return { recorded: true, isSentOff: true, isSecondYellow };
  }

  target.isActingGoalkeeper = false;

  // Penanganan Kiper Darurat saat Kiper Utama Terkena Kartu Merah:
  // 1) Jika kuota pergantian < 5 dan masih ada GK murni di bangku cadangan, korbankan 1 pemain outfield
  const benchGkFromParticipants = context.participants.find(
    (p) =>
      p.enteredMinute < 0 &&
      p.player.primaryPosition === 'GK' &&
      p.player.injuryMatchesRemaining === 0 &&
      p.player.suspendedMatchesRemaining === 0
  )?.player;

  const enteredIds = new Set(
    context.participants.filter((p) => p.enteredMinute >= 0).map((p) => p.player.id)
  );
  const benchGk =
    benchGkFromParticipants ??
    benchCandidates.find(
      (b) =>
        !enteredIds.has(b.id) &&
        b.primaryPosition === 'GK' &&
        b.injuryMatchesRemaining === 0 &&
        b.suspendedMatchesRemaining === 0
    );

  const activeOutfielders = getActivePitchPlayersAtMinute(context, minute).filter(
    (p) => p.player.id !== target.player.id && p.assignedPosition !== 'GK'
  );

  if (benchGk && context.subsUsed < MAX_MATCHDAY_SUBS && activeOutfielders.length > 0) {
    // Korbankan pemain outfield berperingkat terendah agar kiper cadangan masuk ke posisi GK
    const sacrifice = [...activeOutfielders].sort(
      (a, b) => a.player.overall - b.player.overall
    )[0];
    const subOutcome = executeControlledSubstitution({
      context,
      minute,
      outPlayerId: sacrifice.player.id,
      inPlayer: benchGk,
      assignedPositionOverride: 'GK',
    });
    if (subOutcome.success && subOutcome.inParticipant) {
      subOutcome.inParticipant.isActingGoalkeeper = true;
      subOutcome.inParticipant.slotIndex = 0;
      return {
        recorded: true,
        isSentOff: true,
        isSecondYellow,
        emergencyGkSub: {
          outOutfieldId: sacrifice.player.id,
          outOutfieldName: sacrifice.player.name,
          gkInId: benchGk.id,
          gkInName: benchGk.name,
        },
        actingGoalkeeper: subOutcome.inParticipant,
      };
    }
  }

  // 2) Jika kuota habis atau tidak ada GK cadangan: promosikan outfield dengan atribut physical/goalkeeping terbaik
  if (activeOutfielders.length > 0) {
    const promoted = [...activeOutfielders].sort(
      (a, b) =>
        b.player.attributes.goalkeeping +
        b.player.attributes.physical -
        (a.player.attributes.goalkeeping + a.player.attributes.physical)
    )[0];
    promoted.assignedPosition = 'GK';
    promoted.isActingGoalkeeper = true;
    return {
      recorded: true,
      isSentOff: true,
      isSecondYellow,
      actingGoalkeeper: promoted,
    };
  }

  return { recorded: true, isSentOff: true, isSecondYellow };
}

function pickWeightedActiveParticipant(
  pool: ActivePitchParticipant[],
  weightFn: (p: ActivePitchParticipant) => number
): ActivePitchParticipant {
  if (pool.length <= 1) return pool[0];
  const weights = pool.map((p) => Math.max(0.01, weightFn(p)));
  const total = weights.reduce((sum, w) => sum + w, 0);
  if (total <= 0) return pool[0];
  let roll = Math.random() * total;
  for (let i = 0; i < pool.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return pool[i];
  }
  return pool[pool.length - 1];
}

export function resolveMatchEventActors(params: {
  attackingContext: MatchTeamContext;
  defendingContext: MatchTeamContext;
  minute: number;
  actionCategory: MatchActionCategory;
  preferredPrimaryId?: string;
  preferredSecondaryId?: string;
  preferredDefenderId?: string;
}): {
  primaryActor: ActivePitchParticipant;
  secondaryActor?: ActivePitchParticipant;
  defendingActor?: ActivePitchParticipant;
  defendingGoalkeeper: ActivePitchParticipant;
  primaryRoleLabel: string;
  secondaryRoleLabel?: string;
} {
  const {
    attackingContext,
    defendingContext,
    minute,
    actionCategory,
    preferredPrimaryId,
    preferredSecondaryId,
    preferredDefenderId,
  } = params;

  const activeAtt = getActivePitchPlayersAtMinute(attackingContext, minute);
  const activeDef = getActivePitchPlayersAtMinute(defendingContext, minute);

  const defendingGoalkeeper =
    activeDef.find((p) => p.isActingGoalkeeper || p.assignedPosition === 'GK') ??
    activeDef[0] ??
    defendingContext.participants[0];

  const attOutfield = activeAtt.filter(
    (p) => !p.isActingGoalkeeper && p.assignedPosition !== 'GK'
  );
  const attPool = attOutfield.length > 0 ? attOutfield : activeAtt;
  const defOutfield = activeDef.filter(
    (p) => !p.isActingGoalkeeper && p.assignedPosition !== 'GK'
  );
  const defPool = defOutfield.length > 0 ? defOutfield : activeDef;

  const goalRoleWeights: Record<MatchActionCategory, Partial<Record<TacticalPosition, number>>> = {
    OPEN_PLAY_GOAL: { ST: 1.0, CF: 0.92, LW: 0.68, RW: 0.68, CAM: 0.55, CM: 0.25, CDM: 0.1, LB: 0.06, RB: 0.06, LWB: 0.08, RWB: 0.08, CB: 0.04, GK: 0.001 },
    SET_PIECE_GOAL: { CB: 0.95, ST: 0.92, CF: 0.72, CDM: 0.45, CM: 0.35, CAM: 0.25, LW: 0.22, RW: 0.22, LB: 0.18, RB: 0.18, LWB: 0.18, RWB: 0.18, GK: 0.001 },
    SET_PIECE_HEADER: { CB: 1.0, ST: 0.94, CF: 0.72, CDM: 0.56, CM: 0.36, LB: 0.2, RB: 0.2, LWB: 0.2, RWB: 0.2, CAM: 0.18, LW: 0.16, RW: 0.16, GK: 0.001 },
    WING_CROSS_HEADER: { ST: 1.0, CF: 0.92, LW: 0.48, RW: 0.48, CAM: 0.42, CM: 0.25, CB: 0.22, CDM: 0.1, LB: 0.04, RB: 0.04, GK: 0.001 },
    COUNTER_ATTACK_GOAL: { LW: 1.0, RW: 1.0, ST: 0.96, CF: 0.88, CAM: 0.56, CM: 0.3, LWB: 0.24, RWB: 0.24, LB: 0.14, RB: 0.14, CDM: 0.08, CB: 0.02, GK: 0.001 },
    PENALTY_GOAL: { ST: 1.0, CF: 0.94, CAM: 0.88, LW: 0.75, RW: 0.75, CM: 0.6, CDM: 0.25, LB: 0.15, RB: 0.15, CB: 0.1, GK: 0.01 },
    PENALTY_FOUL: { CB: 1.0, LB: 0.85, RB: 0.85, CDM: 0.78, LWB: 0.65, RWB: 0.65, CM: 0.4, GK: 0.15 },
    SAVE: { ST: 1.0, CF: 0.9, LW: 0.82, RW: 0.82, CAM: 0.75, CM: 0.42, CDM: 0.15 },
    BIG_CHANCE_MISSED: { ST: 1.0, CF: 0.9, LW: 0.8, RW: 0.8, CAM: 0.68, CM: 0.35, CDM: 0.12 },
    WOODWORK: { ST: 0.95, CF: 0.9, LW: 0.82, RW: 0.82, CAM: 0.85, CM: 0.52, CDM: 0.22 },
    FOUL_OR_CARD: { CB: 0.95, CDM: 0.92, LB: 0.82, RB: 0.82, CM: 0.76, LWB: 0.65, RWB: 0.65, CAM: 0.42, LW: 0.38, RW: 0.38, ST: 0.34, CF: 0.34, GK: 0.08 },
    INTERCEPT_OR_CLEARANCE: { CB: 1.0, CDM: 0.92, LB: 0.78, RB: 0.78, LWB: 0.7, RWB: 0.7, CM: 0.52 },
  };

  const assistWeights: Partial<Record<TacticalPosition, number>> = {
    CAM: 1.0,
    LW: 0.88,
    RW: 0.88,
    CM: 0.76,
    LWB: 0.6,
    RWB: 0.6,
    LB: 0.48,
    RB: 0.48,
    CF: 0.58,
    ST: 0.34,
    CDM: 0.36,
    CB: 0.1,
    GK: 0.01,
  };

  const wingCrossAssistWeights: Partial<Record<TacticalPosition, number>> = {
    LW: 1.0,
    RW: 1.0,
    LWB: 0.92,
    RWB: 0.92,
    LB: 0.84,
    RB: 0.84,
    CAM: 0.36,
    CM: 0.28,
    CF: 0.18,
    ST: 0.1,
    CDM: 0.1,
    CB: 0.03,
    GK: 0.001,
  };

  let primaryActor: ActivePitchParticipant;
  let secondaryActor: ActivePitchParticipant | undefined;
  let defendingActor: ActivePitchParticipant | undefined;

  if (actionCategory === 'SAVE') {
    primaryActor = defendingGoalkeeper;
    const preferredShooter = preferredSecondaryId
      ? attPool.find((p) => p.player.id === preferredSecondaryId)
      : undefined;
    secondaryActor =
      preferredShooter ??
      pickWeightedActiveParticipant(attPool, (p) => {
        const w = goalRoleWeights.SAVE[p.assignedPosition] ?? 0.25;
        return (
          w *
          getPositionFitMultiplier(p.player, p.assignedPosition) *
          (p.player.overall / 75) *
          (0.65 + p.player.attributes.shooting / 200)
        );
      });
    defendingActor = defendingGoalkeeper;
  } else if (actionCategory === 'INTERCEPT_OR_CLEARANCE' || actionCategory === 'FOUL_OR_CARD' || actionCategory === 'PENALTY_FOUL') {
    const preferredDef = preferredPrimaryId
      ? activeDef.find((p) => p.player.id === preferredPrimaryId)
      : undefined;
    const weights = goalRoleWeights[actionCategory];
    primaryActor =
      preferredDef ??
      pickWeightedActiveParticipant(defPool, (p) => {
        const w = weights[p.assignedPosition] ?? 0.25;
        return (
          w *
          getPositionFitMultiplier(p.player, p.assignedPosition) *
          (0.65 + p.player.attributes.defending / 200)
        );
      });
    const preferredAtt = preferredSecondaryId
      ? attPool.find((p) => p.player.id === preferredSecondaryId && p.player.id !== primaryActor.player.id)
      : undefined;
    secondaryActor =
      preferredAtt ??
      pickWeightedActiveParticipant(
        attPool.filter((p) => p.player.id !== primaryActor.player.id),
        (p) => goalRoleWeights.BIG_CHANCE_MISSED[p.assignedPosition] ?? 0.35
      );
    defendingActor = primaryActor;
  } else {
    const preferredScorer = preferredPrimaryId
      ? activeAtt.find((p) => p.player.id === preferredPrimaryId)
      : undefined;
    const weights = goalRoleWeights[actionCategory];
    primaryActor =
      preferredScorer ??
      pickWeightedActiveParticipant(attPool, (p) => {
        const w = weights[p.assignedPosition] ?? 0.2;
        const attrBoost =
          actionCategory === 'SET_PIECE_HEADER' || actionCategory === 'WING_CROSS_HEADER' || actionCategory === 'SET_PIECE_GOAL'
            ? 0.55 + (p.player.attributes.heading / 100) * 0.95
            : actionCategory === 'COUNTER_ATTACK_GOAL'
              ? 0.55 + ((p.player.attributes.pace + p.player.attributes.shooting) / 200) * 0.85
              : 0.6 + (p.player.attributes.shooting / 100) * 0.75;
        return w * getPositionFitMultiplier(p.player, p.assignedPosition) * (p.player.overall / 75) * attrBoost;
      });

    const eligibleAssistPool = attPool.filter(
      (p) => p.player.id !== primaryActor.player.id
    );
    if (eligibleAssistPool.length > 0) {
      const preferredAssist =
        preferredSecondaryId && preferredSecondaryId !== primaryActor.player.id
          ? eligibleAssistPool.find((p) => p.player.id === preferredSecondaryId)
          : undefined;
      if (preferredAssist) {
        secondaryActor = preferredAssist;
      } else if (actionCategory !== 'BIG_CHANCE_MISSED' && actionCategory !== 'WOODWORK') {
        const activeAssistMap =
          actionCategory === 'WING_CROSS_HEADER' ? wingCrossAssistWeights : assistWeights;
        secondaryActor = pickWeightedActiveParticipant(eligibleAssistPool, (p) => {
          const w = activeAssistMap[p.assignedPosition] ?? 0.25;
          const creatorBoost =
            actionCategory === 'WING_CROSS_HEADER'
              ? 0.55 + ((p.player.attributes.passing + p.player.attributes.pace) / 200) * 0.85
              : 0.55 + ((p.player.attributes.passing + p.player.attributes.vision) / 200) * 0.85;
          return w * getPositionFitMultiplier(p.player, p.assignedPosition) * creatorBoost;
        });
      }
    }

    const preferredDef = preferredDefenderId
      ? activeDef.find((p) => p.player.id === preferredDefenderId)
      : undefined;
    defendingActor =
      preferredDef ??
      pickWeightedActiveParticipant(defPool, (p) => {
        const w = goalRoleWeights.INTERCEPT_OR_CLEARANCE[p.assignedPosition] ?? 0.25;
        return w;
      });
  }

  // Jaminan mutlak: bebas self-assist
  if (secondaryActor && secondaryActor.player.id === primaryActor.player.id) {
    secondaryActor = undefined;
  }

  return {
    primaryActor,
    secondaryActor,
    defendingActor,
    defendingGoalkeeper,
    primaryRoleLabel: getIndonesianPositionLabel(primaryActor.assignedPosition),
    secondaryRoleLabel: secondaryActor
      ? getIndonesianPositionLabel(secondaryActor.assignedPosition)
      : undefined,
  };
}

function toDynastyPlayerEntityFromEnginePlayer(p: Player): DynastyPlayerEntity {
  const rawPos = (p.primaryPosition ?? p.primaryPos ?? 'CM') as TacticalPosition;
  const secondaryPositions: TacticalPosition[] =
    p.secondaryPositions && p.secondaryPositions.length > 0
      ? (p.secondaryPositions as TacticalPosition[])
      : p.secondaryPos
        ? [p.secondaryPos as TacticalPosition]
        : [];
  const baseOvr = p.overall ?? p.baseOvr ?? 72;
  const isGk = rawPos === 'GK';
  return {
    id: p.id,
    name: p.name,
    age: p.age ?? 25,
    shirtNumber: p.shirtNumber ?? 10,
    primaryPosition: rawPos,
    secondaryPositions,
    attributes: {
      pace: p.pace ?? baseOvr,
      shooting: p.shooting ?? (isGk ? 25 : baseOvr - 4),
      passing: p.passing ?? baseOvr - 2,
      dribbling: p.dribbling ?? (isGk ? 30 : baseOvr - 3),
      defending: p.defending ?? (isGk ? 25 : baseOvr - 8),
      physical: p.physical ?? baseOvr,
      vision: p.vision ?? baseOvr - 3,
      heading: p.heading ?? baseOvr - 5,
      goalkeeping: p.goalkeeping ?? (isGk ? baseOvr : 18),
    },
    overall: baseOvr,
    potential: p.potential ?? Math.max(baseOvr, 80),
    stamina: clamp(p.stamina ?? 90, 0, 100),
    injuryMatchesRemaining: p.injuryMatchesRemaining ?? p.injuredMatchesRemaining ?? p.injuryWeeks ?? 0,
    yellowCardsAccumulated: p.yellowCardsAccumulated ?? p.yellowCards ?? 0,
    suspendedMatchesRemaining: p.suspendedMatchesRemaining ?? p.suspendedWeeks ?? 0,
    seasonStats: {
      appearances: p.seasonAppearances ?? p.seasonApps ?? 0,
      goals: p.seasonGoals ?? 0,
      assists: p.seasonAssists ?? 0,
      cleanSheets: p.seasonCleanSheets ?? 0,
      averageRating: p.seasonAvgRating ?? 6.5,
    },
    contract: p.contract ?? {
      annualSalary: 2.5,
      yearsRemaining: 2,
      contractType: 'STANDARD',
      yearsWithClub: 1,
      hasTeamOption: false,
      isTwoWay: false,
      twoWayCallUpsUsed: 0,
    },
    traits: p.traits ? p.traits.map((t) => ({ ...t })) : [],
  };
}

function buildMatchTeamContextFromEvaluated(
  club: ClubSetup,
  evaluatedXI: EvaluatedPlayerSlot[]
): MatchTeamContext {
  const starterPlayers = evaluatedXI.map((s) => toDynastyPlayerEntityFromEnginePlayer(s.player));
  const benchPlayers = (club.bench ?? []).map((p) => toDynastyPlayerEntityFromEnginePlayer(p));
  const roster = [...starterPlayers, ...benchPlayers];
  const startingLineup: LineupSlotAssignment[] = evaluatedXI.map((s) => ({
    slotIndex: s.slotIndex,
    assignedPosition: s.assignedPos as TacticalPosition,
    playerId: s.player.id,
  }));
  return createMatchTeamContext({
    clubId: club.id,
    clubName: club.name,
    shortName: club.shortName,
    startingLineup,
    roster,
    benchPlayerIds: benchPlayers.slice(0, MAX_MATCHDAY_BENCH).map((b) => b.id),
  });
}

// ============================================================================
// MID-MATCH INTERVENTION & REMAINING-MINUTES RESIMULATION ENGINE
// ============================================================================

export interface TacticalInterventionPayload {
  currentMinute: number; // Menit saat user menekan jeda (1 - 89)
  newFormation?: string; // Misal: "4-3-3", "5-3-2", "4-2-3-1"
  newPhilosophy?: string; // Misal: "Gegenpressing", "Park the Bus", "Counter-Attack"
  substitutions: Array<{
    playerOutId: string;
    playerInId: string;
    assignedPosition?: TacticalPosition;
  }>;
  positionSwaps?: Array<{
    playerId: string;
    newPosition: TacticalPosition;
  }>;
}

export interface LiveMatchTimelineEvent {
  id: string;
  minute: number;
  stoppageExtraMinute?: number;
  displayMinuteLabel?: string;
  side: 'HOME' | 'AWAY';
  type:
    | 'GOAL'
    | 'GOAL_SET_PIECE'
    | 'SHOT_SAVED'
    | 'SHOT_OFF_TARGET'
    | 'YELLOW_CARD'
    | 'RED_CARD'
    | 'SUBSTITUTION'
    | 'TACTICAL_SHIFT'
    | 'HALF_TIME'
    | 'FULL_TIME';
  primaryPlayerId?: string;
  primaryPlayerName?: string;
  secondaryPlayerId?: string;
  secondaryPlayerName?: string;
  commentaryText: string;
  homeScoreAfter: number;
  awayScoreAfter: number;
}

export interface FrozenMatchStateSnapshot {
  frozenMinute: number;
  homeScore: number;
  awayScore: number;
  preservedEvents: LiveMatchTimelineEvent[];
  homeTeamContext: MatchTeamContext;
  awayTeamContext: MatchTeamContext;
  homeFormation: string;
  awayFormation: string;
  homePhilosophy: string;
  awayPhilosophy: string;
  stoppageTimeSecondHalf: number; // 2 - 6 menit tambahan
  randomSeed: number;
}

function cloneMatchTeamContext(team: MatchTeamContext): MatchTeamContext {
  return {
    ...team,
    participants: team.participants.map((pt) => ({ ...pt })),
  };
}

function createSeededSegmentRng(seed: number): () => number {
  let state = (Math.floor(seed) || 1) >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * 1. MEMBEKUKAN STATUS PERTANDINGAN PADA MENIT INTERVENSI (1' s.d. M)
 */
export function freezeMatchSnapshotAtMinute(params: {
  allCurrentEvents: LiveMatchTimelineEvent[];
  currentMinute: number;
  homeTeamContext: MatchTeamContext;
  awayTeamContext: MatchTeamContext;
  homeFormation: string;
  awayFormation: string;
  homePhilosophy: string;
  awayPhilosophy: string;
  stoppageTimeSecondHalf: number;
  randomSeed: number;
}): FrozenMatchStateSnapshot {
  const {
    allCurrentEvents,
    currentMinute,
    homeTeamContext,
    awayTeamContext,
    homeFormation,
    awayFormation,
    homePhilosophy,
    awayPhilosophy,
    stoppageTimeSecondHalf,
    randomSeed,
  } = params;

  const clampedMinute = clamp(Math.round(currentMinute), 1, 89);

  const preservedEvents = allCurrentEvents.filter(
    (ev) => ev.minute <= clampedMinute && ev.type !== 'FULL_TIME'
  );

  const lastEvent = preservedEvents[preservedEvents.length - 1];
  const homeScore = lastEvent ? lastEvent.homeScoreAfter : 0;
  const awayScore = lastEvent ? lastEvent.awayScoreAfter : 0;

  const yellowCountByPlayerId = new Map<string, number>();
  for (const ev of preservedEvents) {
    if (ev.type === 'YELLOW_CARD' && ev.primaryPlayerId) {
      yellowCountByPlayerId.set(
        ev.primaryPlayerId,
        (yellowCountByPlayerId.get(ev.primaryPlayerId) ?? 0) + 1
      );
    }
  }

  // Kembalikan status peserta tim tepat ke kondisi pada menit M
  const rewindTeamContext = (team: MatchTeamContext): MatchTeamContext => {
    const rewoundParticipants = team.participants.map((pt) => {
      const enteredBeforeOrAtM =
        pt.enteredMinute >= 0 && pt.enteredMinute <= clampedMinute;
      const exitedAfterM =
        pt.exitedMinute !== null && pt.exitedMinute > clampedMinute;
      return {
        ...pt,
        enteredMinute: enteredBeforeOrAtM ? pt.enteredMinute : -1,
        exitedMinute: exitedAfterM ? null : pt.exitedMinute,
        exitReason: exitedAfterM ? null : pt.exitReason,
        yellowCardsInMatch: enteredBeforeOrAtM
          ? yellowCountByPlayerId.get(pt.player.id) ?? 0
          : 0,
      };
    });

    const hasActiveGk = rewoundParticipants.some(
      (pt) =>
        pt.enteredMinute >= 0 &&
        pt.enteredMinute <= clampedMinute &&
        pt.exitedMinute === null &&
        (pt.isActingGoalkeeper || pt.assignedPosition === 'GK')
    );
    if (!hasActiveGk) {
      const fallbackKeeper = rewoundParticipants.find(
        (pt) =>
          pt.enteredMinute >= 0 &&
          pt.enteredMinute <= clampedMinute &&
          pt.exitedMinute === null
      );
      if (fallbackKeeper) fallbackKeeper.isActingGoalkeeper = true;
    }

    return {
      ...team,
      subsUsed: rewoundParticipants.filter(
        (pt) => pt.enteredMinute > 0 && pt.enteredMinute <= clampedMinute
      ).length,
      participants: rewoundParticipants,
    };
  };

  return {
    frozenMinute: clampedMinute,
    homeScore,
    awayScore,
    preservedEvents,
    homeTeamContext: rewindTeamContext(homeTeamContext),
    awayTeamContext: rewindTeamContext(awayTeamContext),
    homeFormation,
    awayFormation,
    homePhilosophy,
    awayPhilosophy,
    stoppageTimeSecondHalf: clamp(Math.round(stoppageTimeSecondHalf), 2, 6),
    randomSeed,
  };
}

/**
 * 2. MENGHITUNG STAMINA REAL-TIME PEMAIN AKTIF PADA MENIT TERTENTU
 */
export function computeEffectiveInMatchStamina(params: {
  baseStamina: number;
  age: number;
  enteredMinute: number;
  currentMinute: number;
  philosophy: string;
  position?: string;
  weather?: string;
  traitStaminaMult?: number;
}): number {
  const {
    baseStamina,
    age,
    enteredMinute,
    currentMinute,
    philosophy,
    position,
    weather,
    traitStaminaMult = 1.0,
  } = params;
  const minutesPlayed = Math.max(0, currentMinute - Math.max(0, enteredMinute));
  if (minutesPlayed <= 0) {
    return Math.max(15, Math.min(100, Math.round(baseStamina)));
  }

  const highIntensityTactics = [
    'Gegenpressing',
    'High-Line Offside',
    'High Line & Offside Trap',
    'Total Football',
  ];
  const lowTempoTactics = ['Park the Bus', 'Catenaccio'];

  // Skala selaras dengan beban 90 menit aktual (Balanced CM ≈ 18, Gegenpress CM ≈ 22, GK ≈ 7)
  let baseDrain90 = 16.5;
  if (highIntensityTactics.includes(philosophy)) baseDrain90 = 19.5;
  else if (lowTempoTactics.includes(philosophy)) baseDrain90 = 14.5;

  const posFactor = getPositionExertionFactor(position);
  const ageFactor =
    age >= 33 ? 1.24 : age >= 30 ? 1.12 : age <= 22 ? 0.92 : 1.0;
  const weatherFactor =
    weather === 'HUMID_WARM' ? (age >= 32 ? 1.18 : 1.14) : 1.0;
  const startingStrain = computeStartingFatigueStrainFactor(baseStamina);

  // Kelelahan ekstra menit 65+ untuk pemain veteran
  const lateAgeMultiplier =
    currentMinute >= 65 && age >= 31 ? (age >= 34 ? 1.22 : 1.12) : 1.0;

  const drainPerMinute =
    (baseDrain90 / 90) *
    posFactor *
    ageFactor *
    weatherFactor *
    startingStrain *
    lateAgeMultiplier *
    clamp(traitStaminaMult, 0.75, 1.35);

  const remaining = baseStamina - minutesPlayed * drainPerMinute;
  return Math.max(15, Math.min(100, Math.round(remaining)));
}

function getPhilosophyAttackDefenseBias(philosophy: string): {
  attackMult: number;
  defenseMult: number;
} {
  switch (philosophy) {
    case 'Gegenpressing':
    case 'Total Football':
      return { attackMult: 1.16, defenseMult: 0.94 };
    case 'Counter-Attack':
      return { attackMult: 1.06, defenseMult: 1.08 };
    case 'Park the Bus':
    case 'Catenaccio':
      return { attackMult: 0.8, defenseMult: 1.22 };
    case 'Wing Play':
    case 'Overload Midfield':
      return { attackMult: 1.1, defenseMult: 0.98 };
    case 'Tiki-Taka':
      return { attackMult: 1.08, defenseMult: 1.06 };
    default:
      return { attackMult: 1.0, defenseMult: 1.0 };
  }
}

function getFormationAttackDefenseBias(formation: string): {
  attackMult: number;
  defenseMult: number;
} {
  const f = formation.toLowerCase();
  if (f.startsWith('5-')) return { attackMult: 0.86, defenseMult: 1.16 };
  if (f.startsWith('3-4-3') || f.startsWith('4-2-4'))
    return { attackMult: 1.16, defenseMult: 0.9 };
  if (f.startsWith('4-3-3') || f.startsWith('3-4-2-1'))
    return { attackMult: 1.08, defenseMult: 0.98 };
  if (f.startsWith('4-5-1') || f.startsWith('4-1-4-1'))
    return { attackMult: 0.95, defenseMult: 1.08 };
  return { attackMult: 1.0, defenseMult: 1.0 };
}

function computeTeamSegmentStrength(
  team: MatchTeamContext,
  minute: number,
  philosophy: string
): number {
  const active = getActivePitchPlayersAtMinute(team, minute);
  if (active.length === 0) return 68;
  const total = active.reduce((sum, pt) => {
    const liveStamina = computeEffectiveInMatchStamina({
      baseStamina: pt.player.stamina,
      age: pt.player.age,
      enteredMinute: pt.enteredMinute,
      currentMinute: minute,
      philosophy,
      position: pt.assignedPosition,
    });
    const staminaFactor = computeStaminaPerformanceMultiplier(liveStamina);
    // Bonus kebugaran kaki segar (+5% efektivitas pressing di menit 70+) bagi pemain pengganti babak kedua
    const freshSubPressingBonus =
      minute >= 70 && pt.enteredMinute >= 45 ? 1.05 : 1.0;
    const fitMult = getPositionFitMultiplier(pt.player, pt.assignedPosition);
    return sum + pt.player.overall * staminaFactor * freshSubPressingBonus * fitMult;
  }, 0);
  // Penalti kekurangan pemain akibat kartu merah
  const manPenalty = Math.max(0.65, active.length / 11);
  return (total / active.length) * manPenalty;
}

export function simulateMatchSegment(segmentConfig: {
  startMinute: number;
  endMinute: number;
  initialHomeScore: number;
  initialAwayScore: number;
  homeTeam: MatchTeamContext;
  awayTeam: MatchTeamContext;
  homeFormation: string;
  awayFormation: string;
  homePhilosophy: string;
  awayPhilosophy: string;
  seed: number;
}): LiveMatchTimelineEvent[] {
  return simulateDefaultRemainingSegment(segmentConfig);
}

function simulateDefaultRemainingSegment(segmentConfig: {
  startMinute: number;
  endMinute: number;
  initialHomeScore: number;
  initialAwayScore: number;
  homeTeam: MatchTeamContext;
  awayTeam: MatchTeamContext;
  homeFormation: string;
  awayFormation: string;
  homePhilosophy: string;
  awayPhilosophy: string;
  seed: number;
}): LiveMatchTimelineEvent[] {
  const {
    startMinute,
    endMinute,
    initialHomeScore,
    initialAwayScore,
    homeTeam,
    awayTeam,
    homeFormation,
    awayFormation,
    homePhilosophy,
    awayPhilosophy,
    seed,
  } = segmentConfig;

  const rng = createSeededSegmentRng(seed);
  const events: LiveMatchTimelineEvent[] = [];
  let homeScore = initialHomeScore;
  let awayScore = initialAwayScore;

  const homePhilBias = getPhilosophyAttackDefenseBias(homePhilosophy);
  const awayPhilBias = getPhilosophyAttackDefenseBias(awayPhilosophy);
  const homeFormBias = getFormationAttackDefenseBias(homeFormation);
  const awayFormBias = getFormationAttackDefenseBias(awayFormation);
  let segMomentum = createInitialMatchMomentumState(70);

  for (let min = startMinute; min <= endMinute; min++) {
    const homeStr = computeTeamSegmentStrength(homeTeam, min, homePhilosophy);
    const awayStr = computeTeamSegmentStrength(awayTeam, min, awayPhilosophy);
    const momMult = getLiveMomentumXgMultiplier(segMomentum);

    const homeAttackEdge =
      (homeStr / Math.max(40, awayStr)) *
      homePhilBias.attackMult *
      homeFormBias.attackMult *
      momMult.userXgMultiplier *
      (1 / (awayPhilBias.defenseMult * awayFormBias.defenseMult));
    const awayAttackEdge =
      (awayStr / Math.max(40, homeStr)) *
      awayPhilBias.attackMult *
      awayFormBias.attackMult *
      momMult.opponentXgMultiplier *
      (1 / (homePhilBias.defenseMult * homeFormBias.defenseMult));

    // Intensitas peluang meningkat tipis di menit krusial
    const lateDramaMult = min >= 78 ? 1.18 : 1.0;
    const eventChance = clamp(
      0.135 * ((homeAttackEdge + awayAttackEdge) / 2) * lateDramaMult,
      0.08,
      0.24
    );

    if (rng() > eventChance) continue;

    const homeShare = homeAttackEdge / Math.max(0.01, homeAttackEdge + awayAttackEdge);
    const isHomeSide = rng() < homeShare;
    const side: 'HOME' | 'AWAY' = isHomeSide ? 'HOME' : 'AWAY';
    const attTeam = isHomeSide ? homeTeam : awayTeam;
    const defTeam = isHomeSide ? awayTeam : homeTeam;
    const attEdge = isHomeSide ? homeAttackEdge : awayAttackEdge;
    const actionRoll = rng();

    if (actionRoll < clamp(0.145 * attEdge, 0.08, 0.24)) {
      const isSetPiece = rng() < 0.24;
      const actionCategory: MatchActionCategory = isSetPiece
        ? 'SET_PIECE_HEADER'
        : rng() < 0.28
          ? 'WING_CROSS_HEADER'
          : 'OPEN_PLAY_GOAL';
      const actors = resolveMatchEventActors({
        attackingContext: attTeam,
        defendingContext: defTeam,
        minute: min,
        actionCategory,
      });
      const scorer = actors.primaryActor;
      const assister =
        actors.secondaryActor && actors.secondaryActor.player.id !== scorer.player.id
          ? actors.secondaryActor
          : undefined;
      const gk = actors.defendingGoalkeeper;

      const preGoalUser = homeScore;
      const preGoalOpp = awayScore;
      if (isHomeSide) homeScore += 1;
      else awayScore += 1;

      const scorerRole =
        POSITION_INDONESIAN_LABELS[scorer.assignedPosition] ?? 'pemain';
      const assisterClause = assister
        ? ` memanfaatkan umpan ${assister.player.name} (${POSITION_INDONESIAN_LABELS[assister.assignedPosition] ?? 'pemain'})`
        : '';
      const goalPrefix = isSetPiece ? 'GOL BOLA MATI!' : 'GOL!';
      const goalVarSync = resolveGoalAttemptWithVarSync({
        minute: min,
        isUserTeamGoal: isHomeSide,
        goalEventType: isSetPiece ? 'GOAL_SET_PIECE' : 'GOAL_OPEN_PLAY',
        userTeamName: homeTeam.clubName,
        opponentTeamName: awayTeam.clubName,
        scorerName: scorer.player.name,
        assisterName: assister?.player.name,
        currentUserGoals: preGoalUser,
        currentOpponentGoals: preGoalOpp,
        momentumState: segMomentum,
        triggerVarCheck: false,
        varRandomRoll: 1,
      });
      segMomentum = goalVarSync.finalMomentumState;

      events.push({
        id: `seg_goal_${side}_${min}_${scorer.player.id}_${Math.floor(rng() * 1000)}`,
        minute: min,
        side,
        type: isSetPiece ? 'GOAL_SET_PIECE' : 'GOAL',
        primaryPlayerId: scorer.player.id,
        primaryPlayerName: scorer.player.name,
        secondaryPlayerId: assister?.player.id,
        secondaryPlayerName: assister?.player.name,
        commentaryText: `${min}' ${goalPrefix} ${scorer.player.name} (${scorerRole}) membawa ${attTeam.clubName} menaklukkan ${gk.player.name} (kiper)${assisterClause}. Skor kini ${homeScore}-${awayScore}.`,
        homeScoreAfter: homeScore,
        awayScoreAfter: awayScore,
      });
    } else if (actionRoll < 0.56) {
      const actors = resolveMatchEventActors({
        attackingContext: attTeam,
        defendingContext: defTeam,
        minute: min,
        actionCategory: 'SAVE',
      });
      const shooter = actors.primaryActor;
      const gk = actors.defendingGoalkeeper;
      const shooterRole =
        POSITION_INDONESIAN_LABELS[shooter.assignedPosition] ?? 'pemain';
      const saveMomGen = generateLiveCommentaryEvent({
        minute: min,
        eventType: 'KEEPER_SAVE',
        isUserTeamAction: !isHomeSide,
        teamName: homeTeam.clubName,
        opponentName: awayTeam.clubName,
        primaryPlayerName: gk.player.name,
        secondaryPlayerName: shooter.player.name,
        scoreText: `${homeScore}-${awayScore}`,
        momentumState: segMomentum,
      });
      segMomentum = saveMomGen.nextMomentumState;
      events.push({
        id: `seg_save_${side}_${min}_${shooter.player.id}_${Math.floor(rng() * 1000)}`,
        minute: min,
        side,
        type: 'SHOT_SAVED',
        primaryPlayerId: shooter.player.id,
        primaryPlayerName: shooter.player.name,
        secondaryPlayerId: gk.player.id,
        secondaryPlayerName: gk.player.name,
        commentaryText: `${min}' Peluang emas ${attTeam.clubName}! Sepakan ${shooter.player.name} (${shooterRole}) berhasil ditepis ${gk.player.name} (kiper) ${defTeam.clubName}.`,
        homeScoreAfter: homeScore,
        awayScoreAfter: awayScore,
      });
    } else if (actionRoll < 0.8) {
      const actors = resolveMatchEventActors({
        attackingContext: attTeam,
        defendingContext: defTeam,
        minute: min,
        actionCategory: 'BIG_CHANCE_MISSED',
      });
      const shooter = actors.primaryActor;
      const shooterRole =
        POSITION_INDONESIAN_LABELS[shooter.assignedPosition] ?? 'pemain';
      const missMomGen = generateLiveCommentaryEvent({
        minute: min,
        eventType: 'BIG_CHANCE_MISSED',
        isUserTeamAction: isHomeSide,
        teamName: homeTeam.clubName,
        opponentName: awayTeam.clubName,
        primaryPlayerName: shooter.player.name,
        scoreText: `${homeScore}-${awayScore}`,
        momentumState: segMomentum,
      });
      segMomentum = missMomGen.nextMomentumState;
      events.push({
        id: `seg_miss_${side}_${min}_${shooter.player.id}_${Math.floor(rng() * 1000)}`,
        minute: min,
        side,
        type: 'SHOT_OFF_TARGET',
        primaryPlayerId: shooter.player.id,
        primaryPlayerName: shooter.player.name,
        commentaryText: `${min}' Tembakan ${shooter.player.name} (${shooterRole}) untuk ${attTeam.clubName} masih melenceng dari sasaran gawang ${defTeam.clubName}.`,
        homeScoreAfter: homeScore,
        awayScoreAfter: awayScore,
      });
    } else {
      const actors = resolveMatchEventActors({
        attackingContext: attTeam,
        defendingContext: defTeam,
        minute: min,
        actionCategory: 'FOUL_OR_CARD',
      });
      const offender = actors.primaryActor;
      const isDirectRed = rng() < 0.08;
      const cardRes = recordCardOnActivePlayer({
        context: attTeam,
        minute: min,
        playerId: offender.player.id,
        cardType: isDirectRed ? 'RED' : 'YELLOW',
      });
      if (!cardRes.recorded) continue;
      const cardMomGen = generateLiveCommentaryEvent({
        minute: min,
        eventType: 'FOUL_CARD_VAR',
        isUserTeamAction: isHomeSide,
        teamName: homeTeam.clubName,
        opponentName: awayTeam.clubName,
        primaryPlayerName: offender.player.name,
        scoreText: `${homeScore}-${awayScore}`,
        momentumState: segMomentum,
        preferredTemplateIds: cardRes.isSentOff
          ? ['CMT_084']
          : ['CMT_081', 'CMT_082', 'CMT_083'],
      });
      segMomentum = cardMomGen.nextMomentumState;
      const roleLabel =
        POSITION_INDONESIAN_LABELS[offender.assignedPosition] ?? 'pemain';
      events.push({
        id: `seg_card_${side}_${min}_${offender.player.id}_${Math.floor(rng() * 1000)}`,
        minute: min,
        side,
        type: cardRes.isSentOff ? 'RED_CARD' : 'YELLOW_CARD',
        primaryPlayerId: offender.player.id,
        primaryPlayerName: offender.player.name,
        commentaryText: cardRes.isSentOff
          ? cardRes.isSecondYellow
            ? `${min}' KARTU KUNING KEDUA! ${offender.player.name} (${roleLabel}) dari ${attTeam.clubName} diusir keluar lapangan.`
            : `${min}' KARTU MERAH LANGSUNG! ${offender.player.name} (${roleLabel}) dari ${attTeam.clubName} harus meninggalkan pertandingan.`
          : `${min}' Kartu kuning untuk ${offender.player.name} (${roleLabel}) dari ${attTeam.clubName} akibat pelanggaran keras.`,
        homeScoreAfter: homeScore,
        awayScoreAfter: awayScore,
      });
    }
  }

  events.push({
    id: `seg_ft_${endMinute}_${Math.floor(rng() * 1000)}`,
    minute: endMinute,
    side: 'HOME',
    type: 'FULL_TIME',
    commentaryText: `${endMinute}' Peluit panjang berbunyi! ${homeTeam.clubName} ${homeScore}-${awayScore} ${awayTeam.clubName}.`,
    homeScoreAfter: homeScore,
    awayScoreAfter: awayScore,
  });

  return events;
}

/**
 * 3. MENJALANKAN INTERVENSI MANAJER & MENSIMULASIKAN ULANG SISA MENIT (M+1 s.d. 90+')
 */
export function resimulateRemainingMatchSegment(params: {
  snapshot: FrozenMatchStateSnapshot;
  userSide: 'HOME' | 'AWAY';
  intervention: TacticalInterventionPayload;
  aiCoachTacticalRating: number;
  availableBenchPool?: DynastyPlayerEntity[];
  simulateSegmentFn?: (segmentConfig: {
    startMinute: number;
    endMinute: number;
    initialHomeScore: number;
    initialAwayScore: number;
    homeTeam: MatchTeamContext;
    awayTeam: MatchTeamContext;
    homeFormation: string;
    awayFormation: string;
    homePhilosophy: string;
    awayPhilosophy: string;
    seed: number;
  }) => LiveMatchTimelineEvent[];
}): {
  updatedEvents: LiveMatchTimelineEvent[];
  updatedHomeTeam: MatchTeamContext;
  updatedAwayTeam: MatchTeamContext;
  activeHomeFormation: string;
  activeAwayFormation: string;
  activeHomePhilosophy: string;
  activeAwayPhilosophy: string;
  appliedNotices: string[];
} {
  const {
    snapshot,
    userSide,
    intervention,
    aiCoachTacticalRating,
    availableBenchPool = [],
    simulateSegmentFn = simulateDefaultRemainingSegment,
  } = params;

  const m = snapshot.frozenMinute;
  const appliedNotices: string[] = [];
  const interventionEvents: LiveMatchTimelineEvent[] = [];

  // Kloning konteks agar snapshot asli tetap utuh (tidak termutasi in-place)
  const homeTeam = cloneMatchTeamContext(snapshot.homeTeamContext);
  const awayTeam = cloneMatchTeamContext(snapshot.awayTeamContext);
  const userTeam = userSide === 'HOME' ? homeTeam : awayTeam;
  const aiTeam = userSide === 'HOME' ? awayTeam : homeTeam;

  let activeHomeFormation = snapshot.homeFormation;
  let activeAwayFormation = snapshot.awayFormation;
  let activeHomePhilosophy = snapshot.homePhilosophy;
  let activeAwayPhilosophy = snapshot.awayPhilosophy;

  const currentHomeScore = snapshot.homeScore;
  const currentAwayScore = snapshot.awayScore;

  // A. Terapkan Pergantian Pemain User (maksimal total 5 subs)
  for (const sub of intervention.substitutions) {
    const inPlayer =
      userTeam.participants.find((pt) => pt.player.id === sub.playerInId)?.player ??
      availableBenchPool.find((p) => p.id === sub.playerInId);
    if (!inPlayer) continue;

    const res = executeControlledSubstitution({
      context: userTeam,
      minute: m,
      outPlayerId: sub.playerOutId,
      inPlayer,
      assignedPositionOverride: sub.assignedPosition,
    });

    if (res.success && res.outParticipant && res.inParticipant) {
      const pOut = res.outParticipant;
      const pIn = res.inParticipant;
      const posLabel =
        POSITION_INDONESIAN_LABELS[pIn.assignedPosition] ?? 'pemain';
      const msg = `${m}' Pergantian pemain ${userTeam.clubName}: ${pIn.player.name} (${posLabel}) masuk menggantikan ${pOut.player.name}.`;
      appliedNotices.push(msg);
      interventionEvents.push({
        id: `sub_${userSide}_${m}_${pIn.player.id}`,
        minute: m,
        side: userSide,
        type: 'SUBSTITUTION',
        primaryPlayerId: pIn.player.id,
        primaryPlayerName: pIn.player.name,
        secondaryPlayerId: pOut.player.id,
        secondaryPlayerName: pOut.player.name,
        commentaryText: msg,
        homeScoreAfter: currentHomeScore,
        awayScoreAfter: currentAwayScore,
      });
    }
  }

  // B. Terapkan Pertukaran Posisi Antar-Pemain Aktif di Lapangan
  if (intervention.positionSwaps) {
    const activeNow = getActivePitchPlayersAtMinute(userTeam, m);
    for (const swap of intervention.positionSwaps) {
      const target = activeNow.find((pt) => pt.player.id === swap.playerId);
      if (target && !target.isActingGoalkeeper && swap.newPosition !== 'GK') {
        target.assignedPosition = swap.newPosition;
      }
    }
  }

  // C. Terapkan Perubahan Formasi & Filosofi User
  const prevUserFormation =
    userSide === 'HOME' ? activeHomeFormation : activeAwayFormation;
  const prevUserPhilosophy =
    userSide === 'HOME' ? activeHomePhilosophy : activeAwayPhilosophy;

  const nextUserFormation = intervention.newFormation ?? prevUserFormation;
  const nextUserPhilosophy = intervention.newPhilosophy ?? prevUserPhilosophy;

  if (userSide === 'HOME') {
    activeHomeFormation = nextUserFormation;
    activeHomePhilosophy = nextUserPhilosophy;
  } else {
    activeAwayFormation = nextUserFormation;
    activeAwayPhilosophy = nextUserPhilosophy;
  }

  if (
    nextUserFormation !== prevUserFormation ||
    nextUserPhilosophy !== prevUserPhilosophy
  ) {
    const shiftMsg = `${m}' Perubahan taktik ${userTeam.clubName}: Beralih ke formasi ${nextUserFormation} dengan gaya ${nextUserPhilosophy}.`;
    appliedNotices.push(shiftMsg);
    interventionEvents.push({
      id: `tactic_${userSide}_${m}_${Date.now()}`,
      minute: m,
      side: userSide,
      type: 'TACTICAL_SHIFT',
      commentaryText: shiftMsg,
      homeScoreAfter: currentHomeScore,
      awayScoreAfter: currentAwayScore,
    });
  }

  // D. Respons Taktis Pelatih AI (jika rating taktis memadai & menit >= 55)
  const aiScore = userSide === 'HOME' ? currentAwayScore : currentHomeScore;
  const userScore = userSide === 'HOME' ? currentHomeScore : currentAwayScore;
  const aiGoalDiff = aiScore - userScore;

  if (m >= 55 && aiCoachTacticalRating >= 74) {
    const aiSide: 'HOME' | 'AWAY' = userSide === 'HOME' ? 'AWAY' : 'HOME';
    const currentAiPhil =
      aiSide === 'HOME' ? activeHomePhilosophy : activeAwayPhilosophy;

    // Jika AI unggul tipis di menit 72+, AI merapatkan pertahanan
    if (m >= 72 && aiGoalDiff === 1 && currentAiPhil !== 'Counter-Attack') {
      if (aiSide === 'HOME') activeHomePhilosophy = 'Counter-Attack';
      else activeAwayPhilosophy = 'Counter-Attack';

      interventionEvents.push({
        id: `ai_tactic_${m}`,
        minute: m,
        side: aiSide,
        type: 'TACTICAL_SHIFT',
        commentaryText: `${m}' Pelatih ${aiTeam.clubName} merespons dari pinggir lapangan dengan menginstruksikan blok pertahanan rapat dan serangan balik cepat.`,
        homeScoreAfter: currentHomeScore,
        awayScoreAfter: currentAwayScore,
      });
    } else if (m >= 72 && aiGoalDiff < 0 && currentAiPhil !== 'Gegenpressing') {
      if (aiSide === 'HOME') activeHomePhilosophy = 'Gegenpressing';
      else activeAwayPhilosophy = 'Gegenpressing';

      interventionEvents.push({
        id: `ai_tactic_push_${m}`,
        minute: m,
        side: aiSide,
        type: 'TACTICAL_SHIFT',
        commentaryText: `${m}' Pelatih ${aiTeam.clubName} mengambil risiko di pinggir lapangan dengan menaikkan garis tekanan demi mengejar ketertinggalan.`,
        homeScoreAfter: currentHomeScore,
        awayScoreAfter: currentAwayScore,
      });
    }
  }

  // E. Simulasikan Ulang Hanya Sisa Menit (M + 1 hingga 90 + stoppageTime)
  const finalMinute = 90 + Math.max(2, snapshot.stoppageTimeSecondHalf);
  const startNextMinute = Math.min(finalMinute, m + 1);

  const regeneratedEvents =
    m < finalMinute
      ? simulateSegmentFn({
          startMinute: startNextMinute,
          endMinute: finalMinute,
          initialHomeScore: currentHomeScore,
          initialAwayScore: currentAwayScore,
          homeTeam,
          awayTeam,
          homeFormation: activeHomeFormation,
          awayFormation: activeAwayFormation,
          homePhilosophy: activeHomePhilosophy,
          awayPhilosophy: activeAwayPhilosophy,
          seed: snapshot.randomSeed + m * 31 + userTeam.subsUsed * 7,
        })
      : [];

  const updatedEvents = [
    ...snapshot.preservedEvents,
    ...interventionEvents,
    ...regeneratedEvents,
  ];

  // Pastikan selalu ada penutup FULL_TIME dengan skor akhir yang sinkron
  if (!updatedEvents.some((ev) => ev.type === 'FULL_TIME')) {
    const tailEvent = updatedEvents[updatedEvents.length - 1];
    const finalHome = tailEvent ? tailEvent.homeScoreAfter : currentHomeScore;
    const finalAway = tailEvent ? tailEvent.awayScoreAfter : currentAwayScore;
    updatedEvents.push({
      id: `ft_${finalMinute}_${snapshot.randomSeed}`,
      minute: finalMinute,
      side: 'HOME',
      type: 'FULL_TIME',
      commentaryText: `${finalMinute}' Peluit panjang berbunyi! ${homeTeam.clubName} ${finalHome}-${finalAway} ${awayTeam.clubName}.`,
      homeScoreAfter: finalHome,
      awayScoreAfter: finalAway,
    });
  }

  return {
    updatedEvents,
    updatedHomeTeam: homeTeam,
    updatedAwayTeam: awayTeam,
    activeHomeFormation,
    activeAwayFormation,
    activeHomePhilosophy,
    activeAwayPhilosophy,
    appliedNotices,
  };
}

/**
 * Mengonversi MatchSimulationResult yang sedang diputar menjadi LiveMatchTimelineEvent[]
 * beserta MatchTeamContext kedua tim untuk keperluan pembekuan & simulasi ulang segmen.
 */
export function createLiveTimelineFromMatchResult(params: {
  result: MatchSimulationResult;
  homeClub: ClubSetup;
  awayClub: ClubSetup;
  cutoffMinute?: number;
}): {
  events: LiveMatchTimelineEvent[];
  homeTeamContext: MatchTeamContext;
  awayTeamContext: MatchTeamContext;
  stoppageTimeSecondHalf: number;
} {
  const { result, homeClub, awayClub, cutoffMinute } = params;

  const homeTeamContext = buildMatchTeamContextFromEvaluated(
    homeClub,
    result.homeEvaluatedXI
  );
  const awayTeamContext = buildMatchTeamContextFromEvaluated(
    awayClub,
    result.awayEvaluatedXI
  );

  const rawEntries = result.threePhaseBroadcast?.phase2LiveMatch?.entries ?? [];
  const filteredRaw =
    cutoffMinute !== undefined
      ? rawEntries.filter((e) => e.minute <= cutoffMinute && e.eventType !== 'FULLTIME')
      : rawEntries;

  // Replay substitutions & red cards onto MatchTeamContext so rewind state matches the match accurately
  const rosterById = new Map<string, DynastyPlayerEntity>();
  for (const pt of [...homeTeamContext.participants, ...awayTeamContext.participants]) {
    rosterById.set(pt.player.id, pt.player);
  }
  for (const p of [...(homeClub.bench ?? []), ...(awayClub.bench ?? [])]) {
    if (!rosterById.has(p.id)) {
      rosterById.set(p.id, toDynastyPlayerEntityFromEnginePlayer(p));
    }
  }

  for (const sub of result.substitutions ?? []) {
    if (cutoffMinute !== undefined && sub.minute > cutoffMinute) continue;
    const ctx = sub.teamId === homeClub.id ? homeTeamContext : awayTeamContext;
    const inPlayer = rosterById.get(sub.playerInId);
    if (!inPlayer) continue;
    executeControlledSubstitution({
      context: ctx,
      minute: sub.minute,
      outPlayerId: sub.playerOutId,
      inPlayer,
      assignedPositionOverride: sub.playerInPos as TacticalPosition,
    });
  }

  for (const ev of result.events ?? []) {
    if (cutoffMinute !== undefined && ev.minute > cutoffMinute) continue;
    if (ev.type !== 'YELLOW_CARD' && ev.type !== 'RED_CARD') continue;
    const ctx = ev.teamId === homeClub.id ? homeTeamContext : awayTeamContext;
    recordCardOnActivePlayer({
      context: ctx,
      minute: ev.minute,
      playerId: ev.playerId,
      cardType:
        ev.type === 'RED_CARD'
          ? ev.isSecondYellow
            ? 'SECOND_YELLOW'
            : 'RED'
          : 'YELLOW',
    });
  }

  const events: LiveMatchTimelineEvent[] = filteredRaw
    .map((entry, idx): LiveMatchTimelineEvent | null => {
      const side: 'HOME' | 'AWAY' = entry.teamSide === 'AWAY' ? 'AWAY' : 'HOME';
      let mappedType: LiveMatchTimelineEvent['type'] | null = null;
      if (entry.eventType === 'GOAL') {
        const lower = `${entry.headline} ${entry.commentary}`.toLowerCase();
        mappedType =
          lower.includes('pojok') ||
          lower.includes('sudut') ||
          lower.includes('bola mati') ||
          lower.includes('tendangan bebas') ||
          lower.includes('penalti')
            ? 'GOAL_SET_PIECE'
            : 'GOAL';
      } else if (entry.eventType === 'GREAT_SAVE') {
        mappedType = 'SHOT_SAVED';
      } else if (
        entry.eventType === 'BIG_CHANCE_MISSED' ||
        entry.eventType === 'WOODWORK'
      ) {
        mappedType = 'SHOT_OFF_TARGET';
      } else if (entry.eventType === 'CARD') {
        mappedType = (entry.badge ?? '').toUpperCase().includes('MERAH')
          ? 'RED_CARD'
          : 'YELLOW_CARD';
      } else if (entry.eventType === 'SUBSTITUTION') {
        mappedType = 'SUBSTITUTION';
      } else if (entry.eventType === 'TACTICAL_SHIFT') {
        mappedType = 'TACTICAL_SHIFT';
      } else if (entry.eventType === 'HALFTIME') {
        mappedType = 'HALF_TIME';
      } else if (entry.eventType === 'FULLTIME') {
        mappedType = 'FULL_TIME';
      }
      if (!mappedType) return null;
      return {
        id: entry.id ?? `evt_${entry.minute}_${idx}_${entry.eventType}`,
        minute: entry.minute,
        side,
        type: mappedType,
        primaryPlayerId: entry.animationCue?.actorPlayerId,
        primaryPlayerName: entry.animationCue?.actorPlayerName,
        secondaryPlayerId: entry.animationCue?.partnerPlayerId,
        secondaryPlayerName: entry.animationCue?.partnerPlayerName,
        commentaryText: entry.commentary,
        homeScoreAfter: entry.runningHomeGoals,
        awayScoreAfter: entry.runningAwayGoals,
      };
    })
    .filter((ev): ev is LiveMatchTimelineEvent => ev !== null);

  const ftEntry = rawEntries.find((e) => e.eventType === 'FULLTIME');
  const stoppageTimeSecondHalf = clamp(
    (ftEntry?.minute ?? 94) - 90,
    2,
    6
  );

  return {
    events,
    homeTeamContext,
    awayTeamContext,
    stoppageTimeSecondHalf,
  };
}

/**
 * Menggabungkan hasil simulasi ulang segmen sisa menit kembali ke MatchSimulationResult
 * agar papan skor, komentar langsung, animasi lapangan 2D, statistik, dan klasemen
 * tetap sinkron 1:1.
 */
export function applyResimulationToMatchResult(params: {
  baseResult: MatchSimulationResult;
  preservedRawEntries: LiveCommentaryEntry[];
  frozenMinute: number;
  updatedEvents: LiveMatchTimelineEvent[];
  homeClub: ClubSetup;
  awayClub: ClubSetup;
  activeHomeFormation: string;
  activeAwayFormation: string;
  activeHomePhilosophy: string;
  activeAwayPhilosophy: string;
  userSide: 'HOME' | 'AWAY';
  appliedNotices: string[];
}): MatchSimulationResult {
  const {
    baseResult,
    preservedRawEntries,
    frozenMinute,
    updatedEvents,
    homeClub,
    awayClub,
    activeHomeFormation,
    activeAwayFormation,
    activeHomePhilosophy,
    activeAwayPhilosophy,
    userSide,
    appliedNotices,
  } = params;

  const toPositionCode = (pos?: string): PositionCode => {
    const allowed: PositionCode[] = [
      'GK',
      'CB',
      'LB',
      'RB',
      'CDM',
      'CM',
      'CAM',
      'LW',
      'RW',
      'CF',
      'ST',
    ];
    const norm = (pos ?? 'CM').toUpperCase();
    if (norm === 'LWB') return 'LB';
    if (norm === 'RWB') return 'RB';
    return (allowed.includes(norm as PositionCode) ? norm : 'CM') as PositionCode;
  };

  const getPlayerPos = (playerId?: string): PositionCode => {
    if (!playerId) return 'CM';
    const found =
      homeClub.startingXI.find((p) => p.id === playerId) ??
      homeClub.bench?.find((p) => p.id === playerId) ??
      awayClub.startingXI.find((p) => p.id === playerId) ??
      awayClub.bench?.find((p) => p.id === playerId);
    return toPositionCode(found?.primaryPos);
  };

  // Pisahkan kejadian yang baru (setelah titik intervensi atau berjenis intervensi di menit M)
  const preservedIds = new Set(
    preservedRawEntries.map((e) => e.id).filter((id): id is string => Boolean(id))
  );
  const newSegmentEvents = updatedEvents.filter(
    (ev) =>
      !preservedIds.has(ev.id) &&
      (ev.minute > frozenMinute ||
        (ev.minute === frozenMinute &&
          (ev.type === 'SUBSTITUTION' || ev.type === 'TACTICAL_SHIFT')))
  );

  const lastPreservedSnap =
    preservedRawEntries[preservedRawEntries.length - 1]?.liveMomentumSnapshot;
  let resimMomentumState: LiveMatchMomentumState = {
    userMomentum:
      lastPreservedSnap?.userMomentum ??
      baseResult.liveMomentumState?.userMomentum ??
      0,
    stadiumEnergy:
      lastPreservedSnap?.stadiumEnergy ??
      baseResult.liveMomentumState?.stadiumEnergy ??
      70,
    opponentComposure:
      lastPreservedSnap?.opponentComposure ??
      baseResult.liveMomentumState?.opponentComposure ??
      75,
    usedTemplateIds: [
      ...(baseResult.liveMomentumState?.usedTemplateIds ?? []),
    ],
  };
  const resimUserTeamName = userSide === 'HOME' ? homeClub.name : awayClub.name;
  const resimOppTeamName = userSide === 'HOME' ? awayClub.name : homeClub.name;

  // Bangun LiveCommentaryEntry baru untuk segmen hasil intervensi & simulasi ulang
  const mappedNewEntries: LiveCommentaryEntry[] = newSegmentEvents.map((ev, idx) => {
    const isHome = ev.side === 'HOME';
    const teamClub = isHome ? homeClub : awayClub;
    const oppClub = isHome ? awayClub : homeClub;
    const periodLabel: LiveCommentaryEntry['periodLabel'] =
      ev.minute <= 45
        ? 'BABAK PERTAMA'
        : ev.minute <= 90
          ? 'BABAK KEDUA'
          : 'MASA INJURY TIME';

    let eventType: LiveCommentaryEntry['eventType'] = 'TACTICAL_NOTE';
    let badge = 'CATATAN';
    let headline = `${teamClub.name}`;
    let isHighlight = false;
    let animationCue: LiveCommentaryEntry['animationCue'] | undefined;
    let newFormation: FormationId | undefined;
    let newPhilosophy: PlayingPhilosophyId | undefined;

    if (ev.type === 'GOAL' || ev.type === 'GOAL_SET_PIECE') {
      eventType = 'GOAL';
      badge = ev.type === 'GOAL_SET_PIECE' ? 'GOL BOLA MATI' : 'GOL!';
      headline = `GOL! ${ev.primaryPlayerName ?? teamClub.name} Bawa ${teamClub.name} Menjebol Gawang ${oppClub.name}`;
      isHighlight = true;
      animationCue = {
        pattern: ev.type === 'GOAL_SET_PIECE' ? 'SET_PIECE_AERIAL' : 'THROUGH_BALL_1V1',
        zone: 'CENTER_BOX',
        actorPlayerId: ev.primaryPlayerId,
        actorPlayerName: ev.primaryPlayerName,
        actorPosition: getPlayerPos(ev.primaryPlayerId),
        partnerPlayerId:
          ev.secondaryPlayerId && ev.secondaryPlayerId !== ev.primaryPlayerId
            ? ev.secondaryPlayerId
            : undefined,
        partnerPlayerName:
          ev.secondaryPlayerId && ev.secondaryPlayerId !== ev.primaryPlayerId
            ? ev.secondaryPlayerName
            : undefined,
        partnerPosition: ev.secondaryPlayerId
          ? getPlayerPos(ev.secondaryPlayerId)
          : undefined,
        isLoftedBall: ev.type === 'GOAL_SET_PIECE',
      };
    } else if (ev.type === 'SHOT_SAVED') {
      eventType = 'GREAT_SAVE';
      badge = 'PENYELAMATAN';
      headline = `Penyelamatan Krusial ${ev.secondaryPlayerName ?? oppClub.name}`;
      isHighlight = true;
      animationCue = {
        pattern: 'GK_PARRY_DIVE',
        zone: 'CENTER_BOX',
        actorPlayerId: ev.primaryPlayerId,
        actorPlayerName: ev.primaryPlayerName,
        actorPosition: getPlayerPos(ev.primaryPlayerId),
        goalkeeperId: ev.secondaryPlayerId,
        goalkeeperName: ev.secondaryPlayerName,
      };
    } else if (ev.type === 'SHOT_OFF_TARGET') {
      eventType = 'BIG_CHANCE_MISSED';
      badge = 'PELUANG EMAS';
      headline = `Tembakan ${ev.primaryPlayerName ?? teamClub.name} Melenceng`;
      isHighlight = false;
      animationCue = {
        pattern: 'LONG_SHOT_THUNDERBOLT',
        zone: 'EDGE_OF_BOX',
        actorPlayerId: ev.primaryPlayerId,
        actorPlayerName: ev.primaryPlayerName,
        actorPosition: getPlayerPos(ev.primaryPlayerId),
      };
    } else if (ev.type === 'YELLOW_CARD' || ev.type === 'RED_CARD') {
      eventType = 'CARD';
      const isRed = ev.type === 'RED_CARD';
      badge = isRed ? 'KARTU MERAH' : 'KARTU KUNING';
      headline = isRed
        ? `KARTU MERAH! ${ev.primaryPlayerName ?? teamClub.name} (${teamClub.name})`
        : `Kartu Kuning untuk ${ev.primaryPlayerName ?? teamClub.name} (${teamClub.name})`;
      isHighlight = isRed;
      animationCue = {
        pattern: 'SLIDE_TACKLE_FOUL',
        zone: 'MIDFIELD_CIRCLE',
        actorPlayerId: ev.primaryPlayerId,
        actorPlayerName: ev.primaryPlayerName,
        actorPosition: getPlayerPos(ev.primaryPlayerId),
      };
    } else if (ev.type === 'SUBSTITUTION') {
      eventType = 'SUBSTITUTION';
      badge = 'PERGANTIAN';
      headline = `Pergantian Pemain ${teamClub.name}: ${ev.primaryPlayerName ?? 'Pemain Baru'} Masuk`;
      isHighlight = true;
      // Di ClassicMatchPitch2D/MatchdayBroadcastOverlay: actor = playerOut, partner = playerIn
      animationCue = {
        pattern: 'SUB_WALK_OFF_ON',
        zone: 'MIDFIELD_CIRCLE',
        actorPlayerId: ev.secondaryPlayerId,
        actorPlayerName: ev.secondaryPlayerName,
        actorPosition: getPlayerPos(ev.secondaryPlayerId),
        partnerPlayerId: ev.primaryPlayerId,
        partnerPlayerName: ev.primaryPlayerName,
        partnerPosition: getPlayerPos(ev.primaryPlayerId),
      };
    } else if (ev.type === 'TACTICAL_SHIFT') {
      eventType = 'TACTICAL_SHIFT';
      badge = 'UBAH TAKTIK';
      newFormation = isHome ? activeHomeFormation : activeAwayFormation;
      newPhilosophy = isHome ? activeHomePhilosophy : activeAwayPhilosophy;
      headline = `Perubahan Taktik ${teamClub.name}: ${newFormation} (${newPhilosophy})`;
      isHighlight = true;
      animationCue = {
        pattern: 'TACTICAL_REORG',
        zone: 'MIDFIELD_CIRCLE',
      };
    } else if (ev.type === 'FULL_TIME') {
      eventType = 'FULLTIME';
      badge = 'PELUIT PANJANG';
      headline = `Peluit Panjang! ${homeClub.name} ${ev.homeScoreAfter}-${ev.awayScoreAfter} ${awayClub.name}`;
      isHighlight = true;
    }

    let resimCmtType: MatchCommentaryEventType = 'MIDFIELD_CONTROL';
    let resimPreferred: string[] | undefined;
    let resimIsUserAction = ev.side === userSide;
    if (ev.type === 'GOAL_SET_PIECE') {
      resimCmtType = 'GOAL_SET_PIECE';
    } else if (ev.type === 'GOAL') {
      resimCmtType = 'GOAL_OPEN_PLAY';
    } else if (ev.type === 'SHOT_SAVED') {
      resimCmtType = 'KEEPER_SAVE';
      resimIsUserAction = ev.side !== userSide;
    } else if (ev.type === 'SHOT_OFF_TARGET') {
      resimCmtType = 'BIG_CHANCE_MISSED';
    } else if (ev.type === 'RED_CARD') {
      resimCmtType = 'FOUL_CARD_VAR';
      resimPreferred = ['CMT_084'];
    } else if (ev.type === 'YELLOW_CARD') {
      resimCmtType = 'FOUL_CARD_VAR';
      resimPreferred = ['CMT_081', 'CMT_082', 'CMT_083'];
    } else if (ev.type === 'SUBSTITUTION') {
      resimCmtType = 'PRESSING_TURNOVER';
      resimPreferred = ['CMT_078'];
    } else if (ev.type === 'TACTICAL_SHIFT') {
      resimCmtType = 'KICKOFF_HALFTIME_FULLTIME';
      resimPreferred = ['CMT_095'];
    } else if (ev.type === 'FULL_TIME') {
      resimCmtType = 'KICKOFF_HALFTIME_FULLTIME';
      resimPreferred = ['CMT_098', 'CMT_099', 'CMT_100'];
      resimIsUserAction =
        userSide === 'HOME'
          ? ev.homeScoreAfter >= ev.awayScoreAfter
          : ev.awayScoreAfter >= ev.homeScoreAfter;
    }

    const gen = generateLiveCommentaryEvent({
      minute: ev.minute,
      eventType: resimCmtType,
      isUserTeamAction: resimIsUserAction,
      teamName: resimUserTeamName,
      opponentName: resimOppTeamName,
      primaryPlayerName: ev.primaryPlayerName ?? teamClub.name,
      secondaryPlayerName: ev.secondaryPlayerName,
      scoreText: `${ev.homeScoreAfter}-${ev.awayScoreAfter}`,
      momentumState: resimMomentumState,
      preferredTemplateIds: resimPreferred,
    });
    resimMomentumState = gen.nextMomentumState;

    return {
      id: ev.id || `resim_${ev.minute}_${idx}_${ev.type}`,
      minute: ev.minute,
      periodLabel,
      eventType,
      badge,
      headline,
      commentary: ev.commentaryText,
      runningHomeGoals: ev.homeScoreAfter,
      runningAwayGoals: ev.awayScoreAfter,
      isHighlight,
      teamSide: ev.side,
      voiceCueEn: gen.line.text,
      expressiveCommentaryEn: gen.line.text,
      consequenceNote: gen.line.consequenceNote,
      commentaryTemplateId: gen.line.templateId,
      commentaryIntensity: gen.line.intensity,
      momentumDelta: gen.line.effect.momentumDelta,
      liveMomentumSnapshot: {
        userMomentum: resimMomentumState.userMomentum,
        stadiumEnergy: resimMomentumState.stadiumEnergy,
        opponentComposure: resimMomentumState.opponentComposure,
      },
      ...(newFormation ? { newFormation } : {}),
      ...(newPhilosophy ? { newPhilosophy } : {}),
      ...(animationCue ? { animationCue } : {}),
    };
  });

  // Pertahankan seluruh kejadian <= frozenMinute, lalu sambungkan hasil intervensi & simulasi ulang
  const combinedEntries: LiveCommentaryEntry[] = [
    ...preservedRawEntries.map((e) => ({ ...e })),
    ...mappedNewEntries,
  ];

  // Rekonsiliasi ulang goals[], substitutions[], dan events[] agar sinkron 1:1
  const preservedGoals = baseResult.goals.filter((g) => g.minute <= frozenMinute);
  const newGoals: GoalEvent[] = newSegmentEvents
    .filter((ev) => ev.type === 'GOAL' || ev.type === 'GOAL_SET_PIECE')
    .map((ev) => ({
      minute: ev.minute,
      teamId: ev.side === 'HOME' ? homeClub.id : awayClub.id,
      scorerId: ev.primaryPlayerId ?? `${ev.side}_unknown`,
      scorerName: ev.primaryPlayerName ?? 'Pemain',
      assistId:
        ev.secondaryPlayerId && ev.secondaryPlayerId !== ev.primaryPlayerId
          ? ev.secondaryPlayerId
          : undefined,
      assistName:
        ev.secondaryPlayerId && ev.secondaryPlayerId !== ev.primaryPlayerId
          ? ev.secondaryPlayerName
          : undefined,
      goalType: ev.type === 'GOAL_SET_PIECE' ? 'SET_PIECE_SCRAMBLE' : 'PLACING_FINESSE',
      goalTypeLabel: ev.type === 'GOAL_SET_PIECE' ? 'Bola Mati' : 'Permainan Terbuka',
      isPenalty: false,
      isOwnGoal: false,
      isQuantumTunneling: false,
      scoreAfterGoal: `${ev.homeScoreAfter}-${ev.awayScoreAfter}`,
      narrative: ev.commentaryText,
    }));

  const preservedSubs = (baseResult.substitutions ?? []).filter(
    (s) => s.minute < frozenMinute
  );
  const keptSameMinSubs = (baseResult.substitutions ?? []).filter(
    (s) =>
      s.minute === frozenMinute &&
      !newSegmentEvents.some(
        (ev) =>
          ev.type === 'SUBSTITUTION' &&
          ev.primaryPlayerId === s.playerInId &&
          ev.secondaryPlayerId === s.playerOutId
      )
  );
  const newSubs: MatchSubstitutionEvent[] = newSegmentEvents
    .filter((ev) => ev.type === 'SUBSTITUTION' && ev.primaryPlayerId && ev.secondaryPlayerId)
    .map((ev) => ({
      minute: ev.minute,
      teamId: ev.side === 'HOME' ? homeClub.id : awayClub.id,
      playerOutId: ev.secondaryPlayerId!,
      playerOutName: ev.secondaryPlayerName ?? 'Pemain',
      playerOutPos: getPlayerPos(ev.secondaryPlayerId),
      playerInId: ev.primaryPlayerId!,
      playerInName: ev.primaryPlayerName ?? 'Pemain',
      playerInPos: getPlayerPos(ev.primaryPlayerId),
      reason: 'TACTICAL' as SubstitutionReason,
    }));

  const preservedDiscipline = baseResult.events.filter(
    (e) => e.minute <= frozenMinute
  );
  const newDiscipline: DisciplineInjuryEvent[] = newSegmentEvents
    .filter((ev) => ev.type === 'YELLOW_CARD' || ev.type === 'RED_CARD')
    .map((ev) => ({
      minute: ev.minute,
      playerId: ev.primaryPlayerId ?? `${ev.side}_unknown`,
      playerName: ev.primaryPlayerName ?? 'Pemain',
      teamId: ev.side === 'HOME' ? homeClub.id : awayClub.id,
      type: ev.type === 'RED_CARD' ? 'RED_CARD' : 'YELLOW_CARD',
      isSecondYellow:
        ev.type === 'RED_CARD' &&
        ev.commentaryText.toUpperCase().includes('KUNING KEDUA'),
      suspendedNextWeek: ev.type === 'RED_CARD',
    }));

  const allGoals = [...preservedGoals, ...newGoals].sort((a, b) => a.minute - b.minute);
  const allSubs = [...preservedSubs, ...keptSameMinSubs, ...newSubs].sort(
    (a, b) => a.minute - b.minute
  );
  const allEvents = [...preservedDiscipline, ...newDiscipline].sort(
    (a, b) => a.minute - b.minute
  );

  const finalHomeGoals = allGoals.filter((g) => g.teamId === homeClub.id).length;
  const finalAwayGoals = allGoals.filter((g) => g.teamId === awayClub.id).length;

  const updatedSavesHome = newSegmentEvents.filter(
    (ev) => ev.type === 'SHOT_SAVED' && ev.side === 'AWAY'
  ).length;
  const updatedSavesAway = newSegmentEvents.filter(
    (ev) => ev.type === 'SHOT_SAVED' && ev.side === 'HOME'
  ).length;
  const updatedShotsHome = newSegmentEvents.filter(
    (ev) =>
      ev.side === 'HOME' &&
      (ev.type === 'GOAL' ||
        ev.type === 'GOAL_SET_PIECE' ||
        ev.type === 'SHOT_SAVED' ||
        ev.type === 'SHOT_OFF_TARGET')
  ).length;
  const updatedShotsAway = newSegmentEvents.filter(
    (ev) =>
      ev.side === 'AWAY' &&
      (ev.type === 'GOAL' ||
        ev.type === 'GOAL_SET_PIECE' ||
        ev.type === 'SHOT_SAVED' ||
        ev.type === 'SHOT_OFF_TARGET')
  ).length;

  const updatedResult: MatchSimulationResult = {
    ...baseResult,
    homeGoals: finalHomeGoals,
    awayGoals: finalAwayGoals,
    outcome:
      finalHomeGoals > finalAwayGoals
        ? 'HOME_WIN'
        : finalAwayGoals > finalHomeGoals
          ? 'AWAY_WIN'
          : 'DRAW',
    goals: allGoals,
    substitutions: allSubs,
    events: allEvents,
    matchStats: {
      ...baseResult.matchStats,
      home: {
        ...baseResult.matchStats.home,
        shots: Math.max(finalHomeGoals, baseResult.matchStats.home.shots + Math.round(updatedShotsHome * 0.5)),
        shotsOnTarget: Math.max(
          finalHomeGoals,
          baseResult.matchStats.home.shotsOnTarget + Math.round(updatedSavesAway * 0.5)
        ),
        saves: Math.max(0, baseResult.matchStats.home.saves + Math.round(updatedSavesHome * 0.5)),
      },
      away: {
        ...baseResult.matchStats.away,
        shots: Math.max(finalAwayGoals, baseResult.matchStats.away.shots + Math.round(updatedShotsAway * 0.5)),
        shotsOnTarget: Math.max(
          finalAwayGoals,
          baseResult.matchStats.away.shotsOnTarget + Math.round(updatedSavesHome * 0.5)
        ),
        saves: Math.max(0, baseResult.matchStats.away.saves + Math.round(updatedSavesAway * 0.5)),
      },
    },
    threePhaseBroadcast: {
      ...baseResult.threePhaseBroadcast,
      phase2LiveMatch: {
        ...baseResult.threePhaseBroadcast.phase2LiveMatch,
        entries: combinedEntries,
        finalMomentumState: resimMomentumState,
      },
      phase3PostMatch: {
        ...baseResult.threePhaseBroadcast.phase3PostMatch,
        newspaperHeadline:
          appliedNotices.length > 0
            ? `${homeClub.name} ${finalHomeGoals}-${finalAwayGoals} ${awayClub.name} — Intervensi Taktik ${userSide === 'HOME' ? homeClub.name : awayClub.name} Mengubah Jalannya Laga`
            : `${homeClub.name} ${finalHomeGoals}-${finalAwayGoals} ${awayClub.name}`,
      },
    },
    liveMomentumState: resimMomentumState,
  };

  return validateMatchIntegrity(updatedResult, homeClub, awayClub);
}

function getActiveSlotsAtMinute(
  participants: EvaluatedPlayerSlot[],
  minute: number
): EvaluatedPlayerSlot[] {
  const active = participants.filter(
    (s) => s.enteredMinute <= minute && minute < s.exitedMinute
  );
  if (active.length > 0) return active;
  const nonExited = participants.filter((s) => s.enteredMinute <= minute && minute <= s.exitedMinute);
  return nonExited.length > 0 ? nonExited : participants.slice(0, 11);
}

export function selectQuantumGoalScorer(
  activeXI: EvaluatedPlayerSlot[],
  fermiTemp: number,
  minute = 45,
  isObserverPressureMoment = false
): EvaluatedPlayerSlot {
  const roleScoringMultiplier: Record<PositionCode, number> = {
    ST: 1.0,
    CF: 0.92,
    LW: 0.68,
    RW: 0.68,
    CAM: 0.52,
    CM: 0.22,
    CDM: 0.09,
    LB: 0.055,
    RB: 0.055,
    CB: 0.04,
    GK: 0.0001,
  };

  const outfieldActive = activeXI.filter((s) => s.assignedPos !== 'GK');
  const pool = outfieldActive.length > 0 ? outfieldActive : activeXI;
  const observerActive = isObserverPressureMoment || minute >= 78;

  const energies = pool.map((slot) => {
    const h2hBoost = clamp(slot.h2hDelta, -8, 12) * 0.22;
    const staminaFactor = clamp(slot.player.stamina, 15, 100) / 100;
    const ovrFactor = (slot.effectiveOvr - 70) * 0.06;
    const freshSubBoost = slot.isSubstitute ? 0.55 : 0;
    const clutchLeaderBoost =
      minute >= 75 && (slot.isCaptain || slot.isViceCaptain) ? 0.55 : 0;
    return -(
      staminaFactor * 3.0 +
      h2hBoost +
      ovrFactor +
      freshSubBoost +
      clutchLeaderBoost
    );
  });

  const mu = average(energies);
  const weights = pool.map((slot, i) => {
    const fermiOccupancy = 1 / (safeExp((energies[i] - mu) / fermiTemp) + 1);
    const roleMult = roleScoringMultiplier[slot.assignedPos] ?? 0.15;
    const pole =
      slot.observerEffectPole ??
      classifyObserverEffectPole(slot.player, slot.moraleScore);
    const observerWeightMult = observerActive
      ? pole === 'POSITIVE'
        ? 1.15
        : pole === 'NEGATIVE'
          ? 0.85
          : 1.0
      : 1.0;
    const traitMods = computePlayerTraitModifiers({
      playerTraits: slot.player.traits ?? [],
      currentStamina: slot.player.stamina,
      isBigMatchOrDerby: isObserverPressureMoment,
      matchSeed: minute + i,
    });
    return (
      fermiOccupancy *
      roleMult *
      observerWeightMult *
      clamp(traitMods.shotConversionMult, 0.96, 1.045)
    );
  });

  const totalWeight = weights.reduce((acc, w) => acc + w, 0);
  if (totalWeight <= 0) return pool[pool.length - 1];

  let roll = Math.random() * totalWeight;
  for (let i = 0; i < pool.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return pool[i];
  }
  return pool[pool.length - 1];
}

function selectPenaltyTaker(activeXI: EvaluatedPlayerSlot[]): EvaluatedPlayerSlot {
  const rolePenaltyWeight: Record<PositionCode, number> = {
    ST: 1.0,
    CF: 0.95,
    CAM: 0.88,
    LW: 0.75,
    RW: 0.75,
    CM: 0.62,
    CDM: 0.25,
    LB: 0.18,
    RB: 0.18,
    CB: 0.12,
    GK: 0.01,
  };

  let bestSlot = activeXI[0];
  let bestScore = -1;
  for (const slot of activeXI) {
    const leaderBonus = slot.isCaptain ? 4.5 : slot.isViceCaptain ? 2.5 : 0;
    const score =
      (slot.effectiveOvr + slot.formBonus * 2 + leaderBonus) *
      (rolePenaltyWeight[slot.assignedPos] ?? 0.2);
    if (score > bestScore) {
      bestScore = score;
      bestSlot = slot;
    }
  }
  return bestSlot;
}

function selectPenaltyConcedingDefender(
  defendingActiveXI: EvaluatedPlayerSlot[],
  defendingAggression: ClubAggressionProfile
): EvaluatedPlayerSlot {
  const candidates = defendingActiveXI.filter((s) =>
    ['CB', 'LB', 'RB', 'CDM'].includes(s.assignedPos)
  );
  const pool =
    candidates.length > 0
      ? candidates
      : defendingActiveXI.filter((s) => s.assignedPos !== 'GK');
  const weights = pool.map((s) => {
    const fatigueRisk = Math.max(0.2, (110 - s.player.stamina) / 38);
    const duelLossRisk = s.h2hDelta < 0 ? Math.abs(s.h2hDelta) * 0.24 : 0.25;
    const clubAggroWeight = defendingAggression.overallAggression / 55;
    return (
      (fatigueRisk + duelLossRisk) *
      Math.pow(s.aggressionFactor, 1.35) *
      clubAggroWeight
    );
  });

  const total = weights.reduce((a, b) => a + b, 0);
  let roll = Math.random() * total;
  for (let i = 0; i < pool.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return pool[i];
  }
  return pool[0];
}

function selectOwnGoalUnfortunateDefender(
  defendingActiveXI: EvaluatedPlayerSlot[]
): EvaluatedPlayerSlot {
  const candidates = defendingActiveXI.filter((s) =>
    ['CB', 'LB', 'RB', 'CDM'].includes(s.assignedPos)
  );
  const pool =
    candidates.length > 0
      ? candidates
      : defendingActiveXI.filter((s) => s.assignedPos !== 'GK');
  const weights = pool.map((s) => {
    const fatigueRisk = Math.max(0.2, (110 - s.player.stamina) / 36);
    const duelLossRisk = s.h2hDelta < 0 ? Math.abs(s.h2hDelta) * 0.26 : 0.3;
    return fatigueRisk + duelLossRisk;
  });

  const total = weights.reduce((a, b) => a + b, 0);
  let roll = Math.random() * total;
  for (let i = 0; i < pool.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return pool[i];
  }
  return pool[0];
}

function selectQuantumAssistProvider(
  activeXI: EvaluatedPlayerSlot[],
  scorerId: string,
  fermiTemp: number
): EvaluatedPlayerSlot | null {
  if (Math.random() > 0.78) return null;

  const candidates = activeXI.filter(
    (s) => s.player.id !== scorerId && s.assignedPos !== 'GK'
  );
  if (candidates.length === 0) return null;

  const roleAssistMultiplier: Record<PositionCode, number> = {
    CAM: 1.0,
    LW: 0.84,
    RW: 0.84,
    CM: 0.72,
    LB: 0.44,
    RB: 0.44,
    CF: 0.56,
    ST: 0.35,
    CDM: 0.32,
    CB: 0.08,
    GK: 0.005,
  };

  const energies = candidates.map((slot) => {
    const h2hBoost = clamp(slot.h2hDelta, -8, 12) * 0.2;
    const ovrFactor = (slot.effectiveOvr - 70) * 0.06;
    const freshBoost = slot.isSubstitute ? 0.45 : 0;
    return -(h2hBoost + ovrFactor + freshBoost);
  });

  const mu = average(energies);
  const weights = candidates.map((slot, i) => {
    const fermiOccupancy = 1 / (safeExp((energies[i] - mu) / fermiTemp) + 1);
    const roleMult = roleAssistMultiplier[slot.assignedPos] ?? 0.2;
    return fermiOccupancy * roleMult;
  });

  const totalWeight = weights.reduce((acc, w) => acc + w, 0);
  if (totalWeight <= 0) return null;

  let roll = Math.random() * totalWeight;
  for (let i = 0; i < candidates.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return candidates[i];
  }
  return candidates[0];
}

function buildRichGoalProcess(params: {
  minute: number;
  scoringClub: ClubSetup;
  defendingClub: ClubSetup;
  scorerSlot: EvaluatedPlayerSlot;
  assistSlot: EvaluatedPlayerSlot | null;
  concedingDefenderSlot: EvaluatedPlayerSlot | null;
  isQuantumTunneling: boolean;
  isPenalty: boolean;
  isOwnGoal: boolean;
  scoreAfterGoal: string;
  prevHomeGoals: number;
  prevAwayGoals: number;
  newHomeGoals: number;
  newAwayGoals: number;
  isHomeScoring: boolean;
  suggestedGoalType?: GoalProcessType;
}): {
  goalType: GoalProcessType;
  goalTypeLabel: string;
  assistType?: string;
  narrative: string;
} {
  const {
    minute,
    scoringClub,
    defendingClub,
    scorerSlot,
    assistSlot,
    concedingDefenderSlot,
    isQuantumTunneling,
    isPenalty,
    isOwnGoal,
    scoreAfterGoal,
    prevHomeGoals,
    prevAwayGoals,
    newHomeGoals,
    newAwayGoals,
    isHomeScoring,
    suggestedGoalType,
  } = params;

  const scorerName = scorerSlot.player.name;
  const subTag = scorerSlot.isSubstitute ? ' (pemain pengganti)' : '';
  const assistName = assistSlot?.player.name;

  const totalNew = newHomeGoals + newAwayGoals;
  const teamNew = isHomeScoring ? newHomeGoals : newAwayGoals;
  const oppNew = isHomeScoring ? newAwayGoals : newHomeGoals;
  const teamPrev = isHomeScoring ? prevHomeGoals : prevAwayGoals;
  const oppPrev = isHomeScoring ? prevAwayGoals : prevHomeGoals;

  let scoreContext = `mengubah papan skor menjadi ${scoreAfterGoal}`;
  if (totalNew === 1) {
    scoreContext = `memecah kebuntuan dan membawa ${scoringClub.name} unggul ${scoreAfterGoal}`;
  } else if (teamNew === oppNew) {
    scoreContext = `menyamakan kedudukan menjadi ${scoreAfterGoal}`;
  } else if (teamPrev === oppPrev && teamNew > oppNew) {
    scoreContext = `membalikkan keadaan dan membawa ${scoringClub.name} memimpin ${scoreAfterGoal}`;
  } else if (teamNew - oppNew >= 2) {
    scoreContext = `memperlebar jarak keunggulan ${scoringClub.name} menjadi ${scoreAfterGoal}`;
  }

  const timeTag =
    minute <= 10
      ? `Gol kilat menit ${minute}'!`
      : minute >= 88
      ? `Drama menit akhir (${minute}')!`
      : `Menit ${minute}':`;

  if (isOwnGoal) {
    return {
      goalType: 'OWN_GOAL',
      goalTypeLabel: 'Gol Bunuh Diri',
      assistType: 'Tekanan Lini Serang',
      narrative: pickRandom([
        `${timeTag} Petaka bagi ${defendingClub.name}! Bermaksud menyapu umpan silang deras di mulut gawang, kaki ${scorerName} justru membelokkan bola ke gawang sendiri dan ${scoreContext}.`,
        `${timeTag} Salah komunikasi di kotak penalti membuat sundulan antisipasi ${scorerName} meluncur masuk ke gawang ${defendingClub.name}, gol bunuh diri yang ${scoreContext}.`,
      ]),
    };
  }

  if (isPenalty) {
    const foulerName = concedingDefenderSlot?.player.name;
    const foulDetail =
      foulerName && assistName
        ? `Wasit menunjuk titik putih setelah ${foulerName} melanggar ${assistName} di kotak terlarang.`
        : foulerName
        ? `Pelanggaran keras ${foulerName} di area terlarang berbuah hadiah penalti bagi ${scoringClub.name}.`
        : `Wasit menghadiahi penalti setelah bek ${defendingClub.name} menjatuhkan penyerang lawan.`;

    return {
      goalType: 'PENALTY',
      goalTypeLabel: 'Penalti',
      assistType: assistName ? `Dilanggar (${assistName})` : 'Eksekusi Titik Putih',
      narrative: pickRandom([
        `${timeTag} ${foulDetail} ${scorerName}${subTag} maju sebagai eksekutor dan mengarahkan bola dengan tenang ke pojok gawang, ${scoreContext}.`,
        `${timeTag} ${foulDetail} Sepakan penalti keras ${scorerName}${subTag} gagal dibaca kiper ${defendingClub.name} dan ${scoreContext}.`,
      ]),
    };
  }

  if (isQuantumTunneling) {
    return {
      goalType: 'LONG_RANGE_SCREAMER',
      goalTypeLabel: 'Tembakan Jarak Jauh',
      assistType: assistName ? `Sodoran ${assistName}` : 'Spekulasi Jarak Jauh',
      narrative: pickRandom([
        `${timeTag} Spekulasi spektakuler! Dari luar kotak penalti, ${scorerName}${subTag}${assistName ? ` menerima sodoran ${assistName} lalu` : ''} melepaskan tembakan roket jarak jauh yang menghujam sudut atas gawang ${defendingClub.name}, ${scoreContext}.`,
        `${timeTag} Gol kejutan dari jarak 25 meter! Tembakan keras ${scorerName}${subTag} membelah padatnya pertahanan ${defendingClub.name} dan ${scoreContext}.`,
      ]),
    };
  }

  if (suggestedGoalType === 'SET_PIECE_SCRAMBLE' || ['CB', 'LB', 'RB'].includes(scorerSlot.assignedPos)) {
    return {
      goalType: 'SET_PIECE_SCRAMBLE',
      goalTypeLabel: 'Bola Mati',
      assistType: assistName ? `Sepak Pojok ${assistName}` : 'Umpan Bola Mati',
      narrative: pickRandom([
        `${timeTag} Skema sepak pojok berjalan sempurna! ${assistName ? `Umpan lambung terukur ${assistName}` : 'Bola mati ke tiang jauh'} disambut tandukan bertenaga ${scorerName}${subTag} yang ${scoreContext}.`,
        `${timeTag} Memenangi duel udara di tengah kemelut depan gawang ${defendingClub.name}, ${scorerName}${subTag} menyambar bola mati dan ${scoreContext}.`,
      ]),
    };
  }

  const rollTech = Math.random();
  const isWingerOrCam = ['LW', 'RW', 'CAM', 'CF'].includes(scorerSlot.assignedPos);
  const isHighFormDribbler =
    scorerSlot.formBonus >= 1.2 || scorerSlot.h2hDelta >= 4.5 || Boolean(scorerSlot.isSubstitute);
  const fromFlank =
    scoringClub.strategy.id === 'wing_play' ||
    assistSlot?.zone === 'ATT_LEFT' ||
    assistSlot?.zone === 'ATT_RIGHT' ||
    assistSlot?.assignedPos === 'LB' ||
    assistSlot?.assignedPos === 'RB';

  if (!assistSlot && isWingerOrCam && scorerSlot.effectiveOvr >= 80 && rollTech < 0.16 && suggestedGoalType !== 'HEADER') {
    return {
      goalType: 'FREE_KICK_DIRECT',
      goalTypeLabel: 'Tendangan Bebas',
      assistType: 'Bola Mati Langsung',
      narrative: pickRandom([
        `${timeTag} Eksekusi tendangan bebas kelas dunia! ${scorerName}${subTag} melepaskan sepakan melengkung melewati pagar betis ${defendingClub.name} yang bersarang mulus di pojok gawang, ${scoreContext}.`,
        `${timeTag} Dari jarak ideal di depan kotak penalti, tendangan bebas terukur ${scorerName}${subTag} tak mampu dijangkau kiper ${defendingClub.name} dan ${scoreContext}.`,
      ]),
    };
  }

  if (suggestedGoalType !== 'HEADER' && isHighFormDribbler && rollTech < 0.28) {
    return {
      goalType: 'SOLO_DRIBBLE',
      goalTypeLabel: 'Aksi Dribble Individu',
      assistType: assistName ? `Umpan Awal ${assistName}` : 'Aksi Individu',
      narrative: pickRandom([
        `${timeTag} Aksi individu memukau! ${scorerName}${subTag}${assistName ? ` menerima bola dari ${assistName},` : ''} melewati dua kawalan bek ${defendingClub.name} lewat gerakan tipu lincah sebelum menaklukkan kiper dari jarak dekat, ${scoreContext}.`,
        `${timeTag} Tusukan solo dari ${scorerName}${subTag} mengobrak-abrik pertahanan ${defendingClub.name}! Setelah mengecoh bek terakhir, ia menceploskan bola dengan dingin dan ${scoreContext}.`,
      ]),
    };
  }

  if (suggestedGoalType === 'HEADER' || (fromFlank && rollTech < 0.56)) {
    return {
      goalType: 'HEADER',
      goalTypeLabel: 'Heading / Sundulan',
      assistType: assistName ? `Umpan Silang ${assistName}` : 'Umpan Lambung Sayap',
      narrative: pickRandom([
        `${timeTag} Umpan silang memanjakan dari sisi sayap! ${assistName ? `${assistName} mengirim bola lambung akurat yang` : 'Bola kiriman ke jantung pertahanan'} disambut sundulan tajam ${scorerName}${subTag} ke tiang jauh, ${scoreContext}.`,
        `${timeTag} Melompat paling tinggi di kotak penalti ${defendingClub.name}, ${scorerName}${subTag} menanduk umpan silang${assistName ? ` ${assistName}` : ''} dengan akurat dan ${scoreContext}.`,
      ]),
    };
  }

  if (fromFlank && assistSlot && rollTech >= 0.56 && rollTech < 0.8) {
    return {
      goalType: 'TAP_IN_CUTBACK',
      goalTypeLabel: 'Cutback Tap-In',
      assistType: `Umpan Tarik ${assistName}`,
      narrative: pickRandom([
        `${timeTag} Penetrasi hingga garis akhir! ${assistName} mengirim umpan tarik mendatar yang disontek mudah oleh ${scorerName}${subTag} di depan gawang kosong, ${scoreContext}.`,
        `${timeTag} Kombinasi sayap cepat dibongkar lewat umpan mendatar ${assistName} kepada ${scorerName}${subTag} yang berdiri bebas untuk melakukan penyelesaian jarak dekat yang klinis, ${scoreContext}.`,
      ]),
    };
  }

  if (
    (scoringClub.strategy.id === 'counter_attack' || scoringClub.strategy.id === 'long_ball') &&
    rollTech < 0.72
  ) {
    return {
      goalType: 'COUNTER_ATTACK',
      goalTypeLabel: 'Serangan Balik',
      assistType: assistName ? `Umpan Terobosan ${assistName}` : 'Transisi Cepat',
      narrative: pickRandom([
        `${timeTag} Transisi serangan balik secepat kilat! ${assistName ? `Umpan terobosan jauh ${assistName} membelah garis tinggi ${defendingClub.name}, membuat ${scorerName}${subTag}` : `${scorerName}${subTag} berlari sendirian menembus ruang kosong dan`} menaklukkan kiper dalam duel satu lawan satu, ${scoreContext}.`,
        `${timeTag} Dari bertahan berbalik menghukum: ${scorerName}${subTag}${assistName ? ` menuntaskan umpan vertikal ${assistName} lewat` : ' melancarkan'} penyelesaian klinis yang ${scoreContext}.`,
      ]),
    };
  }

  if (rollTech >= 0.84) {
    return {
      goalType: 'VOLLEY_FIRST_TIME',
      goalTypeLabel: 'Tendangan Voli',
      assistType: assistName ? `Umpan Lambung ${assistName}` : 'Bola Pantul Kotak Penalti',
      narrative: pickRandom([
        `${timeTag} Penyelesaian akrobatik! Menyambut bola pantul di kotak penalti${assistName ? ` kiriman ${assistName}` : ''}, ${scorerName}${subTag} melepaskan tendangan voli langsung yang menghujam jala ${defendingClub.name}, ${scoreContext}.`,
        `${timeTag} Tanpa mengontrol bola lebih dulu, ${scorerName}${subTag} menyambar umpan${assistName ? ` ${assistName}` : ''} dengan sepakan voli keras yang ${scoreContext}.`,
      ]),
    };
  }

  return {
    goalType: 'PLACING_FINESSE',
    goalTypeLabel: 'Tembakan Placing',
    assistType: assistName ? `Umpan Terobosan ${assistName}` : 'Ruang Tembak Kotak Penalti',
    narrative: pickRandom([
      `${timeTag} Penyelesaian penuh perhitungan! ${assistName ? `Menerima umpan matang ${assistName} di tepi kotak penalti,` : 'Menemukan ruang tembak ideal,'} ${scorerName}${subTag} melepaskan tembakan placing melengkung ke tiang jauh yang tak terjangkau kiper ${defendingClub.name}, ${scoreContext}.`,
      `${timeTag} Aliran bola rapi ${scoringClub.name} diakhiri dengan sepakan placing mendatar nan terarah dari ${scorerName}${subTag}${assistName ? ` hasil kerja sama dengan ${assistName}` : ''}, ${scoreContext}.`,
    ]),
  };
}

// ============================================================================
// MORAL PEMAIN (TERMASUK DAMPAK FANATISME KANDANG) & EVOLUSI RATING
// ============================================================================

export function computeNextPlayerMorale(params: {
  player: Player;
  minutesPlayed: number;
  isStarter: boolean;
  matchRating: number;
  goals: number;
  assists: number;
  ownGoals: number;
  penaltiesConceded: number;
  yellowCard: boolean;
  redCard: boolean;
  isMotm: boolean;
  teamWon: boolean;
  teamDrew: boolean;
  teamOvrDiff: number;
  goalDiff: number;
  harmonyScore: number;
  leadershipComposure: number;
  isHomeTeam: boolean;
  supporterImpact: MatchSupporterImpact;
  philosophyEval?: ClubPhilosophyEvaluation;
  blunders?: number;
  defensiveContributionCount?: number;
  tacticalHighlights?: number;
}): number {
  const {
    player,
    minutesPlayed,
    isStarter,
    matchRating,
    goals,
    assists,
    ownGoals,
    penaltiesConceded,
    yellowCard,
    redCard,
    isMotm,
    teamWon,
    teamDrew,
    teamOvrDiff,
    goalDiff,
    harmonyScore,
    leadershipComposure,
    isHomeTeam,
    supporterImpact,
    philosophyEval,
  } = params;

  const currentMorale = clamp(player.morale ?? 68, 25, 98);
  const neutralBaseline = 68;
  const meanReversion = 0.22 * (neutralBaseline - currentMorale);

  let rawShift = 0;

  if (teamWon) {
    rawShift += teamOvrDiff < -3 ? 5.5 : 3.5;
    if (isHomeTeam) {
      rawShift += supporterImpact.homeWinMoraleBonus;
    }
  } else if (teamDrew) {
    rawShift += teamOvrDiff < -4 ? 2.2 : teamOvrDiff > 5 ? -1.5 : 0.6;
  } else {
    rawShift += teamOvrDiff > 5 ? -4.8 : teamOvrDiff < -4 ? -1.8 : -3.4;
    if (isHomeTeam && goalDiff <= -2) {
      rawShift -= supporterImpact.homeLossMoralePenalty;
    } else if (isHomeTeam) {
      rawShift -= supporterImpact.homeLossMoralePenalty * 0.45;
    }
  }

  if (minutesPlayed === 0) {
    if (player.baseOvr >= 81) rawShift -= 2.4;
    else if (player.baseOvr >= 75) rawShift -= 1.1;
    else rawShift -= 0.3;
  } else {
    if (!isStarter) {
      rawShift += 2.2;
    }
    rawShift += (matchRating - 6.0) * 2.1;
    rawShift += goals * 2.4 + assists * 1.7;
    if (isMotm) rawShift += 3.5;
    if (redCard) rawShift -= 6.5;
    if (ownGoals > 0) rawShift -= ownGoals * 7.5;
    if (penaltiesConceded > 0) rawShift -= penaltiesConceded * 4.5;
    if (yellowCard) rawShift -= 0.8;
    const blunderCount = params.blunders ?? 0;
    if (blunderCount > 0) rawShift -= blunderCount * 4.5;
    const defCount = params.defensiveContributionCount ?? 0;
    if (defCount >= 2) rawShift += Math.min(2.4, defCount * 0.45);
    const tacCount = params.tacticalHighlights ?? 0;
    if (tacCount > 0) rawShift += Math.min(1.6, tacCount * 0.55);
  }

  rawShift += (harmonyScore - 65) * 0.08;
  rawShift += leadershipComposure * 0.35;
  rawShift += philosophyEval?.moraleDriftMod ?? 0;
  rawShift += sampleGaussian(1.4);

  if (philosophyEval?.tier === 'BENTURAN_FILOSOFI' && !teamWon && rawShift < 0) {
    rawShift *= 2;
  }

  if (currentMorale < 48) {
    if (rawShift < 0) rawShift *= 0.42;
    else rawShift *= 1.35;
  } else if (currentMorale > 88 && rawShift > 0) {
    rawShift *= 0.45;
  }

  const nextMorale = currentMorale + meanReversion + rawShift;
  return Math.round(clamp(nextMorale, 25, 98));
}

function computeAntiInflationOvrDelta(params: {
  slot: EvaluatedPlayerSlot;
  minutesPlayed: number;
  goals: number;
  assists: number;
  ownGoals: number;
  penaltiesConceded: number;
  yellowCard: boolean;
  redCard: boolean;
  isMotm: boolean;
  teamCleanSheet: boolean;
  perfStats?: PlayerMatchPerformanceStats;
}): number {
  const {
    slot,
    minutesPlayed,
    goals,
    assists,
    ownGoals,
    penaltiesConceded,
    yellowCard,
    redCard,
    isMotm,
    teamCleanSheet,
    perfStats,
  } = params;

  const p = slot.player;
  if (p.originClubId === 'academy' || minutesPlayed < 15) return 0;

  const minuteFactor = clamp(minutesPlayed / 90, 0.2, 1.0);
  const effectiveRating = perfStats?.finalRating ?? slot.matchRating;
  const ratingDiff = effectiveRating - 6.0;

  let ageBaseline = 0;
  let growthSensitivity = 0.024;
  if (p.age <= 21) {
    ageBaseline = 0.018;
    growthSensitivity = 0.036;
  } else if (p.age <= 24) {
    ageBaseline = 0.008;
    growthSensitivity = 0.028;
  } else if (p.age <= 29) {
    ageBaseline = -0.004;
    growthSensitivity = 0.021;
  } else if (p.age <= 32) {
    ageBaseline = -0.018;
    growthSensitivity = 0.018;
  } else {
    ageBaseline = -0.034;
    growthSensitivity = 0.015;
  }

  let rawDelta = (ageBaseline + ratingDiff * growthSensitivity) * minuteFactor;

  if (isMotm) rawDelta += 0.035;
  rawDelta += goals * 0.016 + assists * 0.012;
  if (teamCleanSheet && ['GK', 'CB', 'LB', 'RB'].includes(slot.assignedPos)) {
    rawDelta += 0.01;
  }

  if (perfStats) {
    const isDefOrMid = ['CB', 'LB', 'RB', 'CDM', 'CM', 'CAM', 'LW', 'RW'].includes(
      slot.assignedPos
    );
    const defActions =
      perfStats.interceptions + perfStats.clearances + perfStats.shotsBlocked;
    if (isDefOrMid && defActions >= 2) {
      rawDelta += Math.min(0.028, defActions * 0.006);
    }
    if (isDefOrMid && perfStats.tacticalHighlights > 0) {
      rawDelta += Math.min(0.022, perfStats.tacticalHighlights * 0.008);
    }
    if (perfStats.blunders > 0) {
      rawDelta -= perfStats.blunders * 0.065;
    }
  }

  if (redCard) rawDelta -= 0.095;
  if (ownGoals > 0) rawDelta -= ownGoals * 0.085;
  if (penaltiesConceded > 0) rawDelta -= penaltiesConceded * 0.055;
  if (yellowCard) rawDelta -= 0.012;

  if (rawDelta > 0) {
    if (p.baseOvr >= 92) rawDelta *= 0.12;
    else if (p.baseOvr >= 89) rawDelta *= 0.28;
    else if (p.baseOvr >= 86) rawDelta *= 0.52;
    else if (p.baseOvr >= 83) rawDelta *= 0.78;
  } else if (rawDelta < 0 && p.baseOvr >= 89) {
    rawDelta *= 1.15;
  }

  return Number(clamp(rawDelta, -0.18, 0.16).toFixed(3));
}

function buildTeamPlayerStatLines(params: {
  participants: EvaluatedPlayerSlot[];
  substitutions: MatchSubstitutionEvent[];
  goals: GoalEvent[];
  events: DisciplineInjuryEvent[];
  teamId: string;
  teamStats: TeamMatchStatistics;
  teamGoalsFor: number;
  teamGoalsAgainst: number;
  teamWon: boolean;
  teamDrew: boolean;
  blunderEvent?: BlunderEvent | null;
  defensiveCredits?: Record<string, number>;
  gkSweeperSuccessIds?: Set<string>;
}): PlayerMatchStatLine[] {
  const {
    participants,
    substitutions,
    goals,
    events,
    teamId,
    teamStats,
    teamGoalsFor,
    teamGoalsAgainst,
    teamWon,
    teamDrew,
    blunderEvent,
    defensiveCredits,
    gkSweeperSuccessIds,
  } = params;

  const goalMargin = teamGoalsFor - teamGoalsAgainst;

  const outfieldParticipants = participants.filter((s) => s.assignedPos !== 'GK');
  const shotWeights = outfieldParticipants.map((s) => {
    const mins = Math.max(5, s.exitedMinute - s.enteredMinute);
    const roleW = ['ST', 'CF'].includes(s.assignedPos)
      ? 3.2
      : ['LW', 'RW', 'CAM'].includes(s.assignedPos)
      ? 2.3
      : ['CM'].includes(s.assignedPos)
      ? 1.1
      : 0.45;
    return roleW * (mins / 90);
  });
  const totalShotW = Math.max(0.1, shotWeights.reduce((a, b) => a + b, 0));

  const foulWeights = outfieldParticipants.map((s) => {
    const mins = Math.max(5, s.exitedMinute - s.enteredMinute);
    const roleW = ['CDM', 'CB', 'LB', 'RB'].includes(s.assignedPos) ? 1.8 : 1.0;
    return roleW * s.aggressionFactor * (mins / 90);
  });
  const totalFoulW = Math.max(0.1, foulWeights.reduce((a, b) => a + b, 0));

  return participants.map((slot) => {
    const pid = slot.player.id;
    const minutesPlayed = Math.max(1, slot.exitedMinute - slot.enteredMinute);

    const subIn = substitutions.find((sub) => sub.playerInId === pid);
    const subOut = substitutions.find((sub) => sub.playerOutId === pid);

    const nonPenGoals = goals.filter(
      (g) => g.teamId === teamId && g.scorerId === pid && !g.isOwnGoal && !g.isPenalty
    ).length;
    const penGoals = goals.filter(
      (g) => g.teamId === teamId && g.scorerId === pid && g.isPenalty
    ).length;
    const totalPlayerGoals = nonPenGoals + penGoals;

    const pAssists = goals.filter(
      (g) => g.teamId === teamId && g.assistId === pid && !g.isOwnGoal
    ).length;

    const ownGoalsCommitted = goals.filter(
      (g) => g.isOwnGoal && g.scorerId === pid
    ).length;
    const penaltiesConceded = goals.filter(
      (g) => g.isPenalty && g.concededPenaltyById === pid
    ).length;

    const yellowCard = events.some(
      (e) => e.playerId === pid && e.type === 'YELLOW_CARD'
    );
    const redCard = events.some(
      (e) => e.playerId === pid && e.type === 'RED_CARD'
    );

    const outIdx = outfieldParticipants.findIndex((o) => o.player.id === pid);
    const shareShot = outIdx >= 0 ? shotWeights[outIdx] / totalShotW : 0;
    const shareFoul = outIdx >= 0 ? foulWeights[outIdx] / totalFoulW : 0;

    const estShotsOnTarget =
      slot.assignedPos === 'GK'
        ? 0
        : Math.max(
            totalPlayerGoals,
            Math.round(teamStats.shotsOnTarget * shareShot)
          );
    const estShots =
      slot.assignedPos === 'GK'
        ? 0
        : Math.max(
            estShotsOnTarget,
            Math.round(teamStats.shots * shareShot)
          );

    const estFouls =
      slot.assignedPos === 'GK'
        ? 0
        : Math.max(
            (yellowCard ? 1 : 0) + (redCard ? 1 : 0) + penaltiesConceded,
            Math.round(teamStats.fouls * shareFoul)
          );

    const gkSaves = slot.assignedPos === 'GK' ? teamStats.saves : 0;
    const keyDuelsWon =
      slot.assignedPos === 'GK'
        ? 0
        : Math.max(
            0,
            Math.round(
              (minutesPlayed / 90) *
                clamp(3.2 + slot.h2hDelta * 0.45 + sampleGaussian(0.7), 0, 11)
            )
          );

    let rating = 6.0;
    const timeWeight = clamp(minutesPlayed / 90, 0.35, 1.0);
    const harmonyRatingMod = (slot.harmonyScore - 65) * 0.014 * timeWeight;
    const moraleRatingMod = (slot.moraleScore - 68) * 0.008 * timeWeight;

    if (slot.assignedPos === 'GK') {
      const saveContribution = Math.min(1.65, gkSaves * 0.22);
      const concededPenalty = teamGoalsAgainst * 0.42;
      const cleanSheetBonus =
        teamGoalsAgainst === 0 ? (gkSaves >= 2 ? 0.45 : 0.2) : 0;
      const sweeperBonus = gkSweeperSuccessIds?.has(pid) ? 0.18 : 0;
      rating +=
        saveContribution -
        concededPenalty +
        cleanSheetBonus +
        sweeperBonus +
        harmonyRatingMod +
        moraleRatingMod +
        (teamWon ? 0.2 : teamDrew ? 0.04 : -0.1);
    } else if (['CB', 'LB', 'RB'].includes(slot.assignedPos)) {
      const duelMod = clamp(slot.h2hDelta * 0.085, -0.95, 0.9) * timeWeight;
      const cleanSheetMod =
        (teamGoalsAgainst === 0 ? 0.55 : -teamGoalsAgainst * 0.22) * timeWeight;
      const defActionCount = defensiveCredits?.[pid] ?? 0;
      const defCreditBonus =
        defActionCount > 0 ? clamp(0.35 + (defActionCount - 1) * 0.25, 0.35, 0.85) : 0;
      rating +=
        duelMod +
        cleanSheetMod +
        defCreditBonus +
        harmonyRatingMod +
        moraleRatingMod +
        nonPenGoals * 1.45 +
        penGoals * 0.9 +
        pAssists * 0.9 +
        (teamWon ? 0.25 : teamDrew ? 0.05 : -0.15) * timeWeight;
    } else if (['CDM', 'CM', 'CAM'].includes(slot.assignedPos)) {
      const duelMod = clamp(slot.h2hDelta * 0.095, -0.95, 0.95) * timeWeight;
      const controlMod =
        ((teamStats.passAccuracy - 78) * 0.02 + (teamStats.possession - 50) * 0.012) *
        timeWeight;
      const defActionCount = defensiveCredits?.[pid] ?? 0;
      const defCreditBonus =
        defActionCount > 0 && (slot.assignedPos === 'CDM' || slot.assignedPos === 'CM')
          ? clamp(0.35 + (defActionCount - 1) * 0.22, 0.35, 0.85)
          : 0;
      rating +=
        duelMod +
        controlMod +
        defCreditBonus +
        harmonyRatingMod +
        moraleRatingMod +
        nonPenGoals * 1.3 +
        penGoals * 0.85 +
        pAssists * 0.9 +
        (teamWon ? 0.25 : teamDrew ? 0.05 : -0.15) * timeWeight;
    } else {
      const duelMod = clamp(slot.h2hDelta * 0.08, -0.85, 0.85) * timeWeight;
      const missedChancesPenalty =
        totalPlayerGoals === 0 && teamStats.bigChances >= 3 && minutesPlayed >= 60
          ? -0.35
          : 0;
      rating +=
        duelMod +
        missedChancesPenalty +
        harmonyRatingMod +
        moraleRatingMod +
        nonPenGoals * 1.3 +
        penGoals * 0.85 +
        pAssists * 0.85 +
        (teamWon ? 0.25 : teamDrew ? 0.05 : -0.15) * timeWeight;
    }

    if ((teamWon || teamDrew) && slot.isCaptain) rating += 0.15;
    if ((teamWon || teamDrew) && slot.isViceCaptain) rating += 0.1;
    if (goalMargin <= -3) rating -= 0.35 * timeWeight;

    if (ownGoalsCommitted > 0) rating -= ownGoalsCommitted * 2.2;
    if (penaltiesConceded > 0) rating -= penaltiesConceded * 1.35;
    if (yellowCard) rating -= 0.4;
    if (redCard) rating -= 2.4;
    if (blunderEvent && blunderEvent.playerId === pid && blunderEvent.teamId === teamId) {
      rating -= blunderEvent.ratingPenalty;
    }

    rating += sampleGaussian(0.1);
    slot.matchRating = Number(clamp(rating, 1.0, 10.0).toFixed(1));

    return {
      playerId: pid,
      playerName: slot.player.name,
      teamId,
      assignedPos: slot.assignedPos,
      isStarter: !slot.isSubstitute,
      isCaptain: slot.isCaptain,
      isViceCaptain: slot.isViceCaptain,
      minutesPlayed,
      subInMinute: subIn?.minute,
      subOutMinute: subOut?.minute,
      subReason: subOut?.reason ?? subIn?.reason,
      goals: totalPlayerGoals,
      assists: pAssists,
      shots: estShots,
      shotsOnTarget: estShotsOnTarget,
      keyDuelsWon,
      foulsCommitted: estFouls,
      saves: gkSaves,
      goalsConceded: slot.assignedPos === 'GK' ? teamGoalsAgainst : 0,
      yellowCard,
      redCard,
      ownGoals: ownGoalsCommitted,
      harmonyScore: slot.harmonyScore,
      moraleBefore: slot.moraleScore,
      moraleAfter: slot.moraleScore,
      matchRating: slot.matchRating,
      ovrDelta: 0,
    };
  });
}

function computeOrnsteinUhlenbeckNextForm(
  slot: EvaluatedPlayerSlot,
  matchRating: number,
  minutesPlayed: number
): number {
  const currentForm = clamp(slot.player.form ?? 0, -4, 4);
  const theta = 0.28;
  const sigma = 0.4;
  const gaussianNoise = sampleGaussian(0.45);

  const exposure = clamp(minutesPlayed / 90, 0.25, 1.0);
  const ratingDelta = (matchRating - 6.0) * 0.38 * exposure;
  const nextForm =
    currentForm + theta * (0 - currentForm) + ratingDelta + sigma * gaussianNoise;

  return Number(clamp(nextForm, -4.0, 4.0).toFixed(2));
}

export function rollCauseBasedInjury(params: {
  path: 'NON_CONTACT' | 'CONTACT';
  playerName?: string;
  stamina?: number;
  age?: number;
  weather?: MatchWeatherCondition;
  contactSubCause?: 'TACKLE_IMPACT' | 'AERIAL_COLLISION';
  nonContactSubCause?: 'MUSCLE_OVEREXERTION' | 'PITCH_SLIP_TWIST';
  rng?: () => number;
}): DetailedInjuryReport {
  const rng = params.rng ?? Math.random;
  const pName = params.playerName ?? 'Pemain';
  const stamina = params.stamina ?? 75;
  const age = params.age ?? 25;
  const weather = params.weather;

  if (params.path === 'NON_CONTACT') {
    let slipChance =
      weather === 'HEAVY_DOWNPOUR'
        ? 0.62
        : weather === 'LIGHT_RAIN_SLICK'
          ? 0.46
          : 0.12;
    if (stamina < 58 && age >= 31) {
      slipChance *= 0.6;
    }
    const cause: InjuryCauseType =
      params.nonContactSubCause ??
      (rng() < slipChance ? 'PITCH_SLIP_TWIST' : 'MUSCLE_OVEREXERTION');

    const roll = rng();
    let severity: InjurySeverityTier;
    let matchesOut: number;
    if (roll < 0.6) {
      severity = 'MINOR_1';
      matchesOut = 1;
    } else if (roll < 0.92) {
      severity = 'MODERATE_2_4';
      matchesOut = 2 + Math.floor(rng() * 3); // 2-4 laga
    } else {
      severity = 'SEVERE_5_10';
      matchesOut = 5 + Math.floor(rng() * 4); // 5-8 laga
    }

    if (cause === 'PITCH_SLIP_TWIST') {
      const diagnosisLabel =
        severity === 'MINOR_1'
          ? 'Keseleo Ringan Akibat Tumpuan Licin'
          : severity === 'MODERATE_2_4'
            ? 'Cedera Pergelangan / Lutut Terpelintir'
            : 'Cedera Ligamen Lutut Akibat Permukaan Licin';
      const commentaryNote =
        severity === 'MINOR_1'
          ? `${pName} terpeleset saat memutar badan di rumput basah dan merasakan nyeri ringan pada tumpuannya.`
          : severity === 'MODERATE_2_4'
            ? `${pName} salah menapak di permukaan lapangan yang licin hingga lututnya terpelintir dan harus ditarik keluar.`
            : `Momen mengkhawatirkan! Kaki tumpuan ${pName} selip keras di rumput basah tanpa kontak lawan, memicu indikasi cedera ligamen serius.`;
      return { cause, severity, diagnosisLabel, matchesOut, commentaryNote };
    }

    const diagnosisLabel =
      severity === 'MINOR_1'
        ? 'Ketegangan Hamstring Tingkat 1'
        : severity === 'MODERATE_2_4'
          ? 'Cedera Otot Hamstring Tingkat 2'
          : 'Robekan Otot Hamstring / Betis Serius';
    const commentaryNote =
      severity === 'MINOR_1'
        ? `${pName} langsung memegangi paha belakangnya usai sprint intensitas tinggi dan meminta perhatian tim medis.`
        : severity === 'MODERATE_2_4'
          ? `Beban kelelahan memakan korban! Otot paha ${pName} tertarik cukup keras saat mengejar bola terobosan.`
          : `Petaka non-kontak di tengah laga! ${pName} ambruk memegangi otot betis dan paha belakang akibat kelelahan ekstrem dan tak sanggup menapak.`;
    return { cause, severity, diagnosisLabel, matchesOut, commentaryNote };
  }

  // PATH 2: CONTACT ('TACKLE_IMPACT' | 'AERIAL_COLLISION')
  const cause: InjuryCauseType =
    params.contactSubCause ??
    (rng() < 0.72 ? 'TACKLE_IMPACT' : 'AERIAL_COLLISION');

  const roll = rng();
  let severity: InjurySeverityTier;
  let matchesOut: number;
  if (roll < 0.58) {
    severity = 'MINOR_1';
    matchesOut = 1;
  } else if (roll < 0.9) {
    severity = 'MODERATE_2_4';
    matchesOut = 2 + Math.floor(rng() * 3); // 2-4 laga
  } else {
    severity = 'SEVERE_5_10';
    matchesOut = 5 + Math.floor(rng() * 6); // 5-10 laga
  }

  if (cause === 'AERIAL_COLLISION') {
    const diagnosisLabel =
      severity === 'MINOR_1'
        ? 'Memar Bahu / Benturan Duel Udara'
        : severity === 'MODERATE_2_4'
          ? 'Cedera Bahu & Gegar Ringan Duel Udara'
          : 'Dislokasi Bahu / Benturan Keras Duel Udara';
    const commentaryNote =
      severity === 'MINOR_1'
        ? `${pName} mendapat perawatan medis usai berbenturan bahu cukup keras saat melompat dalam duel udara.`
        : severity === 'MODERATE_2_4'
          ? `${pName} mendarat dengan posisi bahu kurang sempurna setelah beradu badan di udara dan tampak kesakitan.`
          : `Tabrakan keras di udara! ${pName} langsung ditandu keluar lapangan setelah benturan fatal yang mencederai bahunya.`;
    return { cause, severity, diagnosisLabel, matchesOut, commentaryNote };
  }

  const diagnosisLabel =
    severity === 'MINOR_1'
      ? 'Memar Pergelangan Kaki Akibat Tekel'
      : severity === 'MODERATE_2_4'
        ? 'Keseleo Pergelangan Kaki (Ankle Sprain)'
        : 'Cedera Ligamen Engkel / Tulang Kering Serius';
  const commentaryNote =
    severity === 'MINOR_1'
      ? `${pName} mengerang kesakitan usai menerima hantaman tekel keras lawan pada pergelangan kakinya.`
      : severity === 'MODERATE_2_4'
        ? `Tim medis bergegas masuk! Pergelangan kaki ${pName} tertekuk setelah tersapu tekel terlambat lawan.`
        : `Hantaman tekel yang sangat telak! ${pName} langsung memberi isyarat pergantian sambil memegangi engkelnya dan harus meninggalkan lapangan dengan tandu.`;
  return { cause, severity, diagnosisLabel, matchesOut, commentaryNote };
}

export function resolveCardInfractionAndSuspension(params: {
  cardKind: 'YELLOW' | 'SECOND_YELLOW' | 'RED';
  minute: number;
  isPitchBrawl?: boolean;
  isDogso?: boolean;
  aggression?: number;
  isDerbyOrRivalry?: boolean;
  scoreDiffAbs?: number;
  rng?: () => number;
}): DetailedCardIncident {
  const rng = params.rng ?? Math.random;
  const aggression = params.aggression ?? 65;
  const scoreDiffAbs = params.scoreDiffAbs ?? 2;

  if (params.cardKind === 'RED') {
    if (params.isPitchBrawl) {
      return {
        cause: 'VIOLENT_CONDUCT_BRAWL',
        cardKind: 'RED',
        suspensionMatches: rng() < 0.45 ? 4 : 3,
        disciplineLabel: 'Keributan & Perilaku Kekerasan Lapangan',
      };
    }
    if (params.isDogso) {
      return {
        cause: 'TACTICAL_CYNICAL_FOUL',
        cardKind: 'RED',
        suspensionMatches: 1,
        disciplineLabel: 'Pelanggaran Terakhir Menggagalkan Peluang Gol Bersih',
      };
    }
    if (aggression >= 75 || params.isDerbyOrRivalry) {
      return {
        cause: 'SERIOUS_FOUL_PLAY',
        cardKind: 'RED',
        suspensionMatches: 2,
        disciplineLabel: 'Pelanggaran Berbahaya & Tekel Brutal',
      };
    }
    if (rng() < 0.42) {
      return {
        cause: 'TACTICAL_CYNICAL_FOUL',
        cardKind: 'RED',
        suspensionMatches: 1,
        disciplineLabel: 'Pelanggaran Terakhir Menggagalkan Peluang Gol Bersih',
      };
    }
    return {
      cause: 'SERIOUS_FOUL_PLAY',
      cardKind: 'RED',
      suspensionMatches: 2,
      disciplineLabel: 'Pelanggaran Berbahaya & Tekel Brutal',
    };
  }

  if (params.cardKind === 'SECOND_YELLOW') {
    const r = rng();
    if (params.minute >= 78 && scoreDiffAbs <= 1 && r < 0.25) {
      return {
        cause: 'DISSENT_TIME_WASTING',
        cardKind: 'SECOND_YELLOW',
        suspensionMatches: 1,
        disciplineLabel: 'Kartu Kuning Kedua: Protes Keras / Mengulur Waktu',
      };
    }
    if (r < 0.5) {
      return {
        cause: 'TACTICAL_CYNICAL_FOUL',
        cardKind: 'SECOND_YELLOW',
        suspensionMatches: 1,
        disciplineLabel: 'Kartu Kuning Kedua: Pelanggaran Taktis Penghenti Serangan',
      };
    }
    return {
      cause: 'RECKLESS_LATE_TACKLE',
      cardKind: 'SECOND_YELLOW',
      suspensionMatches: 1,
      disciplineLabel: 'Kartu Kuning Kedua: Tekel Terlambat Sembrono',
    };
  }

  // Single YELLOW
  const r = rng();
  if (params.minute >= 78 && scoreDiffAbs <= 1 && r < 0.36) {
    return {
      cause: 'DISSENT_TIME_WASTING',
      cardKind: 'YELLOW',
      suspensionMatches: 0,
      disciplineLabel: 'Protes Keras Wasit / Mengulur Waktu di Menit Akhir',
    };
  }
  if (r < 0.48) {
    return {
      cause: 'TACTICAL_CYNICAL_FOUL',
      cardKind: 'YELLOW',
      suspensionMatches: 0,
      disciplineLabel: 'Pelanggaran Taktis Menghentikan Serangan Balik',
    };
  }
  return {
    cause: 'RECKLESS_LATE_TACKLE',
    cardKind: 'YELLOW',
    suspensionMatches: 0,
    disciplineLabel: 'Tekel Terlambat & Pelanggaran Keras',
  };
}

export function computeBalancedSeasonAwards(
  candidates: PlayerSeasonAwardCandidate[],
  totalSeasonMatches = 38
): SeasonAwardResult[] {
  const safeTotalMatches = Math.max(1, totalSeasonMatches);

  const computeReliabilityMultiplier = (appearances: number): number => {
    const appearanceRatio = clamp(
      appearances / Math.max(1, safeTotalMatches * 0.85),
      0,
      1
    );
    return Number((0.82 + 0.18 * appearanceRatio).toFixed(4));
  };

  const selectQualifiedPool = (
    pool: PlayerSeasonAwardCandidate[],
    primaryRatio: number,
    requireMinutesGate: boolean
  ): { qualified: PlayerSeasonAwardCandidate[]; thresholdApps: number } => {
    const primaryMinApps = Math.max(
      Math.min(10, safeTotalMatches),
      Math.ceil(safeTotalMatches * primaryRatio)
    );
    const primaryMinMinutes = safeTotalMatches * 42;
    const primaryFiltered = pool.filter(
      (c) =>
        c.appearances >= primaryMinApps &&
        (!requireMinutesGate || c.minutesPlayed >= primaryMinMinutes)
    );
    if (primaryFiltered.length > 0) {
      return { qualified: primaryFiltered, thresholdApps: primaryMinApps };
    }

    const step45Apps = Math.max(10, Math.ceil(safeTotalMatches * 0.45));
    const step45Filtered = pool.filter((c) => c.appearances >= step45Apps);
    if (step45Filtered.length > 0) {
      return { qualified: step45Filtered, thresholdApps: step45Apps };
    }

    const step30Apps = Math.max(10, Math.ceil(safeTotalMatches * 0.3));
    const step30Filtered = pool.filter((c) => c.appearances >= step30Apps);
    if (step30Filtered.length > 0) {
      return { qualified: step30Filtered, thresholdApps: step30Apps };
    }

    const floor10Filtered = pool.filter((c) => c.appearances >= 10);
    return { qualified: floor10Filtered, thresholdApps: 10 };
  };

  const scoreOverallSeasonCandidate = (c: PlayerSeasonAwardCandidate) => {
    const mult = computeReliabilityMultiplier(c.appearances);
    const isDefOrCdm = ['CB', 'LB', 'RB', 'CDM'].includes(c.position);
    const ratingScore = Math.max(0, c.avgRating - 6.0) * 20;
    const attackScore = c.goals * 1.45 + c.assists * 1.25;
    const defScore = isDefOrCdm
      ? c.interceptions * 0.22 +
        c.clearances * 0.15 +
        c.shotsBlocked * 0.28 +
        c.cleanSheets * 0.65
      : c.interceptions * 0.16 + c.clearances * 0.12;
    const gkScore =
      c.position === 'GK' ? c.cleanSheets * 1.2 + c.saves * 0.11 : 0;
    const consistencyScore =
      c.tacticalHighlights * 0.38 +
      (c.motmCount ?? 0) * 1.65 +
      (c.appearances / safeTotalMatches) * 9.0;
    const penalty = (c.redCards ?? 0) * 2.5 + (c.blunders ?? 0) * 1.8;
    const raw = Math.max(
      0,
      ratingScore + attackScore + defScore + gkScore + consistencyScore - penalty
    );
    return {
      score: Number((raw * mult).toFixed(2)),
      mult,
    };
  };

  // 1. PLAYER_OF_THE_SEASON
  const formatPotsStatLine = (c: PlayerSeasonAwardCandidate) => {
    const isDefOrCdm = ['CB', 'LB', 'RB', 'CDM'].includes(c.position);
    if (c.position === 'GK') {
      return `${c.cleanSheets} CS • ${c.saves} Save • Rtg ${c.avgRating.toFixed(2)}`;
    }
    if (isDefOrCdm) {
      return `${c.tacticalHighlights} Duel • ${c.goals}G ${c.assists}A • Rtg ${c.avgRating.toFixed(2)}`;
    }
    return `${c.appearances} Laga • Rtg ${c.avgRating.toFixed(2)} • ${c.goals}G ${c.assists}A`;
  };

  const potsPool = selectQualifiedPool(candidates, 0.6, true);
  const potsSource =
    potsPool.qualified.length > 0 ? potsPool.qualified : candidates;
  const potsRanked = potsSource
    .map((c) => {
      const { score, mult } = scoreOverallSeasonCandidate(c);
      return { c, score, mult };
    })
    .sort(
      (a, b) =>
        b.score - a.score ||
        b.c.avgRating - a.c.avgRating ||
        b.c.appearances - a.c.appearances
    );

  const potsTop = potsRanked[0];
  const potsResult: SeasonAwardResult = {
    awardKey: 'PLAYER_OF_THE_SEASON',
    awardLabel: 'Pemain Terbaik Musim Ini',
    winner: potsTop?.c ?? null,
    runnerUp: potsRanked[1]?.c ?? null,
    score: potsTop?.score ?? 0,
    qualificationThresholdUsed: potsPool.thresholdApps,
    reliabilityMultiplierApplied: potsTop?.mult ?? 1,
    summaryStatLine: potsTop
      ? formatPotsStatLine(potsTop.c)
      : 'Belum ada kandidat memenuhi syarat',
    topRankedCandidates: potsRanked.slice(0, 5).map((entry) => ({
      candidate: entry.c,
      score: entry.score,
      summaryStatLine: formatPotsStatLine(entry.c),
    })),
  };

  // 2. GOLDEN_BOOT (tie-breaker: per-90 efficiency when appearances >= min(15, safeTotalMatches))
  const minTieApps = Math.min(15, safeTotalMatches);
  const bootRanked = [...candidates].sort((a, b) => {
    if (b.goals !== a.goals) return b.goals - a.goals;
    const aMin = a.appearances >= minTieApps;
    const bMin = b.appearances >= minTieApps;
    if (aMin !== bMin) return bMin ? 1 : -1;
    const aPer90 = a.minutesPlayed > 0 ? (a.goals * 90) / a.minutesPlayed : 0;
    const bPer90 = b.minutesPlayed > 0 ? (b.goals * 90) / b.minutesPlayed : 0;
    if (Math.abs(bPer90 - aPer90) > 0.0001) return bPer90 - aPer90;
    if (b.assists !== a.assists) return b.assists - a.assists;
    return b.avgRating - a.avgRating;
  });
  const bootWinner = bootRanked[0] ?? null;
  const bootPer90 =
    bootWinner && bootWinner.minutesPlayed > 0
      ? ((bootWinner.goals * 90) / bootWinner.minutesPlayed).toFixed(2)
      : '0.00';

  const bootResult: SeasonAwardResult = {
    awardKey: 'GOLDEN_BOOT',
    awardLabel: 'Sepatu Emas (Top Skor)',
    winner: bootWinner,
    runnerUp: bootRanked[1] ?? null,
    score: bootWinner?.goals ?? 0,
    qualificationThresholdUsed: minTieApps,
    reliabilityMultiplierApplied: 1,
    summaryStatLine: bootWinner
      ? `${bootWinner.goals} Gol (${bootPer90}/90m) • ${bootWinner.appearances} Laga`
      : 'Belum ada kandidat',
  };

  // 3. PLAYMAKER_AWARD (tie-breaker: per-90 efficiency when appearances >= min(15, safeTotalMatches))
  const playmakerRanked = [...candidates].sort((a, b) => {
    if (b.assists !== a.assists) return b.assists - a.assists;
    const aMin = a.appearances >= minTieApps;
    const bMin = b.appearances >= minTieApps;
    if (aMin !== bMin) return bMin ? 1 : -1;
    const aPer90 = a.minutesPlayed > 0 ? (a.assists * 90) / a.minutesPlayed : 0;
    const bPer90 = b.minutesPlayed > 0 ? (b.assists * 90) / b.minutesPlayed : 0;
    if (Math.abs(bPer90 - aPer90) > 0.0001) return bPer90 - aPer90;
    if (b.tacticalHighlights !== a.tacticalHighlights) {
      return b.tacticalHighlights - a.tacticalHighlights;
    }
    return b.avgRating - a.avgRating;
  });
  const playmakerWinner = playmakerRanked[0] ?? null;
  const playmakerPer90 =
    playmakerWinner && playmakerWinner.minutesPlayed > 0
      ? ((playmakerWinner.assists * 90) / playmakerWinner.minutesPlayed).toFixed(2)
      : '0.00';

  const playmakerResult: SeasonAwardResult = {
    awardKey: 'PLAYMAKER_AWARD',
    awardLabel: 'Playmaker Terbaik',
    winner: playmakerWinner,
    runnerUp: playmakerRanked[1] ?? null,
    score: playmakerWinner?.assists ?? 0,
    qualificationThresholdUsed: minTieApps,
    reliabilityMultiplierApplied: 1,
    summaryStatLine: playmakerWinner
      ? `${playmakerWinner.assists} Assist (${playmakerPer90}/90m) • ${playmakerWinner.appearances} Laga`
      : 'Belum ada kandidat',
  };

  // 4. BEST_DEFENDER
  const pureDefenders = candidates.filter((c) =>
    ['CB', 'LB', 'RB'].includes(c.position)
  );
  const defSourcePool =
    pureDefenders.length > 0
      ? pureDefenders
      : candidates.filter((c) => ['CB', 'LB', 'RB', 'CDM'].includes(c.position));
  const defPool = selectQualifiedPool(defSourcePool, 0.6, true);
  const defQualified =
    defPool.qualified.length > 0 ? defPool.qualified : defSourcePool;
  const defRanked = defQualified
    .map((c) => {
      const mult = computeReliabilityMultiplier(c.appearances);
      const raw = Math.max(
        0,
        (c.avgRating - 6.0) * 16 +
          c.interceptions * 0.9 +
          c.clearances * 0.75 +
          c.shotsBlocked * 1.15 +
          c.cleanSheets * 1.4 +
          c.tacticalHighlights * 0.45 +
          c.goals * 0.85 +
          c.assists * 0.65 -
          (c.blunders ?? 0) * 2.2 -
          (c.redCards ?? 0) * 2.0
      );
      return { c, score: Number((raw * mult).toFixed(2)), mult };
    })
    .sort((a, b) => b.score - a.score || b.c.appearances - a.c.appearances);

  const defTop = defRanked[0];
  const defResult: SeasonAwardResult = {
    awardKey: 'BEST_DEFENDER',
    awardLabel: 'Bek Terbaik Musim Ini',
    winner: defTop?.c ?? null,
    runnerUp: defRanked[1]?.c ?? null,
    score: defTop?.score ?? 0,
    qualificationThresholdUsed: defPool.thresholdApps,
    reliabilityMultiplierApplied: defTop?.mult ?? 1,
    summaryStatLine: defTop
      ? `${defTop.c.interceptions} Int • ${defTop.c.clearances} Sapuan • ${defTop.c.shotsBlocked} Blok • Rtg ${defTop.c.avgRating.toFixed(2)}`
      : 'Belum ada kandidat memenuhi syarat',
  };

  // 5. BEST_MIDFIELDER (CDM, CM, CAM)
  const midSourcePool = candidates.filter((c) =>
    ['CDM', 'CM', 'CAM'].includes(c.position)
  );
  const midPool = selectQualifiedPool(midSourcePool, 0.6, true);
  const midQualified =
    midPool.qualified.length > 0 ? midPool.qualified : midSourcePool;
  const midRanked = midQualified
    .map((c) => {
      const mult = computeReliabilityMultiplier(c.appearances);
      const isHolding = c.position === 'CDM';
      const raw = Math.max(
        0,
        (c.avgRating - 6.0) * 18 +
          c.assists * 1.9 +
          c.goals * 1.6 +
          c.tacticalHighlights * 0.48 +
          c.interceptions * (isHolding ? 0.55 : 0.25) +
          c.clearances * (isHolding ? 0.35 : 0.1) +
          (c.motmCount ?? 0) * 1.8 -
          (c.blunders ?? 0) * 2.0 -
          (c.redCards ?? 0) * 2.2
      );
      return { c, score: Number((raw * mult).toFixed(2)), mult };
    })
    .sort((a, b) => b.score - a.score || b.c.appearances - a.c.appearances);

  const midTop = midRanked[0];
  const midResult: SeasonAwardResult = {
    awardKey: 'BEST_MIDFIELDER',
    awardLabel: 'Gelandang Terbaik Musim Ini',
    winner: midTop?.c ?? null,
    runnerUp: midRanked[1]?.c ?? null,
    score: midTop?.score ?? 0,
    qualificationThresholdUsed: midPool.thresholdApps,
    reliabilityMultiplierApplied: midTop?.mult ?? 1,
    summaryStatLine: midTop
      ? `${midTop.c.goals}G ${midTop.c.assists}A • ${midTop.c.tacticalHighlights} Duel • Rtg ${midTop.c.avgRating.toFixed(2)}`
      : 'Belum ada kandidat memenuhi syarat',
  };

  // 6. GOLDEN_GLOVE
  const gkCandidates = candidates.filter((c) => c.position === 'GK');
  const gkPool = selectQualifiedPool(gkCandidates, 0.6, true);
  const gkQualified =
    gkPool.qualified.length > 0 ? gkPool.qualified : gkCandidates;
  const gkRanked = gkQualified
    .map((c) => {
      const mult = computeReliabilityMultiplier(c.appearances);
      const gaPerMatch =
        c.goalsConceded !== undefined && c.appearances > 0
          ? c.goalsConceded / c.appearances
          : 0;
      const raw = Math.max(
        0,
        c.cleanSheets * 3.5 +
          c.saves * 0.25 +
          (c.avgRating - 6.0) * 12 +
          c.tacticalHighlights * 0.3 -
          gaPerMatch * 4.5 -
          (c.blunders ?? 0) * 2.5
      );
      return { c, score: Number((raw * mult).toFixed(2)), mult };
    })
    .sort((a, b) => b.score - a.score || b.c.cleanSheets - a.c.cleanSheets);

  const gkTop = gkRanked[0];
  const gloveResult: SeasonAwardResult = {
    awardKey: 'GOLDEN_GLOVE',
    awardLabel: 'Sarung Tangan Emas',
    winner: gkTop?.c ?? null,
    runnerUp: gkRanked[1]?.c ?? null,
    score: gkTop?.score ?? 0,
    qualificationThresholdUsed: gkPool.thresholdApps,
    reliabilityMultiplierApplied: gkTop?.mult ?? 1,
    summaryStatLine: gkTop
      ? `${gkTop.c.cleanSheets} Clean Sheet • ${gkTop.c.saves} Save • Rtg ${gkTop.c.avgRating.toFixed(2)}`
      : 'Belum ada kandidat memenuhi syarat',
  };

  // 7. YOUNG_PLAYER_OF_THE_SEASON (strictly U-21 first, fallback to U-23 only if zero U-21 exist)
  const u21Candidates = candidates.filter((c) => c.age <= 21);
  let youngPool = selectQualifiedPool(u21Candidates, 0.5, false);
  let eligibilityFallbackLabel: string | undefined;
  if (youngPool.qualified.length === 0) {
    const u21Played = u21Candidates.filter((c) => c.appearances > 0);
    if (u21Played.length > 0) {
      youngPool = { qualified: u21Played, thresholdApps: 1 };
    } else {
      const u23Candidates = candidates.filter((c) => c.age <= 23);
      const u23Pool = selectQualifiedPool(u23Candidates, 0.5, false);
      if (u23Pool.qualified.length > 0) {
        youngPool = u23Pool;
        eligibilityFallbackLabel = 'U-23';
      } else {
        const u23Played = u23Candidates.filter((c) => c.appearances > 0);
        if (u23Played.length > 0) {
          youngPool = { qualified: u23Played, thresholdApps: 1 };
          eligibilityFallbackLabel = 'U-23';
        }
      }
    }
  }
  const youngRanked = youngPool.qualified
    .map((c) => {
      const { score, mult } = scoreOverallSeasonCandidate(c);
      return { c, score, mult };
    })
    .sort((a, b) => b.score - a.score || b.c.appearances - a.c.appearances);

  const youngTop = youngRanked[0];
  const youngResult: SeasonAwardResult = {
    awardKey: 'YOUNG_PLAYER_OF_THE_SEASON',
    awardLabel: 'Pemain Muda Terbaik',
    winner: youngTop?.c ?? null,
    runnerUp: youngRanked[1]?.c ?? null,
    score: youngTop?.score ?? 0,
    qualificationThresholdUsed: youngPool.thresholdApps,
    reliabilityMultiplierApplied: youngTop?.mult ?? 1,
    summaryStatLine: youngTop
      ? `Usia ${youngTop.c.age} • ${youngTop.c.appearances} Laga • Rtg ${youngTop.c.avgRating.toFixed(2)}`
      : 'Belum ada kandidat memenuhi syarat',
    eligibilityFallbackLabel,
  };

  return [
    potsResult,
    bootResult,
    playmakerResult,
    defResult,
    midResult,
    gloveResult,
    youngResult,
  ];
}

export function evaluateQuantumDisciplineAndInjuries(
  evaluatedXI: EvaluatedPlayerSlot[],
  teamId: string,
  strategy: Strategy,
  leadership: LeadershipImpactSummary,
  ownAggression: ClubAggressionProfile,
  opponentClubId: string,
  opponentAggression: ClubAggressionProfile,
  rivalryMod?: {
    yellowCardMultiplier: number;
    isHighCardWarzone: boolean;
    secondYellowChanceBonus?: number;
  },
  pitchAndWeather?: MatchPitchAndWeather,
  isDerbyOrRivalry?: boolean,
  coachTraits: DynamicTrait[] = [],
  campInjuryReduction = 0,
  extraInjuryRiskMult = 1.0,
  extraCardRiskMult = 1.0
): DisciplineInjuryEvent[] {
  const events: DisciplineInjuryEvent[] = [];
  const temp = strategy.quantumParams.fermiTemp;
  const leaderDisciplineDamping = 1 - leadership.leadershipLevel * 0.16;
  const coachTraitMods = computeCoachTraitModifiers({
    coachTraits,
    isBigMatchOrDerby: Boolean(isDerbyOrRivalry),
    isLeadingAtHalfTime: false,
    isHomeMatch: false,
  });

  const oppAggroExcess = (opponentAggression.overallAggression - 55) / 45;
  const ownAggroFactor = ownAggression.overallAggression / 55;
  const yellowMult =
    (rivalryMod?.yellowCardMultiplier ?? 1.0) *
    coachTraitMods.cardRiskMult *
    extraCardRiskMult;
  const isWarzone = Boolean(rivalryMod?.isHighCardWarzone);
  const secondYellowBonus = rivalryMod?.secondYellowChanceBonus ?? 0;
  const weather = pitchAndWeather?.weather;
  const weatherNonContactMult =
    weather === 'HUMID_WARM'
      ? 1.24
      : weather === 'HEAVY_DOWNPOUR'
        ? 1.22
        : weather === 'LIGHT_RAIN_SLICK'
          ? 1.1
          : 1.0;

  for (const slot of evaluatedXI) {
    const p = slot.player;
    if (p.originClubId === 'academy') continue;

    const pTraitMods = computePlayerTraitModifiers({
      playerTraits: p.traits ?? [],
      currentStamina: p.stamina,
      isBigMatchOrDerby: Boolean(isDerbyOrRivalry),
    });

    const fatigue = 100 - clamp(p.stamina, 0, 100);
    const duelPressure = slot.h2hDelta < -2 ? Math.abs(slot.h2hDelta) * 0.7 : 0;

    const isExposedOutfield = slot.assignedPos !== 'GK';
    const tackleContactRisk = isExposedOutfield
      ? Math.max(
          0.004,
          0.013 + oppAggroExcess * 0.018 + (isWarzone ? 0.008 : 0)
        )
      : 0.003;
    const staminaAgeFactor =
      (p.stamina < 58 ? 1.25 : 1.0) * (p.age >= 31 ? 1.2 : 1.0);
    const muscleFatigueRisk =
      (1 / (safeExp((66 - (fatigue + duelPressure)) / (temp * 6)) + 1)) *
      0.065 *
      staminaAgeFactor *
      weatherNonContactMult;

    const totalInjuryProb = clamp(
      (tackleContactRisk + muscleFatigueRisk) *
        pTraitMods.injuryRiskMult *
        extraInjuryRiskMult *
        (1 - clamp(campInjuryReduction, 0, 0.15)),
      0.01,
      0.24
    );

    if (Math.random() < totalInjuryProb) {
      const minute = Math.floor(Math.random() * 78) + 8;
      const causedByFoul =
        isExposedOutfield &&
        Math.random() < tackleContactRisk / Math.max(0.001, totalInjuryProb);
      const injuryReport = rollCauseBasedInjury({
        path: causedByFoul ? 'CONTACT' : 'NON_CONTACT',
        playerName: p.name,
        stamina: p.stamina,
        age: p.age,
        weather,
      });

      events.push({
        minute,
        playerId: p.id,
        playerName: p.name,
        teamId,
        type: 'INJURY',
        injurySource: causedByFoul ? 'OPPONENT_FOUL' : 'MATCH_STRAIN',
        causedByTeamId: causedByFoul ? opponentClubId : undefined,
        injuryWeeks: injuryReport.matchesOut,
        injuryReport,
        suspendedNextWeek: false,
      });
    }

    const aggroBoost =
      (slot.aggressionFactor - 1.0) * 22 +
      (ownAggression.overallAggression - 55) * 0.45;
    const aggroEnergy =
      68 - (fatigue * 0.3 + duelPressure * 0.8 + (temp - 1) * 12 + aggroBoost);
    const cardOccupancy = 1 / (safeExp(aggroEnergy / 12) + 1);

    const roleCardWeight = ['CB', 'LB', 'RB', 'CDM', 'CM'].includes(slot.assignedPos)
      ? 1.25
      : slot.assignedPos === 'GK'
        ? 0.25
        : 0.72;
    const warzoneBaseCardBonus = isWarzone && isExposedOutfield ? 0.17 * slot.aggressionFactor * roleCardWeight : 0;
    const cardTriggerProb = clamp(
      (cardOccupancy *
        0.2 *
        slot.aggressionFactor *
        roleCardWeight *
        Math.pow(ownAggroFactor, 0.65) *
        yellowMult +
        warzoneBaseCardBonus) *
        pTraitMods.cardRiskMult,
      0,
      0.58
    );

    if (Math.random() < cardTriggerProb) {
      const minute = Math.floor(Math.random() * 82) + 8;
      const redShare = clamp(
        ((0.052 + (isWarzone ? 0.01 : 0)) *
          slot.aggressionFactor *
          leaderDisciplineDamping *
          ownAggroFactor) /
          ownAggression.tacticalDiscipline,
        0.015,
        isWarzone ? 0.095 : 0.15
      );
      if (Math.random() < redShare) {
        const isDefenderDogso =
          ['CB', 'LB', 'RB'].includes(slot.assignedPos) && Math.random() < 0.38;
        const cardIncident = resolveCardInfractionAndSuspension({
          cardKind: 'RED',
          minute,
          isPitchBrawl: false,
          isDogso: isDefenderDogso,
          aggression: ownAggression.overallAggression,
          isDerbyOrRivalry: Boolean(isDerbyOrRivalry || isWarzone),
        });
        events.push({
          minute,
          playerId: p.id,
          playerName: p.name,
          teamId,
          type: 'RED_CARD',
          isSecondYellow: false,
          cardIncident,
          suspendedNextWeek: true,
        });
      } else {
        const projectedYellows = (p.yellowCards ?? 0) + 1;
        const willSuspend =
          projectedYellows === 5 ||
          projectedYellows === 10 ||
          (projectedYellows > 10 && projectedYellows % 5 === 0);
        const cardIncident = resolveCardInfractionAndSuspension({
          cardKind: 'YELLOW',
          minute,
          aggression: ownAggression.overallAggression,
          isDerbyOrRivalry: Boolean(isDerbyOrRivalry || isWarzone),
          scoreDiffAbs: 1,
        });
        events.push({
          minute,
          playerId: p.id,
          playerName: p.name,
          teamId,
          type: 'YELLOW_CARD',
          cardIncident,
          suspendedNextWeek: willSuspend,
        });

        // Warzone second-yellow risk for early booked outfield players
        if (
          isWarzone &&
          isExposedOutfield &&
          minute <= 60 &&
          Math.random() <
            clamp(
              (0.03 + secondYellowBonus * 0.16) *
                slot.aggressionFactor *
                leaderDisciplineDamping,
              0.015,
              0.09
            )
        ) {
          const secondMin = clamp(
            Math.max(65, minute + 12 + Math.floor(Math.random() * 18)),
            65,
            92
          );
          const secondIncident = resolveCardInfractionAndSuspension({
            cardKind: 'SECOND_YELLOW',
            minute: secondMin,
            aggression: ownAggression.overallAggression,
            isDerbyOrRivalry: true,
            scoreDiffAbs: 1,
          });
          events.push({
            minute: secondMin,
            playerId: p.id,
            playerName: p.name,
            teamId,
            type: 'RED_CARD',
            isSecondYellow: true,
            cardIncident: secondIncident,
            suspendedNextWeek: true,
          });
        }
      }
    }
  }

  return events;
}

function computeRealisticSeasonStaminaBalance(
  participants: EvaluatedPlayerSlot[],
  strategy: Strategy,
  lossMap: Record<string, number>,
  recoveryMap: Record<string, number>,
  pitchAndWeather?: MatchPitchAndWeather,
  coachTraits: DynamicTrait[] = [],
  extraStaminaDrainMult = 1.0
): void {
  const posExertionMod: Record<PositionCode, number> = {
    GK: 0.42,
    CB: 0.85,
    ST: 0.95,
    CF: 0.98,
    CAM: 1.02,
    CDM: 1.06,
    CM: 1.1,
    LW: 1.12,
    RW: 1.12,
    LB: 1.14,
    RB: 1.14,
  };

  const isHumidWarm = pitchAndWeather?.weather === 'HUMID_WARM';
  const coachStaminaMult = computeCoachTraitModifiers({
    coachTraits,
    isBigMatchOrDerby: false,
    isLeadingAtHalfTime: false,
    isHomeMatch: false,
  }).staminaDrainMult;

  for (const slot of participants) {
    const p = slot.player;
    if (p.originClubId === 'academy') continue;

    const pStaminaMult = computePlayerTraitModifiers({
      playerTraits: p.traits ?? [],
      currentStamina: p.stamina,
      isBigMatchOrDerby: false,
    }).staminaDrainMult;

    const minutesPlayed = Math.max(1, slot.exitedMinute - slot.enteredMinute);
    const minuteFraction = clamp(minutesPlayed / 90, 0.08, 1.0);

    const baseMatchExertion = 10.5 + strategy.staminaDrain * 0.48;
    const roleLoad =
      posExertionMod[slot.assignedPos] ??
      getPositionExertionFactor(slot.assignedPos);
    const ageFatigueFactor =
      p.age >= 33 ? 1.24 : p.age >= 30 ? 1.12 : p.age <= 22 ? 0.92 : 1.0;
    const startingFatigueStrain = computeStartingFatigueStrainFactor(p.stamina);
    const duelExtraDrain =
      slot.h2hDelta < -2.5 ? clamp(Math.abs(slot.h2hDelta) * 0.35, 0, 3.5) : 0;
    const weatherExertionMult = isHumidWarm
      ? p.age >= 32
        ? 1.18
        : 1.14
      : 1.0;

    const rawExertion =
      (baseMatchExertion * roleLoad * ageFatigueFactor * startingFatigueStrain +
        duelExtraDrain) *
        minuteFraction *
        weatherExertionMult *
        coachStaminaMult *
        pStaminaMult *
        extraStaminaDrainMult +
      sampleGaussian(0.75);

    const pureExertion = Math.round(
      clamp(rawExertion, 1, isHumidWarm ? 32 : 28)
    );

    lossMap[p.id] = pureExertion;
    recoveryMap[p.id] = 0;
  }
}

const STRATEGY_POSSESSION_BIAS: Record<string, number> = {
  tiki_taka: 9.5,
  total_football: 7.5,
  overload_midfield: 6.5,
  gegenpressing: 4.5,
  high_line_offside: 3.0,
  wing_play: 1.5,
  long_ball: -4.5,
  counter_attack: -6.5,
  catenaccio: -8.0,
  park_the_bus: -10.5,
};

const STRATEGY_GOAL_PROFILE: Record<
  string,
  { attackFactor: number; defenseLeakFactor: number }
> = {
  total_football: { attackFactor: 1.14, defenseLeakFactor: 1.1 },
  gegenpressing: { attackFactor: 1.11, defenseLeakFactor: 1.1 },
  high_line_offside: { attackFactor: 1.07, defenseLeakFactor: 1.12 },
  wing_play: { attackFactor: 1.03, defenseLeakFactor: 1.01 },
  tiki_taka: { attackFactor: 1.03, defenseLeakFactor: 0.91 },
  overload_midfield: { attackFactor: 1.0, defenseLeakFactor: 0.93 },
  counter_attack: { attackFactor: 0.98, defenseLeakFactor: 0.9 },
  long_ball: { attackFactor: 0.93, defenseLeakFactor: 0.95 },
  catenaccio: { attackFactor: 0.82, defenseLeakFactor: 0.78 },
  park_the_bus: { attackFactor: 0.74, defenseLeakFactor: 0.72 },
};

const STRATEGY_DIRECTNESS_BONUS: Record<string, number> = {
  gegenpressing: 1.4,
  total_football: 1.3,
  counter_attack: 1.6,
  wing_play: 1.1,
  long_ball: 0.9,
  tiki_taka: 0.3,
  overload_midfield: 0.5,
  high_line_offside: 0.8,
  catenaccio: -1.3,
  park_the_bus: -1.9,
};

const STRATEGY_OFFSIDE_TRAP_BIAS: Record<string, number> = {
  high_line_offside: 3.8,
  gegenpressing: 2.1,
  total_football: 1.8,
  tiki_taka: 1.3,
  overload_midfield: 0.9,
  wing_play: 0.6,
  counter_attack: -0.4,
  long_ball: -0.5,
  catenaccio: -1.6,
  park_the_bus: -2.2,
};

interface CausalTeamFlow {
  possession: number;
  shots: number;
  shotsOnTarget: number;
  passAccuracy: number;
  fouls: number;
  offsides: number;
  yellowCards: number;
  redCards: number;
  boxAttackNet: number;
  flankNetSum: number;
  avgHarmony: number;
  avgMorale: number;
  gkEffectiveOvr: number;
  longShotDangerMultiplier: number;
  tunnelBreakthroughProb?: number;
  observerNetAttackerBias?: number;
}

function computeCausalMatchFlow(params: {
  home: ClubSetup;
  away: ClubSetup;
  homeEvaluatedXI: EvaluatedPlayerSlot[];
  awayEvaluatedXI: EvaluatedPlayerSlot[];
  homeCoachMultiplier: number;
  awayCoachMultiplier: number;
  homeAggression: ClubAggressionProfile;
  awayAggression: ClubAggressionProfile;
  interferenceCosine: number;
  h2h: {
    duels: ZoneDuelSummary[];
    homeAttackVsAwayDefDelta: number;
    awayAttackVsHomeDefDelta: number;
    leftFlankHomeNet: number;
    leftFlankAwayNet: number;
    rightFlankHomeNet: number;
    rightFlankAwayNet: number;
  };
  events: DisciplineInjuryEvent[];
  rivalryImpact?: RivalryMatchImpact;
  pitchAndWeather?: MatchPitchAndWeather;
  isHighPressureObserverMatch?: boolean;
  homeCatalogEffects?: Required<LogicalTraitModifiers>;
  awayCatalogEffects?: Required<LogicalTraitModifiers>;
  homeInfraEffects?: Required<LogicalTraitModifiers>;
  awayInfraEffects?: Required<LogicalTraitModifiers>;
}): {
  home: CausalTeamFlow;
  away: CausalTeamFlow;
} {
  const {
    home,
    away,
    homeEvaluatedXI,
    awayEvaluatedXI,
    homeCoachMultiplier,
    awayCoachMultiplier,
    homeAggression,
    awayAggression,
    interferenceCosine,
    h2h,
    events,
    rivalryImpact,
    pitchAndWeather,
    isHighPressureObserverMatch = false,
    homeCatalogEffects,
    awayCatalogEffects,
    homeInfraEffects,
    awayInfraEffects,
  } = params;

  const isWetPitch =
    pitchAndWeather?.weather === 'HEAVY_DOWNPOUR' ||
    pitchAndWeather?.weather === 'LIGHT_RAIN_SLICK';
  const longShotDangerMultiplier = isWetPitch ? 1.07 : 1.0;

  const homeYellowCards = events.filter(
    (e) => e.teamId === home.id && e.type === 'YELLOW_CARD'
  ).length;
  const awayYellowCards = events.filter(
    (e) => e.teamId === away.id && e.type === 'YELLOW_CARD'
  ).length;
  const homeRedCards = events.filter(
    (e) => e.teamId === home.id && e.type === 'RED_CARD'
  ).length;
  const awayRedCards = events.filter(
    (e) => e.teamId === away.id && e.type === 'RED_CARD'
  ).length;

  const midDuel = h2h.duels.find((d) => d.zoneName === 'MIDFIELD');
  const midDelta = midDuel ? midDuel.delta : 0;

  const catBias = (cat: string) =>
    cat === 'Control' ? 3.5 : cat === 'Attacking' ? 1.5 : cat === 'Defensive' ? -3.5 : 0;

  const stratPossDiff =
    (STRATEGY_POSSESSION_BIAS[home.strategy.id] ?? 0) -
    (STRATEGY_POSSESSION_BIAS[away.strategy.id] ?? 0);
  const formCatDiff =
    catBias(home.formation.category) - catBias(away.formation.category);
  const coachControlDiff = (homeCoachMultiplier - awayCoachMultiplier) * 11;
  const phaseControlShift = interferenceCosine * 3.2;
  const redCardPossPenalty = (awayRedCards - homeRedCards) * 8.0;

  const rawHomePoss =
    50 +
    midDelta * 0.85 +
    stratPossDiff * 0.65 +
    formCatDiff +
    coachControlDiff +
    phaseControlShift +
    redCardPossPenalty +
    sampleGaussian(1.4);

  const homePossession = Math.round(clamp(rawHomePoss, 24, 76));
  const awayPossession = 100 - homePossession;

  const buildFlow = (
    xi: EvaluatedPlayerSlot[],
    oppXi: EvaluatedPlayerSlot[],
    club: ClubSetup,
    oppClub: ClubSetup,
    possession: number,
    boxAttackNet: number,
    flankNetSum: number,
    ownAggression: ClubAggressionProfile,
    ownYellowCards: number,
    ownRedCards: number,
    oppRedCards: number,
    ownCoachMult: number,
    oppCoachMult: number,
    ownCatalog?: Required<LogicalTraitModifiers>,
    oppCatalog?: Required<LogicalTraitModifiers>,
    ownInfra?: Required<LogicalTraitModifiers>,
    oppInfra?: Required<LogicalTraitModifiers>
  ): CausalTeamFlow => {
    const outfieldXI = xi.filter((s) => s.assignedPos !== 'GK');
    const attSlots = outfieldXI.filter(
      (s) => s.zone.startsWith('ATT') || s.assignedPos === 'CAM'
    );
    const midSlots = outfieldXI.filter((s) => s.zone === 'MID_CENTER');
    const oppOutfieldDefSlots = oppXi.filter(
      (s) => s.assignedPos !== 'GK' && s.zone.startsWith('DEF')
    );

    const avgAttOvr = average(attSlots.map((s) => s.effectiveOvr));
    const avgAttForm = average(attSlots.map((s) => s.formBonus));
    const avgAttStamina = average(attSlots.map((s) => s.player.stamina));
    const avgMidOvr = average(midSlots.map((s) => s.effectiveOvr));
    const avgHarmony = average(outfieldXI.map((s) => s.harmonyScore));
    const avgMorale = average(outfieldXI.map((s) => s.moraleScore));
    const avgOppDefOvr = average(oppOutfieldDefSlots.map((s) => s.effectiveOvr));

    const ownGkSlot = xi.find((s) => s.assignedPos === 'GK') ?? xi[0];
    const gkEffectiveOvr = ownGkSlot?.effectiveOvr ?? 75;

    const possChanceFactor = (possession - 50) * 0.13;
    const zoneChanceFactor =
      clamp(boxAttackNet, -14, 16) * 0.19 + clamp(flankNetSum, -18, 20) * 0.09;
    const tempoFactor = (club.strategy.staminaDrain - 10) * 0.14;
    const styleDirectness = STRATEGY_DIRECTNESS_BONUS[club.strategy.id] ?? 0;
    const coachChanceFactor = (ownCoachMult - 0.85) * 6.5;
    const harmonyShotBoost = (avgHarmony - 65) * 0.05 + (avgMorale - 68) * 0.03;
    const manAdvantageMod = oppRedCards * 2.1 - ownRedCards * 2.4;

    const catalogShotScale =
      1 +
      (ownInfra?.xgAttackDelta ?? 0) * 0.4 +
      (ownCatalog?.dribbleSuccessDelta ?? 0) * 0.004 -
      (oppCatalog?.tackleWinDelta ?? 0) * 0.0035 +
      (ownCatalog?.setPieceBonus ?? 0) * 0.002;
    const shotMult =
      (rivalryImpact?.shotVolumeMultiplier ?? 1.0) *
      longShotDangerMultiplier *
      clamp(catalogShotScale, 0.96, 1.045);
    const expectedShots =
      (8.8 +
        possChanceFactor +
        zoneChanceFactor +
        tempoFactor +
        styleDirectness +
        coachChanceFactor +
        avgAttForm * 0.28 +
        harmonyShotBoost +
        manAdvantageMod) *
      shotMult;

    const shots = samplePoissonOrganic(expectedShots, 2, 24);

    // 3. Terowongan Kuantum vs Parkir Bus / Catenaccio (7%-12% tembakan terblokir menembus barikade)
    const oppIsLowBlock =
      oppClub.strategy.id === 'park_the_bus' ||
      oppClub.strategy.id === 'catenaccio';
    const tunnelBreakthroughProb = oppIsLowBlock
      ? computeTeamCreativityTunnelProbability(xi)
      : 0;

    // 2. Efek Pengamat pada penyelesaian akhir penyerang di laga bertekanan tinggi
    const positiveAttCount = attSlots.filter(
      (s) =>
        (s.observerEffectPole ??
          classifyObserverEffectPole(s.player, s.moraleScore)) === 'POSITIVE'
    ).length;
    const negativeAttCount = attSlots.filter(
      (s) =>
        (s.observerEffectPole ??
          classifyObserverEffectPole(s.player, s.moraleScore)) === 'NEGATIVE'
    ).length;
    const observerNetAttackerBias = isHighPressureObserverMatch
      ? positiveAttCount * 0.012 - negativeAttCount * 0.018
      : 0;

    const strikerAccuracyProb = clamp(
      0.32 +
        (avgAttOvr - avgOppDefOvr) * 0.0055 +
        (avgAttStamina - 75) * 0.0015 +
        (avgHarmony - 65) * 0.002 +
        (avgMorale - 68) * 0.0014 +
        avgAttForm * 0.012 +
        observerNetAttackerBias +
        (ownInfra?.xgAttackDelta ?? 0) * 0.14 +
        (oppInfra?.xgDefenseDelta ?? 0) * 0.12 +
        (ownCatalog?.setPieceBonus ?? 0) * 0.0012,
      0.16,
      0.56
    );

    let shotsOnTarget = 0;
    for (let s = 0; s < shots; s++) {
      if (Math.random() < strikerAccuracyProb) {
        shotsOnTarget++;
      }
    }
    shotsOnTarget = clamp(shotsOnTarget, 0, shots);

    const stylePassMod =
      club.strategy.id === 'tiki_taka'
        ? 4.4
        : club.strategy.id === 'total_football'
        ? 2.8
        : club.strategy.id === 'long_ball'
        ? -5.4
        : club.strategy.id === 'counter_attack'
        ? -2.8
        : 0;

    const passAccuracy = Math.round(
      clamp(
        75 +
          (possession - 50) * 0.32 +
          (avgMidOvr - 75) * 0.28 +
          (avgHarmony - 65) * 0.16 +
          (ownCoachMult - 0.85) * 14 +
          stylePassMod +
          (ownCatalog?.passAccuracyDelta ?? 0) * 0.45 +
          sampleGaussian(1.1),
        64,
        96
      )
    );

    const lostDuelsCount = outfieldXI.filter((s) => s.h2hDelta < -2.0).length;
    const avgTeamStamina = average(outfieldXI.map((s) => s.player.stamina));
    const fatigueFoulMod = Math.max(0, 78 - avgTeamStamina) * 0.11;
    const clubAggroFoulMod = (ownAggression.overallAggression - 55) * 0.19;

    const minFoulsFromCards = ownYellowCards * 2 + ownRedCards * 2 + 2;
    const foulMult = rivalryImpact?.foulMultiplier ?? 1.0;
    const expectedFouls =
      (8.2 + clubAggroFoulMod + lostDuelsCount * 0.55 + fatigueFoulMod) *
      foulMult;
    const isWarzone = Boolean(rivalryImpact?.isHighCardWarzone);
    const fouls = isWarzone
      ? samplePoissonOrganic(
          clamp(expectedFouls, 14.5, 21.0),
          Math.max(14, Math.min(22, minFoulsFromCards)),
          22
        )
      : samplePoissonOrganic(expectedFouls, minFoulsFromCards, 26);

    const oppTrapBias = STRATEGY_OFFSIDE_TRAP_BIAS[oppClub.strategy.id] ?? 0;
    const oppDisciplineFactor =
      (avgOppDefOvr - 74) * 0.12 + (oppCoachMult - 0.85) * 5.0;
    const ownVerticality =
      club.strategy.id === 'counter_attack' || club.strategy.id === 'long_ball'
        ? 1.1
        : 0.3;

    const expectedOffsides =
      1.6 + oppTrapBias + oppDisciplineFactor + ownVerticality;
    const offsides = samplePoissonOrganic(expectedOffsides, 0, 10);

    return {
      possession,
      shots,
      shotsOnTarget,
      passAccuracy,
      fouls,
      offsides,
      yellowCards: ownYellowCards,
      redCards: ownRedCards,
      boxAttackNet,
      flankNetSum,
      avgHarmony,
      avgMorale,
      gkEffectiveOvr,
      longShotDangerMultiplier,
      tunnelBreakthroughProb,
      observerNetAttackerBias,
    };
  };

  return {
    home: buildFlow(
      homeEvaluatedXI,
      awayEvaluatedXI,
      home,
      away,
      homePossession,
      h2h.homeAttackVsAwayDefDelta,
      h2h.leftFlankHomeNet + h2h.rightFlankHomeNet,
      homeAggression,
      homeYellowCards,
      homeRedCards,
      awayRedCards,
      homeCoachMultiplier,
      awayCoachMultiplier,
      homeCatalogEffects,
      awayCatalogEffects,
      homeInfraEffects,
      awayInfraEffects
    ),
    away: buildFlow(
      awayEvaluatedXI,
      homeEvaluatedXI,
      away,
      home,
      awayPossession,
      h2h.awayAttackVsHomeDefDelta,
      h2h.leftFlankAwayNet + h2h.rightFlankAwayNet,
      awayAggression,
      awayYellowCards,
      awayRedCards,
      homeRedCards,
      awayCoachMultiplier,
      homeCoachMultiplier,
      awayCatalogEffects,
      homeCatalogEffects,
      awayInfraEffects,
      homeInfraEffects
    ),
  };
}

function generateCausalActionMatchEvents(params: {
  home: ClubSetup;
  away: ClubSetup;
  homeEvaluatedXI: EvaluatedPlayerSlot[];
  awayEvaluatedXI: EvaluatedPlayerSlot[];
  homeGoals: number;
  awayGoals: number;
  homeGkSaves: number;
  awayGkSaves: number;
  matchStats: { home: TeamMatchStatistics; away: TeamMatchStatistics };
  rivalry: ClubRivalryInfo;
  homeAggression: ClubAggressionProfile;
  awayAggression: ClubAggressionProfile;
}): MatchEvent[] {
  const {
    home,
    away,
    homeEvaluatedXI,
    awayEvaluatedXI,
    homeGoals,
    awayGoals,
    homeGkSaves,
    awayGkSaves,
    matchStats,
    rivalry,
    homeAggression,
    awayAggression,
  } = params;

  const events: MatchEvent[] = [];
  const usedMinutes = new Set<number>();

  const pickMin = (lo: number, hi: number): number => {
    for (let attempt = 0; attempt < 15; attempt++) {
      const m = lo + Math.floor(Math.random() * (hi - lo + 1));
      if (!usedMinutes.has(m)) {
        usedMinutes.add(m);
        return m;
      }
    }
    const fallback = lo + Math.floor(Math.random() * (hi - lo + 1));
    usedMinutes.add(fallback);
    return fallback;
  };

  const getAttackers = (xi: EvaluatedPlayerSlot[]) => {
    const att = xi.filter(
      (s) =>
        s.assignedPos !== 'GK' &&
        ['ST', 'CF', 'LW', 'RW', 'CAM', 'CM'].includes(s.assignedPos)
    );
    return att.length > 0 ? att : xi.filter((s) => s.assignedPos !== 'GK');
  };

  const getDefenders = (xi: EvaluatedPlayerSlot[]) => {
    const def = xi.filter((s) =>
      ['CB', 'LB', 'RB', 'CDM'].includes(s.assignedPos)
    );
    return def.length > 0 ? def : xi.filter((s) => s.assignedPos !== 'GK');
  };

  const getGk = (xi: EvaluatedPlayerSlot[]) =>
    xi.find((s) => s.assignedPos === 'GK') ?? xi[0];

  const homeAtt = getAttackers(homeEvaluatedXI);
  const awayAtt = getAttackers(awayEvaluatedXI);
  const homeDef = getDefenders(homeEvaluatedXI);
  const awayDef = getDefenders(awayEvaluatedXI);
  const homeGk = getGk(homeEvaluatedXI);
  const awayGk = getGk(awayEvaluatedXI);

  const pickPlayer = (pool: EvaluatedPlayerSlot[], fallbackName: string) =>
    pool.length > 0
      ? pool[Math.floor(Math.random() * pool.length)]
      : { player: { id: 'unknown', name: fallbackName } };

  // 1. GREAT_SAVE from high-danger actual saves (kept calibrated: 1-2 per keeper normally)
  const totalGreatSavesNeeded =
    (homeGkSaves >= 2 ? (homeGkSaves >= 4 ? 2 : 1) : 0) +
    (awayGkSaves >= 2 ? (awayGkSaves >= 4 ? 2 : 1) : 0);

  const pushSave = (
    defClub: ClubSetup,
    gk: EvaluatedPlayerSlot | undefined,
    attPool: EvaluatedPlayerSlot[]
  ) => {
    const shooter = pickPlayer(attPool, 'penyerang lawan');
    const gkName = gk?.player.name ?? `Kiper ${defClub.name}`;
    const minute = pickMin(14, 88);
    events.push({
      minute,
      type: 'GREAT_SAVE',
      teamId: defClub.id,
      playerId: gk?.player.id,
      playerName: gkName,
      opponentPlayerId: shooter.player.id,
      opponentPlayerName: shooter.player.name,
      icon: '🧤',
      title: `${minute}' Penyelamatan Refleks (${defClub.name})`,
      narrative: pickRandom([
        `Menit ${minute}': Penyelamatan refleks luar biasa dari ${gkName} (${defClub.name})! Ia terbang menepis sepakan pojok atas ${shooter.player.name} yang tampak nyaris masuk.`,
        `Menit ${minute}': ${gkName} menjadi tembok bagi ${defClub.name} setelah mementahkan tembakan jarak dekat ${shooter.player.name} lewat refleks kaki gemilang.`,
        `Menit ${minute}': Aksi heroik ${gkName} (${defClub.name})! Bola melengkung ${shooter.player.name} berhasil ditepis tipis ke luar lapangan.`,
      ]),
    });
  };

  if (homeGkSaves >= 2) pushSave(home, homeGk, awayAtt);
  if (homeGkSaves >= 4) pushSave(home, homeGk, awayAtt);
  if (awayGkSaves >= 2) pushSave(away, awayGk, homeAtt);
  if (awayGkSaves >= 4) pushSave(away, awayGk, homeAtt);

  // 2. BIG_CHANCE_MISSED from off-target shots / bigChances - goals
  const homeMissGap = Math.max(
    0,
    matchStats.home.bigChances - homeGoals,
    matchStats.home.shots - matchStats.home.shotsOnTarget - 3
  );
  const awayMissGap = Math.max(
    0,
    matchStats.away.bigChances - awayGoals,
    matchStats.away.shots - matchStats.away.shotsOnTarget - 3
  );

  const pushBigMiss = (
    attClub: ClubSetup,
    attPool: EvaluatedPlayerSlot[],
    gk: EvaluatedPlayerSlot | undefined
  ) => {
    const missPlayer = pickPlayer(attPool, 'penyerang');
    const gkName = gk?.player.name ?? 'kiper lawan';
    const minute = pickMin(10, 89);
    events.push({
      minute,
      type: 'BIG_CHANCE_MISSED',
      teamId: attClub.id,
      playerId: missPlayer.player.id,
      playerName: missPlayer.player.name,
      opponentPlayerId: gk?.player.id,
      opponentPlayerName: gkName,
      icon: '😮',
      title: `${minute}' Peluang Emas Gagal (${attClub.name})`,
      narrative: pickRandom([
        `Menit ${minute}': Peluang emas terbuang! ${missPlayer.player.name} (${attClub.name}) tinggal berhadapan satu lawan satu dengan ${gkName}, namun sepakannya melebar tipis di sisi gawang.`,
        `Menit ${minute}': Sundulan bebas ${missPlayer.player.name} (${attClub.name}) tepat di muka gawang justru melambung tipis di atas mistar—momen yang membuat bangku cadangan memegang kepala.`,
        `Menit ${minute}': Umpan tarik matang ke jantung pertahanan gagal disambut sempurna oleh ${missPlayer.player.name} (${attClub.name}) saat gawang sudah terbuka.`,
      ]),
    });
  };

  if (homeMissGap >= 1) pushBigMiss(home, homeAtt, awayGk);
  if (awayMissGap >= 1) pushBigMiss(away, awayAtt, homeGk);
  if (homeMissGap >= 3 && events.length < 9) pushBigMiss(home, homeAtt, awayGk);
  if (awayMissGap >= 3 && events.length < 9) pushBigMiss(away, awayAtt, homeGk);
  if (matchStats.home.possession > 61 && homeMissGap >= 3 && events.length < 10) {
    pushBigMiss(home, homeAtt, awayGk);
  }
  if (matchStats.away.possession > 61 && awayMissGap >= 3 && events.length < 10) {
    pushBigMiss(away, awayAtt, homeGk);
  }

  // 3. WOODWORK when match has attacking tension
  const totalShots = matchStats.home.shots + matchStats.away.shots;
  if (totalShots >= 14 || totalGreatSavesNeeded >= 2) {
    const isHomeWood =
      Math.random() <
      matchStats.home.shots / Math.max(1, matchStats.home.shots + matchStats.away.shots);
    const club = isHomeWood ? home : away;
    const shooter = pickPlayer(isHomeWood ? homeAtt : awayAtt, 'penyerang');
    const minute = pickMin(18, 86);
    events.push({
      minute,
      type: 'WOODWORK',
      teamId: club.id,
      playerId: shooter.player.id,
      playerName: shooter.player.name,
      icon: '🥅',
      title: `${minute}' Menghantam Tiang (${club.name})`,
      narrative: pickRandom([
        `Menit ${minute}': NYARIS! Tembakan keras ${shooter.player.name} (${club.name}) menghantam mistar gawang dengan dentuman keras sebelum memantul keluar lapangan.`,
        `Menit ${minute}': Dewi fortuna belum berpihak kepada ${club.name}—sepakan mendatar ${shooter.player.name} hanya membentur tiang gawang bagian dalam!`,
      ]),
    });
  }

  // 4. HARD_TACKLE driven by rivalry, aggression, and fouls
  const avgAggro = (homeAggression.overallAggression + awayAggression.overallAggression) / 2;
  const totalFouls = matchStats.home.fouls + matchStats.away.fouls;
  const hardTackleCount =
    totalFouls >= 30
      ? 3
      : rivalry.intensity === 'HISTORIC_DERBY' || totalFouls >= 26
        ? 2
        : rivalry.isRivalry || avgAggro >= 66 || totalFouls >= 24
          ? 1
          : Math.random() < 0.55
            ? 1
            : 0;

  for (let i = 0; i < hardTackleCount && events.length < 10; i++) {
    const isHomeTackler = Math.random() < 0.5;
    const defClub = isHomeTackler ? home : away;
    const oppClub = isHomeTackler ? away : home;
    const tackler = pickPlayer(isHomeTackler ? homeDef : awayDef, 'bek');
    const victim = pickPlayer(isHomeTackler ? awayAtt : homeAtt, 'penyerang lawan');
    const minute = pickMin(11, 84);
    events.push({
      minute,
      type: 'HARD_TACKLE',
      teamId: defClub.id,
      playerId: tackler.player.id,
      playerName: tackler.player.name,
      opponentPlayerId: victim.player.id,
      opponentPlayerName: victim.player.name,
      icon: '⚡',
      title: `${minute}' Tekel Keras (${defClub.name})`,
      narrative: pickRandom([
        `Menit ${minute}': Tekel keras ${tackler.player.name} (${defClub.name}) memutus serangan balik cepat ${victim.player.name} (${oppClub.name}) dan langsung memicu ketegangan antarpemain.`,
        `Menit ${minute}': Duel panas di area krusial! ${tackler.player.name} (${defClub.name}) menjatuhkan ${victim.player.name} (${oppClub.name}) dengan sapuan agresif yang memaksa wasit memberi peringatan keras.`,
      ]),
    });
  }

  // Ensure minimum 4 and maximum 8 causal highlight events
  let safetyCounter = 0;
  while (events.length < 4 && safetyCounter < 6) {
    safetyCounter++;
    const roll = safetyCounter % 3;
    if (roll === 0) {
      pushBigMiss(home, homeAtt, awayGk);
    } else if (roll === 1) {
      pushBigMiss(away, awayAtt, homeGk);
    } else {
      const tackler = pickPlayer(homeDef, 'bek');
      const victim = pickPlayer(awayAtt, 'penyerang');
      const minute = pickMin(16, 82);
      events.push({
        minute,
        type: 'HARD_TACKLE',
        teamId: home.id,
        playerId: tackler.player.id,
        playerName: tackler.player.name,
        opponentPlayerId: victim.player.id,
        opponentPlayerName: victim.player.name,
        icon: '⚡',
        title: `${minute}' Tekel Taktis (${home.name})`,
        narrative: `Menit ${minute}': Pelanggaran taktis ${tackler.player.name} (${home.name}) menghentikan laju ${victim.player.name} (${away.name}) di lini tengah.`,
      });
    }
  }

  return events.sort((a, b) => a.minute - b.minute).slice(0, 8);
}

export function generateDynamicPostMatchEditorial(params: {
  home: ClubSetup;
  away: ClubSetup;
  homeGoals: number;
  awayGoals: number;
  outcome: 'HOME_WIN' | 'DRAW' | 'AWAY_WIN';
  matchStats: { home: TeamMatchStatistics; away: TeamMatchStatistics };
  goals: GoalEvent[];
  events: DisciplineInjuryEvent[];
  matchEvents: MatchEvent[];
  supporterImpact: MatchSupporterImpact;
  rivalry: ClubRivalryInfo;
  homePhilosophy?: ClubPhilosophyEvaluation;
  awayPhilosophy?: ClubPhilosophyEvaluation;
  motmName: string;
}): DynamicPostMatchEditorial {
  const {
    home,
    away,
    homeGoals,
    awayGoals,
    outcome,
    matchStats,
    goals,
    events,
    matchEvents,
    supporterImpact,
    rivalry,
    homePhilosophy,
    awayPhilosophy,
    motmName,
  } = params;

  const homeDominantLoss =
    matchStats.home.possession >= 60 && outcome !== 'HOME_WIN';
  const awayDominantLoss =
    matchStats.away.possession >= 60 && outcome !== 'AWAY_WIN';
  const lateGoal = goals.find(
    (g) =>
      g.minute >= 83 &&
      (outcome === 'DRAW' ||
        (outcome === 'HOME_WIN' && g.teamId === home.id) ||
        (outcome === 'AWAY_WIN' && g.teamId === away.id))
  );
  const redCards = events.filter((e) => e.type === 'RED_CARD');
  const hardTackles = matchEvents.filter((e) => e.type === 'HARD_TACKLE');
  const bigMisses = matchEvents.filter((e) => e.type === 'BIG_CHANCE_MISSED');
  const clashHome =
    homePhilosophy?.tier === 'BENTURAN_FILOSOFI' && outcome !== 'HOME_WIN';
  const clashAway =
    awayPhilosophy?.tier === 'BENTURAN_FILOSOFI' && outcome !== 'AWAY_WIN';
  const topSaver =
    matchStats.home.saves >= matchStats.away.saves
      ? { club: home, saves: matchStats.home.saves }
      : { club: away, saves: matchStats.away.saves };

  let pattern: MatchEditorialPattern = 'BALANCED_AFFAIR';
  if (homeDominantLoss || awayDominantLoss) {
    pattern = 'WASTED_DOMINANCE';
  } else if (lateGoal) {
    pattern = 'LATE_DRAMA';
  } else if (clashHome || clashAway) {
    pattern = 'PHILOSOPHY_CLASH';
  } else if (topSaver.saves >= 5 && Math.abs(homeGoals - awayGoals) <= 1) {
    pattern = 'GOALKEEPER_HEROICS';
  } else if (rivalry.isRivalry && (hardTackles.length >= 2 || redCards.length >= 1)) {
    pattern = 'BRUISING_DERBY';
  }

  const stadium = supporterImpact.homeProfile.stadiumName;
  const opening = rivalry.isRivalry
    ? pickRandom([
        `Malam penuh tensi di ${stadium} kembali membuktikan mengapa ${rivalry.rivalryName} selalu menghadirkan cerita yang berbeda dari pertandingan biasa.`,
        `Sorak dan tekanan ${rivalry.rivalryName} mewarnai setiap jengkal rumput ${stadium} sejak menit pertama saat ${home.name} dan ${away.name} beradu gengsi.`,
      ])
    : supporterImpact.effectiveMatchdayAtmosphere >= 92
      ? pickRandom([
          `Atmosfer membara ${stadium} menjadi panggung utama drama ${home.name} kontra ${away.name} yang berakhir ${homeGoals}-${awayGoals}.`,
          `Di bawah gemuruh pendukung setia di ${stadium}, pertarungan ${home.name} melawan ${away.name} berlangsung dengan ritme yang menguras emosi.`,
        ])
      : pickRandom([
          `Pertandingan di ${stadium} berjalan dengan dinamika taktis menarik sebelum papan skor akhirnya berhenti di angka ${homeGoals}-${awayGoals}.`,
          `Laga pekan ini menghadirkan kontras karakter yang tajam antara ${home.name} dan ${away.name} sepanjang sembilan puluh menit di ${stadium}.`,
        ]);

  let turningPoint = '';
  if (pattern === 'WASTED_DOMINANCE') {
    const domClub = homeDominantLoss ? home : away;
    const domPoss = homeDominantLoss
      ? matchStats.home.possession
      : matchStats.away.possession;
    const effClub = homeDominantLoss ? away : home;
    const missCount = Math.max(
      1,
      bigMisses.filter((m) => m.teamId === domClub.id).length
    );
    turningPoint = pickRandom([
      `${domClub.name} sebenarnya menguasai bola hingga ${domPoss}%, tetapi membuang ${missCount} peluang emas krusial dan akhirnya dihukum oleh efektivitas transisi ${effClub.name}.`,
      `Dominasi penguasaan bola ${domPoss}% milik ${domClub.name} terasa hampa tanpa ketajaman di kotak penalti; sebaliknya, ${effClub.name} bermain klinis setiap kali menemukan ruang serangan balik.`,
    ]);
  } else if (pattern === 'LATE_DRAMA' && lateGoal) {
    turningPoint = pickRandom([
      `Titik balik paling dramatis hadir pada menit ${lateGoal.minute}' ketika ${lateGoal.scorerName} menuntaskan momen penentu yang langsung mengubah nasib kedua tim menjelang peluit panjang.`,
      `Ketika laga seolah sudah menemukan arah akhirnya, gol telat ${lateGoal.scorerName} pada menit ${lateGoal.minute}' meruntuhkan konsentrasi lawan dan memicu ledakan emosi di akhir laga.`,
    ]);
  } else if (pattern === 'PHILOSOPHY_CLASH') {
    const victim = clashHome ? home : away;
    const victimEval = clashHome ? homePhilosophy : awayPhilosophy;
    turningPoint = `Masalah terbesar muncul dari dalam kubu ${victim.name} sendiri: pendekatan ${victim.strategy.name} berbenturan dengan DNA ${victimEval?.profile.philosophyName ?? 'klub'} sehingga aliran bola tersendat dan kohesi antarlini runtuh saat mendapat tekanan.`;
  } else if (pattern === 'GOALKEEPER_HEROICS') {
    turningPoint = pickRandom([
      `Sorotan terbesar pantas diberikan kepada penjaga gawang ${topSaver.club.name} yang membukukan ${topSaver.saves} penyelamatan penting untuk menjaga asa timnya tetap hidup sepanjang sembilan puluh menit.`,
      `Berulang kali peluang berbahaya tercipta, tetapi ketangguhan kiper ${topSaver.club.name} dengan total ${topSaver.saves} tepisan menjadi tembok pembeda pada skor akhir ${homeGoals}-${awayGoals}.`,
    ]);
  } else if (pattern === 'BRUISING_DERBY') {
    turningPoint = `Pertandingan berubah menjadi adu ketahanan fisik dan mental—${hardTackles.length} tekel keras${redCards.length > 0 ? ` ditambah ${redCards.length} kartu merah` : ''} memecah ritme permainan sehingga ketenangan para pemimpin lapangan menjadi penentu.`;
  } else {
    turningPoint = pickRandom([
      `Kedua kubu saling bertukar momentum di setiap babak, namun penampilan menonjol ${motmName} membantu mengarahkan alur pertandingan pada momen-momen paling menentukan.`,
      `Dalam pertarungan yang relatif seimbang, ketenangan mengambil keputusan di sepertiga akhir membuat laga ini tetap menegangkan hingga menit-menit penutup.`,
    ]);
  }

  const closing = pickRandom([
    `Hasil ${homeGoals}-${awayGoals} ini menyisakan pekerjaan rumah taktis sekaligus pesan penting menjelang pekan berikutnya.`,
    `Pada akhirnya, sepak bola selalu menghukum kelengahan dan memberi penghargaan pada tim yang paling siap menghadapi tekanan sembilan puluh menit.`,
    `Sorotan kini mengarah ke laga selanjutnya untuk melihat apakah momentum ini mampu dipertahankan atau justru memicu respons keras di ruang ganti.`,
    `Dengan penampilan solid ${motmName}, laga ini menjadi salah satu sajian paling berwarna pada pekan kompetisi kali ini.`,
  ]);

  return {
    pattern,
    opening,
    turningPoint,
    closing,
    fullText: `${opening} ${turningPoint} ${closing}`,
  };
}

function buildChronologicalMatchHighlights(params: {
  home: ClubSetup;
  away: ClubSetup;
  goals: GoalEvent[];
  substitutions: MatchSubstitutionEvent[];
  events: DisciplineInjuryEvent[];
  matchEvents: MatchEvent[];
}): ChronologicalHighlightEvent[] {
  const { home, away, goals, substitutions, events, matchEvents } = params;
  const timeline: ChronologicalHighlightEvent[] = [];

  for (const g of goals) {
    const teamName = g.teamId === home.id ? home.name : away.name;
    timeline.push({
      minute: g.minute,
      category: 'GOAL',
      teamId: g.teamId,
      icon: '⚽',
      title: `${g.minute}' GOL (${teamName}) — ${g.scorerName} [${g.goalTypeLabel}]`,
      narrative: g.narrative,
    });
  }

  for (const sub of substitutions) {
    const teamName = sub.teamId === home.id ? home.name : away.name;
    const narrative =
      sub.reason === 'EARLY_FATIGUE'
        ? `Menit ${sub.minute}': Pelatih terpaksa menarik ${sub.playerOutName} lebih awal di babak pertama demi menyelamatkan ritme permainan — ${sub.playerInName} masuk menggantikannya.`
        : sub.reason === 'INJURY'
          ? `Menit ${sub.minute}': ${sub.playerInName} masuk menggantikan ${sub.playerOutName} (cedera).`
          : sub.reason === 'FATIGUE'
            ? `Menit ${sub.minute}': ${sub.playerInName} masuk menggantikan ${sub.playerOutName} (kelelahan).`
            : `Menit ${sub.minute}': ${sub.playerInName} masuk menggantikan ${sub.playerOutName} (penyegaran taktik).`;
    timeline.push({
      minute: sub.minute,
      category: 'SUB',
      teamId: sub.teamId,
      icon: '🔄',
      title:
        sub.reason === 'EARLY_FATIGUE'
          ? `${sub.minute}' Pergantian Babak Pertama (${teamName})`
          : `${sub.minute}' Pergantian (${teamName})`,
      narrative,
    });
  }

  for (const ev of events) {
    const teamName = ev.teamId === home.id ? home.name : away.name;
    const oppName = ev.teamId === home.id ? away.name : home.name;
    if (ev.type === 'RED_CARD') {
      timeline.push({
        minute: ev.minute,
        category: 'CARD',
        teamId: ev.teamId,
        icon: '🟥',
        title: `${ev.minute}' Kartu Merah (${teamName})`,
        narrative: `Menit ${ev.minute}': Wasit mengacungkan kartu merah langsung kepada ${ev.playerName} (${teamName})!`,
      });
    } else if (ev.type === 'YELLOW_CARD') {
      timeline.push({
        minute: ev.minute,
        category: 'CARD',
        teamId: ev.teamId,
        icon: '🟨',
        title: `${ev.minute}' Kartu Kuning (${teamName})`,
        narrative: `Menit ${ev.minute}': ${ev.playerName} (${teamName}) diganjar kartu kuning akibat pelanggaran keras.`,
      });
    } else if (ev.type === 'INJURY') {
      const causeText =
        ev.injurySource === 'OPPONENT_FOUL'
          ? `usai menerima tekel keras pemain ${oppName}`
          : `akibat ketegangan otot di tengah intensitas laga`;
      timeline.push({
        minute: ev.minute,
        category: 'INJURY',
        teamId: ev.teamId,
        icon: '🚑',
        title: `${ev.minute}' Cedera (${teamName})`,
        narrative: `Menit ${ev.minute}': ${ev.playerName} (${teamName}) mengalami cedera ${causeText} dan diperkirakan menepi ${ev.injuryWeeks ?? 1} pekan.`,
      });
    }
  }

  for (const me of matchEvents) {
    timeline.push({
      minute: me.minute,
      category: me.type,
      teamId: me.teamId,
      icon: me.icon,
      title: me.title,
      narrative: me.narrative,
    });
  }

  const priorityOrder: Record<ChronologicalHighlightEvent['category'], number> = {
    GOAL: 1,
    PITCH_BRAWL: 1,
    BLUNDER: 2,
    CARD: 2,
    INJURY: 3,
    WOODWORK: 4,
    GREAT_SAVE: 5,
    SHOT_BLOCKED: 5,
    CLEARANCE: 5,
    GK_SWEEPER_RUSH: 6,
    INTERCEPT: 6,
    BIG_CHANCE_MISSED: 6,
    HARD_TACKLE: 7,
    SUB: 8,
    SAVE: 9,
  };

  timeline.sort((a, b) => {
    if (a.minute !== b.minute) return a.minute - b.minute;
    return priorityOrder[a.category] - priorityOrder[b.category];
  });

  return timeline;
}

export type MatchSpotlightHookCode =
  | 'COMEBACK_VICTORY'
  | 'GIANT_KILLING'
  | 'GOALKEEPER_WALL'
  | 'WASTEFUL_DOMINANCE'
  | 'CARD_FILLED_DERBY'
  | 'TACTICAL_STALEMATE'
  | 'PHILOSOPHY_COLLAPSE'
  | 'SUPERSUB_HERO'
  | 'GENERATIONAL_SPOTLIGHT'
  | 'LATE_DRAMA_85_PLUS';

export interface MatchSpotlightHook {
  code: MatchSpotlightHookCode;
  priority: number;
  headlineTag: string;
  headline: string;
  summary: string;
  teamId?: string;
  playerName?: string;
  minute?: number;
}

export function detectMatchSpotlightHooks(params: {
  home: ClubSetup;
  away: ClubSetup;
  homeGoals: number;
  awayGoals: number;
  outcome: 'HOME_WIN' | 'DRAW' | 'AWAY_WIN';
  goals: GoalEvent[];
  events: DisciplineInjuryEvent[];
  matchEvents: MatchEvent[];
  substitutions: MatchSubstitutionEvent[];
  homeEvaluatedXI: EvaluatedPlayerSlot[];
  awayEvaluatedXI: EvaluatedPlayerSlot[];
  homeParticipants?: EvaluatedPlayerSlot[];
  awayParticipants?: EvaluatedPlayerSlot[];
  matchStats: { home: TeamMatchStatistics; away: TeamMatchStatistics };
  rivalry: ClubRivalryInfo;
  rivalryDynamicTag?: RivalryDynamicTag;
  homePhilosophy: ClubPhilosophyEvaluation;
  awayPhilosophy: ClubPhilosophyEvaluation;
}): MatchSpotlightHook[] {
  const {
    home,
    away,
    homeGoals,
    awayGoals,
    outcome,
    goals,
    events,
    matchEvents,
    substitutions,
    homeEvaluatedXI,
    awayEvaluatedXI,
    homeParticipants,
    awayParticipants,
    matchStats,
    rivalry,
    rivalryDynamicTag,
    homePhilosophy,
    awayPhilosophy,
  } = params;

  const hooks: MatchSpotlightHook[] = [];
  const sortedGoals = [...goals].sort((a, b) => a.minute - b.minute);
  const goalDiff = Math.abs(homeGoals - awayGoals);
  const winner =
    outcome === 'HOME_WIN' ? home : outcome === 'AWAY_WIN' ? away : null;
  const loser =
    outcome === 'HOME_WIN' ? away : outcome === 'AWAY_WIN' ? home : null;

  const allSlots = [
    ...(homeParticipants ?? homeEvaluatedXI),
    ...(awayParticipants ?? awayEvaluatedXI),
  ];
  const slotById = new Map<string, EvaluatedPlayerSlot>();
  for (const s of allSlots) {
    slotById.set(s.player.id, s);
  }

  // Track running score transitions for comeback & decisive late goals
  let runH = 0;
  let runA = 0;
  let homeTrailed = false;
  let awayTrailed = false;
  const decisiveGoalIds = new Set<number>();
  let lateDramaGoal: { goal: GoalEvent; kind: 'PENENTU' | 'PENYEIMBANG' } | null =
    null;

  for (let i = 0; i < sortedGoals.length; i++) {
    const g = sortedGoals[i];
    const prevH = runH;
    const prevA = runA;
    if (g.teamId === home.id) runH++;
    else runA++;

    if (runH < runA) homeTrailed = true;
    if (runA < runH) awayTrailed = true;

    const isEqualizer = prevH !== prevA && runH === runA;
    const isGoAhead =
      (prevH === prevA && runH !== runA) ||
      (prevH < prevA && runH > runA) ||
      (prevA < prevH && runA > runH);
    const isFinalLeadChange =
      i === sortedGoals.length - 1 &&
      ((outcome === 'HOME_WIN' && g.teamId === home.id && isGoAhead) ||
        (outcome === 'AWAY_WIN' && g.teamId === away.id && isGoAhead) ||
        (outcome === 'DRAW' && isEqualizer));

    if (isEqualizer || isGoAhead) {
      decisiveGoalIds.add(i);
    }
    if (g.minute >= 85 && (isFinalLeadChange || isEqualizer || isGoAhead)) {
      lateDramaGoal = {
        goal: g,
        kind: isEqualizer ? 'PENYEIMBANG' : 'PENENTU',
      };
    }
  }

  // 1. COMEBACK_VICTORY
  if (
    (outcome === 'HOME_WIN' && homeTrailed) ||
    (outcome === 'AWAY_WIN' && awayTrailed)
  ) {
    const cbClub = outcome === 'HOME_WIN' ? home : away;
    const otherClub = outcome === 'HOME_WIN' ? away : home;
    const turnGoal = [...sortedGoals]
      .reverse()
      .find((g) => g.teamId === cbClub.id && !g.isOwnGoal);
    hooks.push({
      code: 'COMEBACK_VICTORY',
      priority: 96,
      headlineTag: 'COMEBACK DRAMATIS',
      headline: `Mental Baja! ${cbClub.name} Balikkan Keadaan dan Bungkam ${otherClub.name} ${homeGoals}-${awayGoals}`,
      summary: `${cbClub.name} sempat tertinggal lebih dulu sebelum membalikkan kedudukan secara dramatis${turnGoal ? ` lewat gol penentu ${turnGoal.scorerName} pada menit ke-${turnGoal.minute}` : ''}.`,
      teamId: cbClub.id,
      playerName: turnGoal?.scorerName,
      minute: turnGoal?.minute,
    });
  }

  // 2. LATE_DRAMA_85_PLUS
  if (lateDramaGoal) {
    const lg = lateDramaGoal.goal;
    const teamName = lg.teamId === home.id ? home.name : away.name;
    hooks.push({
      code: 'LATE_DRAMA_85_PLUS',
      priority: 94,
      headlineTag: 'DRAMA MENIT AKHIR',
      headline: `Ledakan Menit ${lg.minute}'! Gol ${lateDramaGoal.kind === 'PENYEIMBANG' ? 'Penyeimbang' : 'Penentu'} ${lg.scorerName} Guncang Skor ${homeGoals}-${awayGoals}`,
      summary: `Saat laga tampak segera berakhir, ${lg.scorerName} (${teamName}) muncul di menit ke-${lg.minute} untuk mencetak gol ${lateDramaGoal.kind.toLowerCase()} yang mengubah nasib kedua tim.`,
      teamId: lg.teamId,
      playerName: lg.scorerName,
      minute: lg.minute,
    });
  }

  // 3. GIANT_KILLING
  const homeAvgOvr = average(homeEvaluatedXI.map((s) => s.player.baseOvr));
  const awayAvgOvr = average(awayEvaluatedXI.map((s) => s.player.baseOvr));
  const ovrGap = Math.abs(homeAvgOvr - awayAvgOvr);
  const underdog = homeAvgOvr < awayAvgOvr ? home : away;
  const favorite = homeAvgOvr < awayAvgOvr ? away : home;
  const underdogWon =
    (underdog.id === home.id && outcome === 'HOME_WIN') ||
    (underdog.id === away.id && outcome === 'AWAY_WIN');
  if (ovrGap >= 4.5 && (underdogWon || outcome === 'DRAW')) {
    hooks.push({
      code: 'GIANT_KILLING',
      priority: underdogWon ? 92 : 83,
      headlineTag: underdogWon ? 'PEMBUNUH RAKSASA' : 'KEJUTAN BESAR',
      headline: underdogWon
        ? `Kejutan Sensasional! ${underdog.name} Tumbangkan Raksasa ${favorite.name} ${homeGoals}-${awayGoals}`
        : `Tahan Raksasa! ${underdog.name} Paksa ${favorite.name} Berbagi Angka ${homeGoals}-${awayGoals}`,
      summary: `Meski datang dengan skuad yang terpaut ${ovrGap.toFixed(1)} poin kualitas rata-rata di bawah ${favorite.name}, ${underdog.name} tampil disiplin dan sukses ${underdogWon ? 'mencuri kemenangan gemilang' : 'menahan laju sang unggulan'}.`,
      teamId: underdog.id,
    });
  }

  // 4. CARD_FILLED_DERBY
  const totalYellow = matchStats.home.yellowCards + matchStats.away.yellowCards;
  const totalRed = matchStats.home.redCards + matchStats.away.redCards;
  const totalCards = totalYellow + totalRed;
  if (rivalry.isRivalry && (totalCards >= 6 || totalRed >= 1)) {
    const redEvent = events.find((e) => e.type === 'RED_CARD');
    const redClub = redEvent
      ? redEvent.teamId === home.id
        ? home
        : away
      : null;
    hooks.push({
      code: 'CARD_FILLED_DERBY',
      priority: totalRed >= 1 ? 90 : 84,
      headlineTag: 'DERBI PENUH KARTU',
      headline:
        totalRed >= 1 && redEvent
          ? `${rivalry.rivalryName} Membara! Kartu Merah ${redEvent.playerName} Warnai Laga ${totalCards} Kartu`
          : `Hujan Kartu di ${rivalry.rivalryName}! Wasit Keluarkan ${totalCards} Kartu dalam Duel ${homeGoals}-${awayGoals}`,
      summary: `Tensi rivalitas benar-benar meledak di lapangan dengan total ${matchStats.home.fouls + matchStats.away.fouls} pelanggaran, ${totalYellow} kartu kuning, dan ${totalRed} kartu merah${redEvent && redClub ? `, termasuk pengusiran ${redEvent.playerName} (${redClub.name}) di menit ke-${redEvent.minute}` : ''}.`,
      teamId: redEvent?.teamId,
      playerName: redEvent?.playerName,
      minute: redEvent?.minute,
    });
  }

  // 5. WASTEFUL_DOMINANCE
  const homeMissedEvents = matchEvents.filter(
    (me) => me.type === 'BIG_CHANCE_MISSED' && me.teamId === home.id
  ).length;
  const awayMissedEvents = matchEvents.filter(
    (me) => me.type === 'BIG_CHANCE_MISSED' && me.teamId === away.id
  ).length;
  const homeWasteful =
    matchStats.home.possession > 61 &&
    homeMissedEvents >= 3 &&
    outcome !== 'HOME_WIN';
  const awayWasteful =
    matchStats.away.possession > 61 &&
    awayMissedEvents >= 3 &&
    outcome !== 'AWAY_WIN';
  if (homeWasteful || awayWasteful) {
    const domClub = homeWasteful ? home : away;
    const domStats = homeWasteful ? matchStats.home : matchStats.away;
    const domMissed = homeWasteful ? homeMissedEvents : awayMissedEvents;
    hooks.push({
      code: 'WASTEFUL_DOMINANCE',
      priority: 88,
      headlineTag: 'DOMINASI HAMPA',
      headline: `Menguasai ${domStats.possession}% Bola, Tetap Gagal Menang: ${domClub.name} Frustrasi di Skor ${homeGoals}-${awayGoals}`,
      summary: `${domClub.name} mengurung pertahanan lawan dengan ${domStats.shots} tembakan, namun ${domMissed} peluang emas terbuang sia-sia dan memaksa mereka pulang tanpa poin penuh.`,
      teamId: domClub.id,
    });
  }

  // 6. SUPERSUB_HERO
  const secondHalfSubs = substitutions.filter((s) => s.minute >= 46);
  let supersubFound: {
    sub: MatchSubstitutionEvent;
    goal: GoalEvent;
    role: 'pencetak gol' | 'pemberi assist';
  } | null = null;
  for (const sub of secondHalfSubs) {
    const gIdx = sortedGoals.findIndex(
      (g) =>
        !g.isOwnGoal &&
        g.minute >= sub.minute &&
        (g.scorerId === sub.playerInId || g.assistId === sub.playerInId)
    );
    if (gIdx !== -1 && (decisiveGoalIds.has(gIdx) || sortedGoals.length <= 2)) {
      const g = sortedGoals[gIdx];
      supersubFound = {
        sub,
        goal: g,
        role: g.scorerId === sub.playerInId ? 'pencetak gol' : 'pemberi assist',
      };
      break;
    }
  }
  if (supersubFound) {
    const subClub =
      supersubFound.sub.teamId === home.id ? home : away;
    hooks.push({
      code: 'SUPERSUB_HERO',
      priority: 86,
      headlineTag: 'PAHLAWAN CADANGAN',
      headline: `Keputusan Emas! Pemain Pengganti ${supersubFound.sub.playerInName} Jadi Pembeda ${subClub.name}`,
      summary: `Masuk di menit ke-${supersubFound.sub.minute}, ${supersubFound.sub.playerInName} langsung membayar kepercayaan pelatih sebagai ${supersubFound.role} krusial pada menit ke-${supersubFound.goal.minute}.`,
      teamId: subClub.id,
      playerName: supersubFound.sub.playerInName,
      minute: supersubFound.goal.minute,
    });
  }

  // 7. GOALKEEPER_WALL
  const homeWall = matchStats.home.saves >= 6;
  const awayWall = matchStats.away.saves >= 6;
  if (homeWall || awayWall) {
    const wallIsHome =
      homeWall && (!awayWall || matchStats.home.saves >= matchStats.away.saves);
    const wallClub = wallIsHome ? home : away;
    const wallSaves = wallIsHome
      ? matchStats.home.saves
      : matchStats.away.saves;
    const gkSlot = (wallIsHome ? homeEvaluatedXI : awayEvaluatedXI).find(
      (s) => s.assignedPos === 'GK'
    );
    const gkName = gkSlot?.player.name ?? `Kiper ${wallClub.name}`;
    hooks.push({
      code: 'GOALKEEPER_WALL',
      priority: 85,
      headlineTag: 'TEMBOK DI BAWAH MISTAR',
      headline: `Tembok Baja! ${gkName} Catat ${wallSaves} Penyelamatan Gemilang untuk ${wallClub.name}`,
      summary: `Aksi luar biasa ${gkName} di bawah mistar membuat lini serang lawan kehabisan akal setelah menggagalkan ${wallSaves} tembakan tepat sasaran.`,
      teamId: wallClub.id,
      playerName: gkName,
    });
  }

  // 8. PHILOSOPHY_COLLAPSE
  const homeCollapsed =
    homePhilosophy.tier === 'BENTURAN_FILOSOFI' &&
    (outcome !== 'HOME_WIN' || homeGoals === 0);
  const awayCollapsed =
    awayPhilosophy.tier === 'BENTURAN_FILOSOFI' &&
    (outcome !== 'AWAY_WIN' || awayGoals === 0);
  if (homeCollapsed || awayCollapsed) {
    const victim = homeCollapsed ? home : away;
    const victimPhil = homeCollapsed ? homePhilosophy : awayPhilosophy;
    const victimGoals = homeCollapsed ? homeGoals : awayGoals;
    hooks.push({
      code: 'PHILOSOPHY_COLLAPSE',
      priority: 80,
      headlineTag: 'KRISIS IDENTITAS',
      headline: `Eksperimen Gagal! ${victim.name} ${victimGoals === 0 ? 'Tumpul Tanpa Gol' : 'Terpeleset'} Usai Tabrak DNA ${victimPhil.profile.philosophyName}`,
      summary: `Pilihan pendekatan ${victim.strategy.name} berbenturan langsung dengan jati diri ${victimPhil.profile.philosophyName}, membuat aliran serangan ${victim.name} terasa kehilangan jiwa.`,
      teamId: victim.id,
    });
  }

  // 9. GENERATIONAL_SPOTLIGHT
  let genSpotlight: {
    name: string;
    age: number;
    label: 'bintang muda' | 'pemain veteran';
    team: ClubSetup;
    minute: number;
    role: 'gol' | 'assist';
  } | null = null;
  for (const g of sortedGoals) {
    if (g.isOwnGoal) continue;
    const team = g.teamId === home.id ? home : away;
    const scorerSlot = slotById.get(g.scorerId);
    if (scorerSlot && (scorerSlot.player.age <= 20 || scorerSlot.player.age >= 33)) {
      genSpotlight = {
        name: scorerSlot.player.name,
        age: scorerSlot.player.age,
        label: scorerSlot.player.age <= 20 ? 'bintang muda' : 'pemain veteran',
        team,
        minute: g.minute,
        role: 'gol',
      };
      break;
    }
    if (g.assistId) {
      const assistSlot = slotById.get(g.assistId);
      if (
        assistSlot &&
        (assistSlot.player.age <= 20 || assistSlot.player.age >= 33)
      ) {
        genSpotlight = {
          name: assistSlot.player.name,
          age: assistSlot.player.age,
          label: assistSlot.player.age <= 20 ? 'bintang muda' : 'pemain veteran',
          team,
          minute: g.minute,
          role: 'assist',
        };
        break;
      }
    }
  }
  if (genSpotlight) {
    hooks.push({
      code: 'GENERATIONAL_SPOTLIGHT',
      priority: 78,
      headlineTag:
        genSpotlight.label === 'bintang muda'
          ? 'SINAR TALENTA MUDA'
          : 'KELAS SANG VETERAN',
      headline:
        genSpotlight.label === 'bintang muda'
          ? `Masa Depan Cerah! ${genSpotlight.name} (${genSpotlight.age} Tahun) Curi Panggung untuk ${genSpotlight.team.name}`
          : `Pengalaman Tak Pernah Bohong! Veteran ${genSpotlight.name} (${genSpotlight.age} Tahun) Jadi Kunci ${genSpotlight.team.name}`,
      summary: `Kontribusi ${genSpotlight.role} dari ${genSpotlight.label} ${genSpotlight.name} pada menit ke-${genSpotlight.minute} menjadi sorotan utama laga ${home.name} kontra ${away.name}.`,
      teamId: genSpotlight.team.id,
      playerName: genSpotlight.name,
      minute: genSpotlight.minute,
    });
  }

  // 10. TACTICAL_STALEMATE
  const totalSot = matchStats.home.shotsOnTarget + matchStats.away.shotsOnTarget;
  const hardTackleEvents = matchEvents.filter((e) => e.type === 'HARD_TACKLE').length;
  if (
    rivalry.isRivalry &&
    (rivalryDynamicTag === 'GRITTY_DEADLOCK' || goalDiff <= 1) &&
    totalSot <= 7 &&
    (hardTackleEvents >= 1 || matchStats.home.fouls + matchStats.away.fouls >= 20)
  ) {
    hooks.push({
      code: 'TACTICAL_STALEMATE',
      priority: 75,
      headlineTag: 'DUEL ALOT & TERTUTUP',
      headline: `Catur Taktik Alot! ${rivalry.rivalryName} Terkunci di Skor Ketat ${homeGoals}-${awayGoals}`,
      summary: `Ruang tembak nyaris tertutup sepanjang sembilan puluh menit dengan hanya ${totalSot} tembakan tepat sasaran di tengah duel lini tengah yang keras dan penuh kehati-hatian.`,
    });
  }

  // Deduplicate by code and sort by drama priority descending
  const seen = new Set<MatchSpotlightHookCode>();
  const sorted = hooks
    .filter((h) => {
      if (seen.has(h.code)) return false;
      seen.add(h.code);
      return true;
    })
    .sort((a, b) => b.priority - a.priority);

  // Ensure minimum 3 contextual hooks for routine matches
  if (sorted.length < 3) {
    const candidates: MatchSpotlightHook[] = [];
    if (!seen.has('TACTICAL_STALEMATE')) {
      candidates.push({
        code: 'TACTICAL_STALEMATE',
        priority: 42,
        headlineTag: 'ADU DISIPLIN TAKTIK',
        headline:
          winner && loser
            ? `Disiplin Berbuah Poin! ${winner.name} Taklukkan Perlawanan ${loser.name} ${homeGoals}-${awayGoals}`
            : `Saling Mengunci! ${home.name} dan ${away.name} Berbagi Angka ${homeGoals}-${awayGoals}`,
        summary: `Pertarungan lini tengah berjalan ketat dengan penguasaan bola ${matchStats.home.possession}%–${matchStats.away.possession}% sebelum kedua tim menuntaskan laga dengan skor ${homeGoals}-${awayGoals}.`,
      });
    }
    if (!seen.has('GOALKEEPER_WALL')) {
      const bestHome = matchStats.home.saves >= matchStats.away.saves;
      const gkClub = bestHome ? home : away;
      const saves = bestHome ? matchStats.home.saves : matchStats.away.saves;
      const gkSlot = (bestHome ? homeEvaluatedXI : awayEvaluatedXI).find(
        (s) => s.assignedPos === 'GK'
      );
      candidates.push({
        code: 'GOALKEEPER_WALL',
        priority: 38,
        headlineTag: 'FOKUS PENJAGA GAWANG',
        headline: `Ketenangan ${gkSlot?.player.name ?? `Kiper ${gkClub.name}`} Jaga Gawang ${gkClub.name}`,
        summary: `${gkSlot?.player.name ?? `Penjaga gawang ${gkClub.name}`} mencatatkan ${saves} penyelamatan penting untuk membantu ${gkClub.name} menjaga keseimbangan di pertandingan ini.`,
        teamId: gkClub.id,
        playerName: gkSlot?.player.name,
      });
    }
    if (!seen.has('GENERATIONAL_SPOTLIGHT')) {
      const youngestSlot = [...allSlots]
        .filter((s) => s.player.originClubId !== 'academy')
        .sort((a, b) => a.player.age - b.player.age)[0];
      if (youngestSlot) {
        const yTeam = homeEvaluatedXI.some(
          (s) => s.player.id === youngestSlot.player.id
        )
          ? home
          : away;
        candidates.push({
          code: 'GENERATIONAL_SPOTLIGHT',
          priority: 34,
          headlineTag: 'JAM TERBANG PEMAIN MUDA',
          headline: `${youngestSlot.player.name} (${youngestSlot.player.age} Tahun) Tampil Berani di Laga ${home.name} vs ${away.name}`,
          summary: `Di tengah ketatnya atmosfer pertandingan, ${youngestSlot.player.name} (${yTeam.name}) mendapat pengalaman berharga menghadapi intensitas tinggi selama sembilan puluh menit.`,
          teamId: yTeam.id,
          playerName: youngestSlot.player.name,
        });
      }
    }
    if (!seen.has('PHILOSOPHY_COLLAPSE')) {
      candidates.push({
        code: 'PHILOSOPHY_COLLAPSE',
        priority: 30,
        headlineTag: 'UJIAN IDENTITAS BERMAIN',
        headline: `Perang Filosofi: ${home.strategy.name} Kontra ${away.strategy.name}`,
        summary: `Duel taktis antara arahan ${home.coach.name} dan ${away.coach.name} mewarnai setiap pergantian fase sepanjang laga ${home.name} vs ${away.name}.`,
      });
    }
    for (const c of candidates) {
      if (sorted.length >= 3) break;
      if (!seen.has(c.code)) {
        seen.add(c.code);
        sorted.push(c);
      }
    }
  }

  return sorted.slice(0, 5);
}

// ============================================================================
// BANK 100 KOMENTAR IKONIK ADAPTASI (BERBASIS KATEGORI MOMEN PERTANDINGAN)
// ============================================================================

export type IconicCommentaryCategory =
  | 'GOAL_STANDARD'
  | 'GOAL_LONG_RANGE'
  | 'GOAL_LATE_OR_COMEBACK'
  | 'BIG_CHANCE_MISSED'
  | 'WOODWORK'
  | 'GREAT_SAVE'
  | 'GK_SWEEPER_RUSH'
  | 'INTERCEPT'
  | 'CLEARANCE'
  | 'SHOT_BLOCKED'
  | 'HARD_TACKLE'
  | 'CARD'
  | 'PITCH_BRAWL'
  | 'BLUNDER'
  | 'STALEMATE'
  | 'FULLTIME'
  | 'FULLBACK_WINGBACK'
  | 'ANCHOR_REGISTA'
  | 'PLAYMAKER_MIDFIELDER'
  | 'WINGER_FLANK'
  | 'FORWARD_HOLDUP'
  | 'LINEUP_FORM_CONTEXT'
  | 'MANAGER_TACTICS'
  | 'REFEREE_FLOW'
  | 'SUPPORTER_PULSE'
  | 'PITCH_WEATHER_SIDELINE';

export interface IconicCommentaryVars {
  player?: string;
  keeper?: string;
  defender?: string;
  team?: string;
  opponent?: string;
  minute?: number | string;
  score?: string;
  seasonRating?: string;
  coach?: string;
  replacedName?: string;
  weatherNote?: string;
  stadium?: string;
}

export const ICONIC_COMMENTARY_BANK: Record<IconicCommentaryCategory, string[]> = {
  GOAL_STANDARD: [
    "{minute}' — GOL! {player}! Simpan halaman depan koran besok pagi, karena {team} baru saja menulis mahakarya di atas rumput hijau!",
    "{minute}' — Memberi {player} ruang seluas itu di depan kotak penalti sama saja dengan menyerahkan kunci brankas kepada pencuri ulung! GOL untuk {team}!",
    "{minute}' — Sihir murni dari kaki {player}! Ia menari melewati dua kawalan sebelum mencungkil bola dingin melewati {keeper}!",
    "{minute}' — Tahan napas Anda! Umpan membelah lautan menembus jantung pertahanan {opponent}, dan {player} menuntaskannya tanpa amnesti!",
    "{minute}' — Keajaiban tidak datang dengan sendirinya—keajaiban dijemput! {player} menolak menyerah dan memaksa skor berubah menjadi {score}!",
    "{minute}' — Sihir sepak bola! Para kelabang pun pasti bermimpi memiliki satu saja kaki sekreatif milik {player} malam ini!",
    "{minute}' — Dingin bagai es di kutub utara! Berhadapan satu lawan satu dengan {keeper}, {player} hanya tersenyum dan menggulirkan bola ke sudut mati!",
    "{minute}' — Tandukan matador dari {player}! Melompat paling tinggi di antara kerumunan bek {opponent} untuk merobek jala gawang!",
    "{minute}' — Serangan balik secepat kilat! Hanya butuh tiga sentuhan dari area sendiri sebelum {player} menghukum kelengahan {opponent}!",
    "{minute}' — Gol yang lahir dari kesabaran baja! Setelah mengurung pertahanan {opponent} bertubi-tubi, {player} akhirnya menemukan celah sekecil lubang jarum!",
    "{minute}' — Panggung ini memang diciptakan untuk sang kapten! {player} memimpin lewat teladan nyata dengan gol pembakar semangat bagi {team}!",
    "{minute}' — Umpan manja membelai rumput, dan {player} datang menyambar seperti elang kelaparan! Skor kini {score}!",
    "{minute}' — Gol berdarah dingin! Saat seluruh stadion tegang menahan napas, {player} justru tampil paling tenang di muka gawang!",
    "{minute}' — Memperbesar jarak kapitalisasi skor! {player} menutup ruang kebangkitan {opponent} lewat penyelesaian klinis di tiang jauh!",
  ],

  GOAL_LONG_RANGE: [
    "{minute}' — JEBREEET! Sepakan LDR dari {player} meluncur seperti peluru kendali dan membersihkan sarang laba-laba di pojok gawang {keeper}!",
    "{minute}' — Angkat topi setinggi-tingginya untuk {player}! Tembakan voli dari luar kotak penalti yang tidak memberi kesempatan sedikit pun bagi {keeper}!",
    "{minute}' — Tembakan roket menghujam bumi dari {player}! Jala gawang {opponent} bergetar hebat oleh dentuman keras dari jarak 25 meter!",
    "{minute}' — Lupakan buku taktik sejenak dan nikmati seni murni! Sepakan melengkung {player} membelok indah di udara sebelum menghunjam tiang dalam!",
    "{minute}' — Sepakan bebas kelas dunia dari {player}! Bola melintasi pagar betis bagai melompati tembok kastil dan menukik tajam ke gawang {opponent}!",
  ],

  GOAL_LATE_OR_COMEBACK: [
    "{minute}' — {team} bangkit dari reruntuhan! {player} muncul bagai dewa penyelamat untuk mengubah papan skor menjadi {score}!",
    "{minute}' — DI MANA MAU DIPASANG PATUNGNYA?! {player} mencetak gol krusial pada menit ke-{minute} yang mengguncang seisi stadion!",
    "{minute}' — Ingat baik-baik nama ini: {player}! Pada usia yang masih begitu belia, ia menaklukkan panggung besar dengan ketenangan seorang veteran!",
    "{minute}' — Tidak masuk akal! Dari sudut yang nyaris mustahil di garis tepi kotak penalti, {player} memaksa bola bersarang di atap gawang!",
    "{minute}' — Suara gemuruh stadion seakan meruntuhkan atap tribun! {player} mencetak gol yang akan dibicarakan selama bertahun-tahun ke depan!",
    "{minute}' — Apakah kita sedang bermimpi?! {player} membalikkan keadaan di penghujung laga dan membuat bangku cadangan {team} meledak dalam euforia!",
  ],

  BIG_CHANCE_MISSED: [
    "{minute}' — PELUANG 24 KARAT! Gawang sudah melompong di depan mata, tetapi sepakan {player} justru melambung jauh ke barisan penonton paling atas!",
    "{minute}' — Iihh, ya ampun! Bagaimana mungkin peluang sematang itu gagal menjadi gol?! {player} terduduk lemas meratapi bola yang melenceng tipis di sisi tiang!",
    "{minute}' — {player} pasti tidak ingin melihat tayangan ulang momen ini malam ini! Sudah berdiri bebas tanpa kawalan, sentuhan akhirnya justru melebar!",
    "{minute}' — Nyaris saja! Bola sepakan {player} sudah melewati jangkauan {keeper}, namun bergulir pelan menyisir garis gawang tanpa ada rekan yang menyambar!",
    "{minute}' — Tendangan PHP dari {player}! Seluruh tribun sempat berdiri hendak bersorak sebelum sadar bola hanya menyentuh jaring luar!",
    "{minute}' — Keserakahan yang harus dibayar mahal! {player} memilih menembak dari sudut sempit padahal dua rekannya berdiri bebas di tengah kotak penalti!",
    "{minute}' — {player} membuang emas murni! Umpan tarik sempurna dari sisi sayap gagal dikonversi setelah sepakannya justru mengenai tulang kering sendiri!",
    "{minute}' — Refleks penyelesaian akhir {player} terlihat terburu-buru; di bawah tekanan bek {opponent}, tendangannya justru meluncur pelan ke pelukan {keeper}.",
    "{minute}' — Peluang emas ketiga yang terbuang percuma bagi {team}! Pelatih di pinggir lapangan terlihat frustrasi menendang botol air minum!",
    "{minute}' — Satu sentuhan terlalu banyak dari {player}! Alih-alih langsung menembak, ia justru memberi waktu bagi bek {opponent} untuk menutup ruang!",
  ],

  WOODWORK: [
    "{minute}' — DING! Tiang gawang menjadi sahabat terbaik {keeper} hari ini! Sepakan keras {player} memantul keluar dan membuat seisi stadion memegang kepala!",
    "{minute}' — Mistar gawang bergetar hebat! Tandukan bebas {player} sudah membuat {keeper} terpaku menjadi patung, namun Dewi Fortuna masih berpihak pada {opponent}!",
    "{minute}' — Bola memantul dua kali di tiang dan mistar! Kepanikan luar biasa melanda kotak penalti {opponent} sebelum akhirnya disapu keluar!",
    "{minute}' — Separuh stadion sudah berteriak gol! Sepakan melengkung {player} hanya berjarak beberapa milimeter dari tiang jauh {keeper}!",
    "{minute}' — Sundulan {player} sudah mengarah tepat ke sudut bawah, tetapi tiang gawang kembali menolak mentah-mentah ambisi {team}!",
  ],

  GREAT_SAVE: [
    "{minute}' — Bangkit dari sofa Anda dan pungut kembali rahang Anda! Penyelamatan refleks luar biasa dari {keeper} menepis bola yang sudah 99 persen gol!",
    "{minute}' — Tangan baja {keeper}! Terbang melayang di udara untuk menepis sundulan jarak dekat {player} di garis gawang!",
    "{minute}' — Penyelamatan ganda yang mencengangkan! {keeper} menepis tembakan pertama lalu bangkit secepat kilat memblok bola muntah dengan kakinya!",
    "{minute}' — Gawang {team} seakan dilindungi medan magnet tak kasat mata! {keeper} kembali menggagalkan peluang satu lawan satu dengan ketenangan luar biasa!",
    "{minute}' — Kaki penyelamat {keeper}! Dalam posisi tubuh sudah terjatuh ke arah berlawanan, ia masih sempat menjulurkan ujung sepatunya menepis bola!",
    "{minute}' — Penyelamatan ujung jari dari {keeper}! Bola sepakan jarak jauh {player} hanya berbelok tipis membentur mistar berkat sentuhan sarung tangannya!",
  ],

  GK_SWEEPER_RUSH: [
    "{minute}' — AKSI SWEEPER KEEPER BERANI! {keeper} berlari keluar hingga 25 meter dari sarangnya untuk menyundul bola terobosan sebelum disambar penyerang {opponent}!",
    "{minute}' — {keeper} keluar dari kotak penalti seperti libero ketiga! Sapuan kakinya yang bersih memutus umpan panjang berbahaya ke jantung pertahanan!",
  ],

  INTERCEPT: [
    "{minute}' — INTERSEP BRILIAN! {defender} membaca arah umpan terobosan lawan layaknya membaca buku terbuka dan memotong bola tepat sebelum menyentuh kaki striker!",
    "{minute}' — Otak cerdas {defender} menyelamatkan {team}! Tanpa perlu menjatuhkan diri, ia memotong jalur umpan mematikan dan langsung memicu serangan balik!",
    "{minute}' — Antisipasi kelas master dari {defender}! Ia berdiri di posisi yang tepat pada waktu yang tepat untuk mematahkan serangan balik 3 lawan 2!",
    "{minute}' — Pencurian bola yang bersih! {defender} merebut penguasaan dari kaki {player} di depan kotak penalti tanpa sedikit pun menyentuh kakinya!",
    "{minute}' — Lini belakang {team} berdiri kokoh bagai benteng granit; {defender} kembali memotong umpan silang mendatar sebelum sampai ke mulut gawang!",
  ],

  CLEARANCE: [
    "{minute}' — SAPUAN DI GARIS GAWANG! {defender} meluncur akrobatik menyapu bola tepat di bibir gawang saat {keeper} sudah mati langkah!",
    "{minute}' — Sapuan tanpa kompromi dari {defender}! Di tengah kemelut panas di depan mulut gawang, ia membuang bola jauh ke luar stadion demi meredam bahaya!",
    "{minute}' — {defender} bermain dengan kepala dingin dan hati membara! Tiga kali beruntun ia memenangi duel udara untuk mengamankan area penalti {team}!",
  ],

  SHOT_BLOCKED: [
    "{minute}' — Tembok manusia bernama {defender}! Ia mengorbankan tubuhnya untuk memblok tembakan meriam {player} di dalam kotak penalti!",
    "{minute}' — Blok krusial! Tembakan keras {player} yang meluncur deras ke sudut gawang berhasil dibelokkan oleh lutut {defender}!",
  ],

  HARD_TACKLE: [
    "{minute}' — TEKEL KERAS! {player} meluncur dengan intensitas tinggi memutus serangan balik; peluit wasit langsung berbunyi nyaring diiringi protes keras pemain {opponent}!",
    "{minute}' — Suhu pertandingan mendidih! Duel fisik tanpa ampun di lini tengah membuat wasit harus bekerja ekstra keras meredam emosi kedua kubu!",
    "{minute}' — Ini bukan sekadar pertandingan sepak bola, ini adalah perang harga diri! Tekel demi tekel keras mewarnai setiap jengkal perebutan bola di lini tengah!",
    "{minute}' — Siulan memekakkan telinga menggema dari seluruh penjuru tribun setelah pelanggaran keras terhadap {player} hanya berbuah tendangan bebas biasa!",
    "{minute}' — Pelanggaran berbahaya tepat di bibir kotak penalti! {defender} terlambat sepersekian detik dan kini memberi {opponent} hadiah tendangan bebas di lokasi ideal!",
    "{minute}' — Pertandingan terhenti sejenak karena ketegangan antarpemain; atmosfer stadion benar-benar terasa seperti gunung berapi yang siap meletus!",
  ],

  CARD: [
    "{minute}' — Peringatan keras dari wasit! Kartu kuning melayang untuk {player} setelah tekel terlambatnya menghantam pergelangan kaki lawan!",
    "{minute}' — Pelanggaran taktis yang sinis dari {player}! Ia sengaja menarik jersey lawan untuk menghentikan serangan balik cepat dan menerima kartu kuning tanpa protes!",
    "{minute}' — KARTU MERAH! Petaka bagi {team}! Tekel dua kaki yang ceroboh dari {player} membuat wasit tanpa ragu merogoh saku belakangnya!",
    "{minute}' — Bermain di atas tali tipis! {player} yang sudah mengantongi kartu kuning kembali melakukan pelanggaran berisiko dan mendapat peringatan terakhir dari wasit!",
    "{minute}' — KARTU KUNING KEDUA! Kecerobohan fatal dari {player} memaksanya mandi lebih cepat dan meninggalkan {team} berjuang dengan sepuluh pemain!",
    "{minute}' — {player} kehilangan kendali emosi! Setelah kalah berduel, ia melancarkan tekel balasan yang langsung diganjar kartu kuning oleh sang pengadil!",
    "{minute}' — Tekel gunting yang berisiko tinggi dari {player}! Beruntung wasit hanya mengeluarkan kartu kuning, namun publik tuan rumah menuntut hukuman lebih berat!",
    "{minute}' — Disiplin taktis {team} diuji berat setelah kartu merah tersebut; kini mereka harus merapatkan barisan bertahan mati-matian hingga peluit akhir!",
  ],

  PITCH_BRAWL: [
    "{minute}' — KERIBUTAN PECAH DI TENGAH LAPANGAN! Provokasi pasca-pelanggaran keras memicu aksi saling dorong belasan pemain kedua tim di laga derbi panas ini!",
    "{minute}' — Situasi nyaris tak terkendali! Wasit dan staf pelatih berlari masuk memisahkan kerumunan pemain yang bersitegang, dan kartu merah langsung dikeluarkan untuk meredam kekacauan!",
    "{minute}' — Tensi derbi mencapai titik didih! Dua pemain saling beradu kepala di pinggir lapangan sebelum kapten kedua tim turun tangan melerai!",
  ],

  BLUNDER: [
    "{minute}' — BLUNDER FATAL! Kepanikan melanda {defender}! Umpan balik tanggungnya di area sendiri justru jatuh ke kaki penyerang {opponent} dan berujung petaka!",
    "{minute}' — Keretakan rumah tangga di jantung pertahanan! {defender} salah mengantisipasi pantulan bola sederhana dan membuka jalan tol menuju gawang {team}!",
    "{minute}' — Mimpi buruk di hadapan puluhan ribu pasang mata! Kontrol bola {player} lepas di depan kotak penalti sendiri akibat tekanan kelelahan!",
    "{minute}' — Kesalahan komunikasi yang fatal antara {keeper} dan {defender}! Keduanya ragu mengambil bola hingga akhirnya dicuri lawan di mulut gawang!",
    "{minute}' — {player} pasti berharap bumi menelannya detik ini juga! Operan cerobohnya memotong area tengah langsung menjadi umpan matang bagi serangan balik {opponent}!",
    "{minute}' — Tekanan atmosfer stadion akhirnya memakan korban! {defender} terpeleset saat hendak menyapu bola dan meninggalkan ruang kosong yang mematikan!",
    "{minute}' — Tangkapan {keeper} terlepas dari pelukan! Bola licin memantul liar di depan gawang dan memicu kepanikan luar biasa di lini belakang {team}!",
    "{minute}' — Bermain di luar posisi aslinya terlihat jelas menyulitkan {player}; ia salah memperkirakan garis offside dan membuat jebakan {team} runtuh total!",
    "{minute}' — Blunder yang sulit dipercaya di level setinggi ini! {defender} gagal menghalau bola lambung pelan dan membiarkan lawan berlari bebas!",
    "{minute}' — Kelelahan fisik merusak konsentrasi {player}; umpan pendeknya terlalu lemah dan langsung dipotong oleh barisan pressing {opponent}!",
  ],

  STALEMATE: [
    "{minute}' — Catur tingkat tinggi di atas lapangan! Kedua pelatih saling mengunci ruang gerak hingga setiap umpan progresif harus diperjuangkan lewat duel fisik!",
    "{minute}' — Kebuntuan total di sepertiga akhir! {team} memutar bola dari sisi ke sisi mencari celah, namun tembok pertahanan {opponent} berdiri rapat tanpa retak sedikit pun.",
    "{minute}' — Gumaman gelisah mulai terdengar dari tribun stadion; tempo pertandingan melambat karena kedua tim terlalu berhati-hati mengambil risiko.",
    "{minute}' — Perang gesekan di lini tengah! Bola lebih banyak berkutat di lingkaran pusat lapangan dengan ruang tembak yang nyaris nol bagi kedua penyerang.",
    "{minute}' — Disiplin organisasi bertahan {opponent} memaksa {team} hanya mampu melepaskan umpan-umpan menyamping yang mudah terbaca.",
    "{minute}' — Laga yang menguji kesabaran taktis! Tidak banyak peluang bersih tercipta, namun setiap kesalahan kecil di lini tengah bisa berakibat fatal.",
    "{minute}' — Pelatih {team} berteriak memberi instruksi dari pinggir lapangan, menuntut aliran bola lebih cepat untuk membongkar parkir pertahanan berlapis lawan.",
    "{minute}' — Dua blok pertahanan yang sama-sama solid membuat para penyerang kedua tim terisolasi tanpa suplai bola matang di dalam kotak penalti.",
  ],

  FULLTIME: [
    "{minute}' — PELUIT PANJANG BERBUNYI! Mereka pikir semuanya sudah berakhir—dan kini benar-benar berakhir! {team} menutup laga dengan kemenangan {score}!",
    "{minute}' — Sejarah baru ditulis malam ini! Tim yang tidak diunggulkan menumbangkan raksasa lewat keberanian taktis dan kerja keras tanpa henti!",
    "{minute}' — Misi balas dendam tuntas dengan sempurna! Luka kekalahan pertemuan sebelumnya terbayar lunas di hadapan publik yang berpesta pora!",
    "{minute}' — Kutukan rekor pertemuan akhirnya pecah! {team} memutus rentetan hasil buruk melawan {opponent} lewat performa penuh determinasi!",
    "{minute}' — Peluit akhir disambut keheningan getir publik tuan rumah; tim mereka tampil ompong dan kehilangan jati diri permainan sepanjang 90 menit.",
    "{minute}' — Pertarungan berdarah dan keringat berakhir imbang {score}! Tidak ada yang mau mengalah hingga detik terakhir masa injury time!",
    "{minute}' — Malam yang akan dikenang selamanya oleh para pendukung {team}! Kemenangan dramatis {score} yang membuktikan mengapa sepak bola adalah drama terindah di dunia!",
  ],

  FULLBACK_WINGBACK: [
    "{minute}' — Overlap tanpa lelah dari {player}! Bek sayap {team} menyisir garis tepi lapangan bak kereta cepat dan mengirim umpan silang melengkung yang memaksa kiper {opponent} berjibaku!",
    "{minute}' — Kunci gembok di sisi sayap! {player} memenangkan duel satu lawan satu melawan winger lincah {opponent} dan menutup ruang umpan silang dengan bersih!",
    "{minute}' — Pergerakan inverted fullback yang cerdas dari {player}! Ia masuk ke lini tengah untuk menciptakan keunggulan jumlah pemain bagi {team} saat membangun serangan!",
    "{minute}' — Kecepatan pemulihan luar biasa dari {player}! Saat {opponent} melancarkan serangan balik kilat di sisi lapangan, ia berlari mundur mengejar dan merebut bola kembali!",
    "{minute}' — Umpan silang dini (early cross) mematikan dari kaki {player}! Bola melengkung tajam di antara bek tengah dan kiper {opponent}, memicu kepanikan di kotak penalti!",
    "{minute}' — Paru-paru baja milik {player}! Naik membantu serangan lalu turun menutup celah pertahanan dalam hitungan detik—ia menguasai seluruh koridor sayap {team}!",
    "{minute}' — Kombinasi satu-dua dinding yang apik di sisi lapangan! {player} membelah blok pertahanan {opponent} lewat pergerakan underlap yang tak terduga!",
    "{minute}' — Disiplin posisi yang kokoh dari {player}; ia memaksa penyerang sayap {opponent} terus melebar ke sudut mati hingga kehilangan momentum menyerang!",
    "{minute}' — Lemparan ke dalam jauh dan agresivitas pressing tinggi dari {player} membuat {opponent} kesulitan keluar dari area pertahanannya sendiri!",
    "{minute}' — Visi bek sayap modern! {player} melepaskan umpan diagonal menyilang sejauh 40 meter yang langsung membuka ruang kosong bagi serangan {team}!",
  ],

  ANCHOR_REGISTA: [
    "{minute}' — Metronom permainan {team}! {player} mengatur detak jantung pertandingan dari lini kedua lewat sirkulasi umpan pendek yang tenang di bawah tekanan!",
    "{minute}' — Kerja sunyi yang tak ternilai dari {player}! Tanpa perlu tekel spektakuler, ia menutup jalur umpan vertikal {opponent} dan memaksa lawan memutar balik serangan!",
    "{minute}' — Putaran tubuh elegan dari {player} mengecoh dua pemain pressing {opponent} sekaligus sebelum melepaskan umpan progresif ke depan!",
    "{minute}' — Jembatan vital pertahanan dan serangan! {player} turun menjemput bola di antara dua bek tengah {team} untuk memecah blokade pressing tinggi {opponent}!",
    "{minute}' — Penguasaan ruang yang cerdas dari {player}; ia berdiri persis di depan kotak penalti untuk menyapu bola kedua dan menjaga gelombang serangan {team} tetap hidup!",
    "{minute}' — Umpan pemecah garis menembus dua lapis gelandang {opponent}! {player} mengirim bola vertikal keras ke kaki penyerang dengan akurasi bedah!",
    "{minute}' — Ketenangan berdarah dingin di tengah badai! Dikelilingi tiga pemain {opponent}, {player} tetap menjaga penguasaan bola dan melepaskan timnya dari jebakan sudut!",
    "{minute}' — Sakelar pemindah arah permainan! {player} memindahkan bola dari sisi padat ke ruang terbuka di sayap seberang hanya dengan satu sentuhan akurat!",
    "{minute}' — Tameng taktis lini tengah! {player} melambatkan transisi berbahaya {opponent} lewat penempatan posisi yang disiplin hingga rekan-rekannya kembali ke formasi!",
    "{minute}' — Distribusi tanpa cacat dari {player}! Hampir setiap bangunan serangan rapi {team} dalam sepuluh menit terakhir berawal dari visi umpannya di lingkaran tengah!",
  ],

  PLAYMAKER_MIDFIELDER: [
    "{minute}' — Kuas lukis di kaki {player}! Ia menerima bola di ruang sempit half-space, berputar 180 derajat, dan mengirim umpan terobosan membelah pertahanan {opponent}!",
    "{minute}' — Konduktor orkestra {team}! {player} mendikte tempo serangan, tahu persis kapan harus mempercepat aliran bola dan kapan menahan ritme permainan!",
    "{minute}' — Sentuhan pertama yang lengket bagai magnet! {player} menjinakkan bola lambung sulit di tengah kepungan gelandang {opponent} lalu memicu kombinasi cepat!",
    "{minute}' — Umpan tanpa melihat (no-look pass) yang memukau publik stadion! {player} mengecoh seluruh garis pertahanan {opponent} dan membuka ruang tembak di depan kotak penalti!",
    "{minute}' — Mobilitas box-to-box tanpa henti dari {player}! Baru saja membantu merebut bola di area sendiri, kini ia sudah muncul sebagai opsi umpan di bibir kotak penalti {opponent}!",
    "{minute}' — Kecerdasan mencari celah antar-lini! {player} menyelinap ke titik buta di belakang gelandang bertahan {opponent} dan menciptakan kekacauan struktural!",
    "{minute}' — Umpan cungkil lembut melewati kepala bek tengah! {player} memperlihatkan imajinasi tingkat tinggi untuk membongkar pertahanan rapat {opponent}!",
    "{minute}' — Pressing balik agresif dipimpin langsung oleh {player}! Hanya tiga detik setelah kehilangan bola, ia memaksa gelandang {opponent} membuat umpan panik!",
    "{minute}' — Duet segitiga cepat di lini tengah yang diotaki {player} membuat para pemain {opponent} hanya bisa mengejar bayangan bola!",
    "{minute}' — Visi 360 derajat dari {player}! Sebelum bola datang ke kakinya, ia sudah memindai seluruh lapangan dan langsung mengirim umpan satu sentuhan mematikan!",
  ],

  WINGER_FLANK: [
    "{minute}' — Tarian samba di garis tepi! {player} mengecoh bek sayap {opponent} lewat gerak tipu bahu dan menusuk tajam ke dalam kotak penalti!",
    "{minute}' — Aksi cut-inside khas yang berbahaya! {player} menggiring bola dari sisi sayap ke tengah lapangan dan memaksa dua bek {opponent} turun menutup ruang!",
    "{minute}' — Akselerasi eksplosif dari {player}! Dari posisi diam, ia meledak meninggalkan kawalan bek {opponent} sejauh tiga langkah di sisi lapangan!",
    "{minute}' — Bek {opponent} terpaksa melakukan pelanggaran taktis setelah kewalahan menghadapi kelincahan dribel {player} di koridor sayap!",
    "{minute}' — Etos kerja defensif yang patut dipuji! {player} berlari mundur puluhan meter membantu bek sayap {team} menggagalkan serangan sayap {opponent}!",
    "{minute}' — Umpan tarik mendatar yang sangat berbahaya dari {player}! Ia menembus hingga garis akhir sebelum mengirim bola ke titik penalti!",
    "{minute}' — Lebar lapangan {team} hidup sepenuhnya berkat {player}; ia terus menarik bek sayap {opponent} keluar sehingga tercipta celah besar di lini tengah!",
    "{minute}' — Teknik kontrol bola dekat yang memukau! {player} meliuk-liuk melewati dua pemain {opponent} di ruang selebar sapu tangan!",
    "{minute}' — Tusukan diagonal tanpa bola dari {player}! Ia memanfaatkan ruang di belakang bek sayap {opponent} yang terlambat turun!",
    "{minute}' — Duel sayap yang menghibur penonton! {player} kembali memenangkan adu kecepatan dan mengirimkan umpan silang melengkung ke tiang jauh!",
  ],

  FORWARD_HOLDUP: [
    "{minute}' — Peran pemantul kelas atas dari {player}! Ia menahan himpitan fisik dua bek tengah {opponent} dengan punggungnya sebelum memantulkan bola matang ke lini kedua!",
    "{minute}' — Pergerakan False 9 yang cerdik! {player} turun jauh ke lini tengah, memancing bek tengah {opponent} keluar dari posisinya dan membuka ruang bagi pelari sayap {team}!",
    "{minute}' — Lari pancingan tanpa menyentuh bola dari {player} mengecoh seluruh garis pertahanan {opponent} dan membuka jalur serangan bersih!",
    "{minute}' — Dominasi duel udara! {player} memenangkan bola lambung panjang melawan bek tangguh {opponent} dan mengarahkannya tepat ke jalur lari rekannya!",
    "{minute}' — Pekerjaan kotor di garis depan! {player} terus menekan kiper dan bek tengah {opponent} saat membangun serangan hingga mereka terpaksa membuang bola sembarangan!",
    "{minute}' — Sentuhan dinding satu kali yang presisi dari {player} di tepi kotak penalti membelah rapatnya duet bek tengah {opponent}!",
    "{minute}' — Ketahanan fisik luar biasa! Meski terus ditarik dan didorong bek {opponent}, {player} tetap berdiri kokoh menjaga penguasaan bola di sepertiga akhir!",
    "{minute}' — Pergerakan menyerong ke kanal sayap dari {player} menyeret bek tengah {opponent} keluar dari jantung pertahanan!",
    "{minute}' — Insting ruang yang tajam dari {player}; ia meloloskan diri dari jebakan offside {opponent} dan mengirim umpan silang berbahaya dari sisi kotak penalti!",
    "{minute}' — Meski belum mencatatkan nama di papan skor, pergerakan tanpa bola dan pantulan cerdas {player} menjadi poros utama seluruh serangan {team}!",
  ],

  LINEUP_FORM_CONTEXT: [
    "{minute}' — Dengan rata-rata rating {seasonRating} musim ini, setiap pergerakan {player} selalu diawasi ketat dua pemain {opponent} begitu bola mendekat.",
    "{minute}' — Kepercayaan pelatih kepada {player} sebagai starter mulai terlihat masuk akal; pergerakannya sederhana tapi disiplin menjaga bentuk {team}.",
    "{minute}' — Di bangku cadangan {team}, {replacedName} tampak mengikuti laga dengan serius setelah dirotasi dari daftar sebelas pertama malam ini.",
    "{minute}' — Setelah melewati periode performa yang sempat naik-turun musim ini, {player} mencoba memulihkan kepercayaan diri lewat sentuhan-sentuhan aman.",
    "{minute}' — Catatan kontribusi gol dan assist {player} musim ini jelas membuat garis pertahanan {opponent} enggan memberi ruang sedikit pun.",
    "{minute}' — Sebagai salah satu pemain paling konsisten {team} sejauh ini (rating {seasonRating}), {player} tetap menjadi tujuan utama saat membangun serangan.",
    "{minute}' — Kecepatan adaptasi {player} di lini {team} memberi opsi rotasi berharga tanpa mengganggu keseimbangan kolektif.",
  ],

  MANAGER_TACTICS: [
    "{minute}' — {coach} berdiri di tepi area teknis sambil memberi kode tangan agar lini tengah {team} lebih rapat menutup jalur umpan tengah.",
    "{minute}' — Asisten pelatih {team} tampak berdiskusi cepat menggunakan tablet taktik di bangku cadangan sebelum menyampaikan catatan ke {coach}.",
    "{minute}' — Tiga pemain cadangan {team} mulai melakukan pemanasan lebih intens di pinggir lapangan, pertanda opsi penyegaran sedang disiapkan.",
    "{minute}' — {coach} meminta barisan depan {team} menahan tekanan sejenak dan kembali membentuk blok menengah yang lebih rapi.",
    "{minute}' — Dari sisi lapangan, staf pelatih {opponent} terus mengingatkan bek sayap mereka untuk disiplin menjaga jarak terhadap pemain sayap {team}.",
    "{minute}' — Perubahan kecil terlihat dalam arah bangun serangan {team} setelah {coach} memberi instruksi agar sirkulasi bola lebih banyak digeser ke sisi lapangan.",
    "{minute}' — Kedua pelatih tampak sabar membaca tempo; belum ada perubahan drastis selain koreksi posisi ringan dari garis tepi.",
  ],

  REFEREE_FLOW: [
    "{minute}' — Keputusan tenang dari wasit: ia menerapkan advantage agar serangan {team} tetap mengalir mulus tanpa memutus ritme permainan.",
    "{minute}' — Bendera hakim garis terangkat untuk offside tipis! Garis pertahanan tinggi {opponent} kembali berhasil menjebak pergerakan {player}.",
    "{minute}' — Wasit memanggil kapten kedua tim secara singkat untuk menenangkan tensi di lini tengah tanpa perlu mengeluarkan kartu.",
    "{minute}' — Aliran laga cukup terjaga karena wasit memilih berkomunikasi langsung dengan {player} usai pelanggaran ringan di area netral.",
    "{minute}' — Posisi wasit yang dekat dengan kejadian membuat klaim pelanggaran dari kubu {opponent} langsung ditepis dengan isyarat lanjut bermain.",
    "{minute}' — Hakim garis bekerja cermat memantau pergerakan tanpa bola {player} yang terus menguji sejajarnya barisan belakang {opponent}.",
    "{minute}' — Lemparan ke dalam dan tendangan bebas cepat dibiarkan berjalan lancar oleh wasit guna menjaga tempo pertandingan tetap hidup.",
  ],

  SUPPORTER_PULSE: [
    "{minute}' — Nyanyian suporter tandang {opponent} terdengar lantang di tengah kebuntuan laga, berusaha membakar semangat tim kesayangan mereka.",
    "{minute}' — Tepuk tangan apresiasi mengalir dari tribun {stadium} melihat kerja keras para pemain {team} mengejar bola tanpa henti.",
    "{minute}' — Gumaman tegang mulai terasa di bangku penonton {stadium} setiap kali bola berada di dekat area berbahaya.",
    "{minute}' — Meski tempo sedikit melambat, dukungan ritmis dari tribun menjaga fokus para pemain {team} tetap terjaga.",
    "{minute}' — Setiap tekel bersih dan sapuan rapi langsung disambut sorak pendek penonton sebagai bentuk penghargaan atas disiplin bertahan.",
    "{minute}' — Ribuan suporter {team} kembali menaikkan volume suara saat tim mulai membangun serangan sabar dari belakang.",
    "{minute}' — Suasana tribun {stadium} terasa fokus dan dewasa; penonton menikmati adu strategi yang berjalan ketat di tengah lapangan.",
  ],

  PITCH_WEATHER_SIDELINE: [
    "{minute}' — {weatherNote} Para pemain terlihat menyesuaikan bobot umpan agar bola tetap mudah dikontrol.",
    "{minute}' — Kondisi permukaan lapangan mulai memengaruhi pijakan pemain {team}; {weatherNote}",
    "{minute}' — Tim medis sempat bersiap di pinggir lapangan saat seorang pemain merasakan ketegangan otot di babak yang berat ini. {weatherNote}",
    "{minute}' — Kiper kedua tim tampak lebih berhati-hati saat menendang bola jauh karena {weatherNote}",
    "{minute}' — Pergerakan tanpa bola di sepertiga tengah disesuaikan dengan ritme lapangan; {weatherNote}",
    "{minute}' — Stamina mulai diuji lebih nyata dalam situasi seperti ini. {weatherNote}",
    "{minute}' — Beberapa pemain mengganti ritme umpan silang menjadi umpan mendatar terukur mengingat {weatherNote}",
  ],
};

export function renderIconicCommentaryTemplate(
  template: string,
  vars: IconicCommentaryVars,
  stripMinutePrefix = true
): string {
  const safeVars: Record<string, string> = {
    player: vars.player || 'Pemain Kunci',
    keeper: vars.keeper || 'Penjaga Gawang',
    defender: vars.defender || 'Bek Andalan',
    team: vars.team || 'Tim',
    opponent: vars.opponent || 'Lawan',
    minute: String(vars.minute ?? 45),
    score: vars.score || '0-0',
    seasonRating: vars.seasonRating || '6.70',
    coach: vars.coach || 'Pelatih',
    replacedName: vars.replacedName || 'rekan setimnya',
    weatherNote:
      vars.weatherNote ||
      'Kondisi lapangan relatif stabil dan mendukung jalannya permainan.',
    stadium: vars.stadium || 'stadion',
  };

  let formatted = template.replace(
    /\{(player|keeper|defender|team|opponent|minute|score|seasonRating|coach|replacedName|weatherNote|stadium)\}/g,
    (_, key: string) => safeVars[key] ?? ''
  );

  // Hapus prefiks "{minute}' — " di awal kalimat jika komponen UI sudah menampilkan badge menit terpisah
  if (stripMinutePrefix) {
    formatted = formatted.replace(/^\d+'\s*[—-]\s*/, '');
  }

  return formatted;
}

export function pickUniqueIconicCommentary(params: {
  category: IconicCommentaryCategory;
  vars: IconicCommentaryVars;
  usedKeys: Set<string>;
  rng?: () => number;
  stripMinutePrefix?: boolean;
}): string {
  const {
    category,
    vars,
    usedKeys,
    rng = Math.random,
    stripMinutePrefix = true,
  } = params;

  const pool = ICONIC_COMMENTARY_BANK[category];
  const availableIndices: number[] = [];

  for (let i = 0; i < pool.length; i++) {
    const key = `${category}:${i}`;
    if (!usedKeys.has(key)) {
      availableIndices.push(i);
    }
  }

  const chosenIndex =
    availableIndices.length > 0
      ? availableIndices[Math.floor(rng() * availableIndices.length)]
      : Math.floor(rng() * pool.length);

  usedKeys.add(`${category}:${chosenIndex}`);
  return renderIconicCommentaryTemplate(
    pool[chosenIndex],
    vars,
    stripMinutePrefix
  );
}

export function resolveActivePlayerForCommentaryCategory(
  category: IconicCommentaryCategory,
  activePitchSlots: ReadonlyArray<EvaluatedPlayerSlot>,
  rng: () => number = Math.random
): EvaluatedPlayerSlot | null {
  if (activePitchSlots.length === 0) return null;

  const pickFromPositions = (targets: string[]): EvaluatedPlayerSlot | null => {
    const matches = activePitchSlots.filter((s) =>
      targets.includes(s.assignedPos as string)
    );
    if (matches.length === 0) return null;
    return matches[Math.floor(rng() * matches.length)];
  };

  const outfield = activePitchSlots.filter((s) => s.assignedPos !== 'GK');
  const fallbackPool = outfield.length > 0 ? outfield : activePitchSlots;
  const pickFallback = () =>
    fallbackPool[Math.floor(rng() * fallbackPool.length)];

  switch (category) {
    case 'FULLBACK_WINGBACK':
      return (
        pickFromPositions(['LB', 'RB', 'LWB', 'RWB']) ??
        pickFromPositions(['CB', 'LM', 'RM']) ??
        pickFallback()
      );
    case 'ANCHOR_REGISTA':
      return (
        pickFromPositions(['CDM']) ??
        pickFromPositions(['CM']) ??
        pickFallback()
      );
    case 'PLAYMAKER_MIDFIELDER':
      return (
        pickFromPositions(['CAM', 'CM']) ??
        pickFromPositions(['CDM', 'LW', 'RW', 'LM', 'RM']) ??
        pickFallback()
      );
    case 'WINGER_FLANK':
      return (
        pickFromPositions(['LW', 'RW', 'LM', 'RM']) ??
        pickFromPositions(['LB', 'RB', 'LWB', 'RWB', 'CAM', 'ST']) ??
        pickFallback()
      );
    case 'FORWARD_HOLDUP':
      return (
        pickFromPositions(['ST', 'CF']) ??
        pickFromPositions(['LW', 'RW', 'CAM']) ??
        pickFallback()
      );
    default:
      return pickFallback();
  }
}

// ============================================================================
// SINGLE SOURCE OF TRUTH: LEDGER KEJADIAN, STATISTIK & RATING PROPORSIONAL
// ============================================================================

function diminishingSum(count: number, firstVal: number, decay: number): number {
  let total = 0;
  for (let i = 0; i < count; i += 1) {
    total += firstVal * Math.pow(1 - decay, i);
  }
  return total;
}

const formatSignedDelta = (val: number, label: string): string =>
  `${val >= 0 ? '+' : ''}${val.toFixed(2)} ${label}`;

export function computeBalancedPlayerMatchRating(
  stats: PlayerMatchPerformanceStats,
  teamWon: boolean,
  teamDrew: boolean,
  context?: {
    lateDecisiveGoals?: number;
    brawlRedCard?: boolean;
    blunderLedToGoal?: boolean;
    hardFouls?: number;
  }
): number {
  const summary: string[] = [];
  let raw = 6.5;

  // Penyesuaian hasil tim moderat (khusus menit bermain >= 45')
  if (stats.minutesPlayed >= 45) {
    if (teamWon) {
      raw += 0.25;
      summary.push('+0.25 Menang');
    } else if (!teamDrew) {
      raw -= 0.2;
      summary.push('-0.20 Kalah');
    }
  }

  // Penambahan proporsional dengan diminishing returns
  if (stats.goals > 0) {
    let goalBonus = diminishingSum(stats.goals, 1.15, 0.35);
    const lateCount = context?.lateDecisiveGoals ?? 0;
    if (lateCount > 0) {
      goalBonus += lateCount * 0.15;
    }
    raw += goalBonus;
    summary.push(
      formatSignedDelta(
        goalBonus,
        stats.goals > 1 ? `Gol (${stats.goals}x)` : 'Gol'
      )
    );
  }

  if (stats.assists > 0) {
    const assistBonus = diminishingSum(stats.assists, 0.75, 0.35);
    raw += assistBonus;
    summary.push(
      formatSignedDelta(
        assistBonus,
        stats.assists > 1 ? `Assist (${stats.assists}x)` : 'Assist'
      )
    );
  }

  const defActions =
    stats.interceptions + stats.clearances + stats.shotsBlocked;
  if (defActions > 0) {
    const defBonus = Math.min(1.25, diminishingSum(defActions, 0.32, 0.32));
    raw += defBonus;
    const defLabel =
      defActions === stats.interceptions
        ? 'Intersep'
        : defActions === stats.clearances
          ? 'Sapuan'
          : defActions === stats.shotsBlocked
            ? 'Blok'
            : 'Aksi Bertahan';
    summary.push(
      formatSignedDelta(
        defBonus,
        defActions > 1 ? `${defLabel} (${defActions}x)` : defLabel
      )
    );
  }

  if (stats.tacticalHighlights > 0) {
    const tacBonus = Math.min(
      0.68,
      diminishingSum(stats.tacticalHighlights, 0.24, 0.3)
    );
    raw += tacBonus;
    summary.push(formatSignedDelta(tacBonus, 'Kontribusi Taktis'));
  }

  if (stats.saves > 0) {
    const saveBonus = Math.min(1.1, diminishingSum(stats.saves, 0.28, 0.35));
    raw += saveBonus;
    summary.push(
      formatSignedDelta(
        saveBonus,
        stats.saves > 1 ? `Penyelamatan (${stats.saves}x)` : 'Penyelamatan'
      )
    );
  }

  if (stats.sweeperActions > 0) {
    const sweepBonus = stats.sweeperActions * 0.35;
    raw += sweepBonus;
    summary.push(formatSignedDelta(sweepBonus, 'Sweeper'));
  }

  if (stats.woodworkHits > 0) {
    const woodBonus = stats.woodworkHits * 0.08;
    raw += woodBonus;
    summary.push(formatSignedDelta(woodBonus, 'Tiang Gawang'));
  }

  const isBacklineOrGk = ['GK', 'CB', 'LB', 'RB', 'LWB', 'RWB'].includes(
    stats.position
  );
  if (stats.goalsConcededWhileOnPitch === 0 && stats.minutesPlayed >= 60) {
    if (isBacklineOrGk) {
      raw += 0.4;
      summary.push('+0.40 Clean Sheet');
    } else if (stats.position === 'CDM') {
      raw += 0.2;
      summary.push('+0.20 Clean Sheet');
    }
  }

  // Pengurangan proporsional (penyeimbang)
  if (isBacklineOrGk && stats.goalsConcededWhileOnPitch > 0) {
    const concPen = stats.goalsConcededWhileOnPitch * 0.22;
    raw -= concPen;
    summary.push(
      formatSignedDelta(
        -concPen,
        `Kebobolan (${stats.goalsConcededWhileOnPitch}x)`
      )
    );
  }

  if (stats.bigChancesMissed > 0) {
    let missPen = 0;
    for (let i = 0; i < stats.bigChancesMissed; i += 1) {
      missPen += i === 0 ? 0.35 : i === 1 ? 0.25 : 0.18;
    }
    raw -= missPen;
    summary.push(
      formatSignedDelta(
        -missPen,
        stats.bigChancesMissed > 1
          ? `Peluang Gagal (${stats.bigChancesMissed}x)`
          : 'Peluang Gagal'
      )
    );
  }

  if (stats.foulsCommitted > 0) {
    const hardFouls = clamp(context?.hardFouls ?? 0, 0, stats.foulsCommitted);
    const routineFouls = Math.max(0, stats.foulsCommitted - hardFouls);
    const extraRoutine = Math.max(0, routineFouls - 2);
    const foulPen = hardFouls * 0.12 + extraRoutine * 0.06;
    if (foulPen > 0) {
      raw -= foulPen;
      summary.push(formatSignedDelta(-foulPen, 'Pelanggaran'));
    }
  }

  if (stats.yellowCards > 0) {
    const yPen = stats.yellowCards * 0.3;
    raw -= yPen;
    summary.push(formatSignedDelta(-yPen, 'Kartu Kuning'));
  }

  if (stats.redCards > 0) {
    const rPen = context?.brawlRedCard
      ? 1.6 * stats.redCards
      : 1.25 * stats.redCards;
    raw -= rPen;
    summary.push(
      formatSignedDelta(
        -rPen,
        context?.brawlRedCard ? 'Kartu Merah Keributan' : 'Kartu Merah'
      )
    );
  }

  if (stats.blunders > 0) {
    const bPen = context?.blunderLedToGoal
      ? 1.55 * stats.blunders
      : 1.2 * stats.blunders;
    raw -= bPen;
    summary.push(
      formatSignedDelta(
        -bPen,
        context?.blunderLedToGoal ? 'Blunder Fatal Gol' : 'Blunder'
      )
    );
  }

  // Kompresi non-linear & pembulatan 1 desimal (clamp 4.0 - 10.0)
  let compressed = raw;
  if (raw > 8.5) {
    compressed = 8.5 + (raw - 8.5) * 0.5;
  } else if (raw < 5.5) {
    compressed = 5.5 - (5.5 - raw) * 0.6;
  }
  const finalRating = Number(clamp(compressed, 4.0, 10.0).toFixed(1));
  stats.ratingDeltaSummary = summary;
  stats.finalRating = finalRating;
  return finalRating;
}

export function buildUnifiedMatchLedger(params: {
  home: ClubSetup;
  away: ClubSetup;
  homeEvaluatedXI: EvaluatedPlayerSlot[];
  awayEvaluatedXI: EvaluatedPlayerSlot[];
  homeParticipants: EvaluatedPlayerSlot[];
  awayParticipants: EvaluatedPlayerSlot[];
  goals: GoalEvent[];
  events: DisciplineInjuryEvent[];
  baseMatchEvents: MatchEvent[];
  defensiveEvents: MatchEvent[];
  substitutions: MatchSubstitutionEvent[];
  homeGkSaves: number;
  awayGkSaves: number;
  homePossession: number;
  awayPossession: number;
  isRivalry: boolean;
  blunder?: BlunderEvent | null;
  pitchBrawl?: PitchBrawlEvent | null;
  pitchAndWeather?: MatchPitchAndWeather;
  wetPitchAlreadyApplied?: boolean;
  captainAuraAlreadyApplied?: boolean;
}): UnifiedMatchLedgerEntry[] {
  const {
    home,
    away,
    homeEvaluatedXI,
    awayEvaluatedXI,
    homeParticipants,
    awayParticipants,
    goals,
    events,
    baseMatchEvents,
    defensiveEvents,
    substitutions,
    homeGkSaves,
    awayGkSaves,
    homePossession,
    awayPossession,
    isRivalry,
    blunder,
    pitchBrawl,
    pitchAndWeather,
    wetPitchAlreadyApplied = false,
    captainAuraAlreadyApplied = false,
  } = params;

  const isWetPitch =
    pitchAndWeather?.weather === 'HEAVY_DOWNPOUR' ||
    pitchAndWeather?.weather === 'LIGHT_RAIN_SLICK';

  const ledger: UnifiedMatchLedgerEntry[] = [];
  const usedMinutes = new Set<number>();

  const sideOf = (teamId: string): 'HOME' | 'AWAY' =>
    teamId === home.id ? 'HOME' : 'AWAY';

  const getActiveAt = (teamId: string, minute: number): EvaluatedPlayerSlot[] => {
    const isHome = teamId === home.id;
    const starters = isHome ? homeEvaluatedXI : awayEvaluatedXI;
    const allP = isHome ? homeParticipants : awayParticipants;
    const activeMap = new Map<string, EvaluatedPlayerSlot>();
    for (const s of starters) activeMap.set(s.player.id, s);

    const teamSubs = substitutions
      .filter((sub) => sub.teamId === teamId && sub.minute <= minute)
      .sort((a, b) => a.minute - b.minute);
    for (const sub of teamSubs) {
      activeMap.delete(sub.playerOutId);
      const subSlot = allP.find((p) => p.player.id === sub.playerInId);
      if (subSlot) {
        activeMap.set(subSlot.player.id, subSlot);
      } else {
        const ref = starters.find((s) => s.player.id === sub.playerOutId);
        if (ref) {
          activeMap.set(sub.playerInId, {
            ...ref,
            assignedPos: sub.playerInPos,
            player: { ...ref.player, id: sub.playerInId, name: sub.playerInName },
          });
        }
      }
    }
    for (const ev of events) {
      if (ev.type === 'RED_CARD' && ev.teamId === teamId && ev.minute <= minute) {
        activeMap.delete(ev.playerId);
      }
    }
    return Array.from(activeMap.values());
  };

  // 1. GOALS (100% 1:1 with goals[])
  const entangledIdSet = new Set<string>();
  for (const slot of [...homeEvaluatedXI, ...awayEvaluatedXI]) {
    if (slot.entangledPartnerIds && slot.entangledPartnerIds.length > 0) {
      entangledIdSet.add(slot.player.id);
    }
  }

  const sortedGoals = [...goals].sort((a, b) => a.minute - b.minute);
  let rHome = 0;
  let rAway = 0;
  for (const g of sortedGoals) {
    const prevH = rHome;
    const prevA = rAway;
    const side = sideOf(g.teamId);
    if (side === 'HOME') rHome += 1;
    else rAway += 1;
    const isEqualizer = prevH !== prevA && rHome === rAway;
    const isLeadFlip =
      (prevH < prevA && rHome > rAway) ||
      (prevA < prevH && rAway > rHome) ||
      (prevH === prevA && rHome !== rAway);
    const isLateDecisive = g.minute >= 80 && (isEqualizer || isLeadFlip);
    const isObserverLateGoal =
      g.minute >= 78 && Math.abs(prevH - prevA) <= 1 && !g.isOwnGoal;
    const oppTeamId = side === 'HOME' ? away.id : home.id;
    const oppGk = getActiveAt(oppTeamId, g.minute).find((s) => s.assignedPos === 'GK');
    const quantumPrincipleTag: UnifiedMatchLedgerEntry['quantumPrincipleTag'] =
      g.isQuantumTunneling
        ? 'QUANTUM_TUNNELING'
        : isObserverLateGoal || (isRivalry && !g.isOwnGoal && g.minute >= 70)
          ? 'OBSERVER_EFFECT'
          : !g.isOwnGoal && entangledIdSet.has(g.scorerId)
            ? 'ENTANGLEMENT'
            : undefined;
    usedMinutes.add(g.minute);
    ledger.push({
      minute: g.minute,
      side,
      eventType: 'GOAL',
      primaryPlayerId: g.scorerId,
      primaryPlayerName: g.scorerName,
      secondaryPlayerId: g.assistId,
      secondaryPlayerName: g.assistName,
      defenderPlayerId: g.concededPenaltyById ?? oppGk?.player.id,
      defenderPlayerName: g.concededPenaltyByName ?? oppGk?.player.name,
      isLateDecisive,
      isOwnGoal: g.isOwnGoal,
      isPenalty: g.isPenalty,
      isQuantumTunneling: g.isQuantumTunneling,
      goalType: g.goalType,
      quantumPrincipleTag,
    });
  }

  // 2. PITCH_BRAWL (reduced by 30% when a high-leadership captain >= 80 is active on pitch)
  if (pitchBrawl) {
    const anyCaptainAura =
      hasHighLeadershipCaptainOnPitch(homeParticipants, events, pitchBrawl.minute) ||
      hasHighLeadershipCaptainOnPitch(awayParticipants, events, pitchBrawl.minute);
    const suppressedByCaptain =
      !captainAuraAlreadyApplied && anyCaptainAura && Math.random() < 0.3;
    if (!suppressedByCaptain) {
      usedMinutes.add(pitchBrawl.minute);
      ledger.push({
        minute: pitchBrawl.minute,
        side: sideOf(pitchBrawl.triggerTeamId),
        eventType: 'PITCH_BRAWL',
        primaryPlayerId: pitchBrawl.provokerPlayerId,
        primaryPlayerName: pitchBrawl.provokerPlayerName,
        secondaryPlayerId: pitchBrawl.victimPlayerId,
        secondaryPlayerName: pitchBrawl.victimPlayerName,
        defenderPlayerId: pitchBrawl.victimPlayerId,
        defenderPlayerName: pitchBrawl.victimPlayerName,
        doubleRed: pitchBrawl.doubleRed,
      });
    }
  }

  // 3. BLUNDER (1.20x hazard on wet pitch; -25% when team's captain leadership >= 80 is active)
  if (blunder) {
    const blunderParticipants =
      blunder.teamId === home.id ? homeParticipants : awayParticipants;
    const blunderCaptainAura = hasHighLeadershipCaptainOnPitch(
      blunderParticipants,
      events,
      blunder.minute
    );
    const suppressedByCaptain =
      !captainAuraAlreadyApplied && blunderCaptainAura && Math.random() < 0.25;
    if (!suppressedByCaptain) {
      usedMinutes.add(blunder.minute);
      ledger.push({
        minute: blunder.minute,
        side: sideOf(blunder.teamId),
        eventType: 'BLUNDER',
        primaryPlayerId: blunder.playerId,
        primaryPlayerName: blunder.playerName,
        ledToGoal: blunder.resultedInGoal,
      });
    }
  } else if (isWetPitch && !wetPitchAlreadyApplied) {
    const isHomeSide = Math.random() < 0.5;
    const teamParticipants = isHomeSide ? homeParticipants : awayParticipants;
    const captainAura = hasHighLeadershipCaptainOnPitch(teamParticipants, events, 64);
    const slickBlunderChance = 0.09 * 1.2 * (captainAura ? 0.75 : 1.0);
    if (Math.random() < slickBlunderChance) {
      const m = 22 + Math.floor(Math.random() * 58);
      const activePool = getActiveAt(isHomeSide ? home.id : away.id, m).filter((s) =>
        ['GK', 'CB', 'LB', 'RB', 'CDM', 'CM'].includes(s.assignedPos)
      );
      const culprit =
        activePool.length > 0
          ? activePool[Math.floor(Math.random() * activePool.length)]
          : undefined;
      if (culprit) {
        usedMinutes.add(m);
        ledger.push({
          minute: m,
          side: isHomeSide ? 'HOME' : 'AWAY',
          eventType: 'BLUNDER',
          primaryPlayerId: culprit.player.id,
          primaryPlayerName: culprit.player.name,
          ledToGoal: false,
        });
      }
    }
  }

  // 4. CARDS (YELLOW, SECOND_YELLOW, RED) & INJURIES
  const brawlRedIds = new Set(pitchBrawl?.redCardPlayerIds ?? []);
  const injuredPlayerIds = new Set<string>();
  const finalScoreDiffAbs = Math.abs(rHome - rAway);

  for (const ev of events) {
    if (ev.type === 'YELLOW_CARD') {
      usedMinutes.add(ev.minute);
      const cardIncident =
        ev.cardIncident ??
        resolveCardInfractionAndSuspension({
          cardKind: 'YELLOW',
          minute: ev.minute,
          isPitchBrawl: Boolean(
            pitchBrawl?.yellowCardPlayerIds.includes(ev.playerId)
          ),
          isDerbyOrRivalry: isRivalry,
          scoreDiffAbs: finalScoreDiffAbs,
        });
      ledger.push({
        minute: ev.minute,
        side: sideOf(ev.teamId),
        eventType: 'CARD',
        primaryPlayerId: ev.playerId,
        primaryPlayerName: ev.playerName,
        cardKind: 'YELLOW',
        cardIncident,
        suspendedNextWeek: ev.suspendedNextWeek,
      });
    } else if (ev.type === 'RED_CARD') {
      usedMinutes.add(ev.minute);
      const cardKind = ev.isSecondYellow ? 'SECOND_YELLOW' : 'RED';
      const cardIncident =
        ev.cardIncident ??
        resolveCardInfractionAndSuspension({
          cardKind,
          minute: ev.minute,
          isPitchBrawl: brawlRedIds.has(ev.playerId),
          isDerbyOrRivalry: isRivalry,
          scoreDiffAbs: finalScoreDiffAbs,
        });
      ledger.push({
        minute: ev.minute,
        side: sideOf(ev.teamId),
        eventType: 'CARD',
        primaryPlayerId: ev.playerId,
        primaryPlayerName: ev.playerName,
        cardKind,
        cardIncident,
        suspendedNextWeek: ev.suspendedNextWeek,
      });
    } else if (ev.type === 'INJURY') {
      usedMinutes.add(ev.minute);
      injuredPlayerIds.add(ev.playerId);
      const slot = (ev.teamId === home.id ? homeParticipants : awayParticipants).find(
        (s) => s.player.id === ev.playerId
      );
      const injuryReport =
        ev.injuryReport ??
        rollCauseBasedInjury({
          path: ev.injurySource === 'OPPONENT_FOUL' ? 'CONTACT' : 'NON_CONTACT',
          playerName: ev.playerName,
          stamina: slot?.player.stamina,
          age: slot?.player.age,
          weather: pitchAndWeather?.weather,
        });
      ledger.push({
        minute: ev.minute,
        side: sideOf(ev.teamId),
        eventType: 'INJURY',
        primaryPlayerId: ev.playerId,
        primaryPlayerName: ev.playerName,
        injuryReport,
      });
    }
  }

  // 5. SUBSTITUTIONS
  for (const sub of substitutions) {
    usedMinutes.add(sub.minute);
    ledger.push({
      minute: sub.minute,
      side: sideOf(sub.teamId),
      eventType: 'SUBSTITUTION',
      primaryPlayerId: sub.playerInId,
      primaryPlayerName: sub.playerInName,
      subOutPlayerId: sub.playerOutId,
      subOutPlayerName: sub.playerOutName,
      subReason: sub.reason,
    });
  }

  // 6. GREAT_SAVE — LOCKED 1:1 with exact homeGkSaves / awayGkSaves
  const existingSavesHome = baseMatchEvents.filter(
    (e) => e.type === 'GREAT_SAVE' && e.teamId === home.id
  );
  const existingSavesAway = baseMatchEvents.filter(
    (e) => e.type === 'GREAT_SAVE' && e.teamId === away.id
  );

  const pickSaveMinute = (): number => {
    for (let i = 0; i < 20; i += 1) {
      const m = 11 + Math.floor(Math.random() * 78);
      if (!usedMinutes.has(m)) {
        usedMinutes.add(m);
        return m;
      }
    }
    return 15 + Math.floor(Math.random() * 70);
  };

  const emitExactSavesForSide = (
    side: 'HOME' | 'AWAY',
    targetCount: number,
    seeds: MatchEvent[]
  ) => {
    const defTeam = side === 'HOME' ? home : away;
    const attTeam = side === 'HOME' ? away : home;
    for (let i = 0; i < targetCount; i += 1) {
      const seed = seeds[i];
      const minute = seed ? seed.minute : pickSaveMinute();
      usedMinutes.add(minute);
      const activeDef = getActiveAt(defTeam.id, minute);
      const activeAtt = getActiveAt(attTeam.id, minute);
      const gk =
        activeDef.find((s) => s.assignedPos === 'GK') ??
        (side === 'HOME' ? homeEvaluatedXI : awayEvaluatedXI).find(
          (s) => s.assignedPos === 'GK'
        ) ??
        activeDef[0];
      const attPool = activeAtt.filter((s) =>
        ['ST', 'CF', 'LW', 'RW', 'CAM', 'CM'].includes(s.assignedPos)
      );
      const shooter =
        (seed?.opponentPlayerId
          ? activeAtt.find((s) => s.player.id === seed.opponentPlayerId)
          : undefined) ??
        (attPool.length > 0
          ? attPool[Math.floor(Math.random() * attPool.length)]
          : activeAtt.find((s) => s.assignedPos !== 'GK'));
      ledger.push({
        minute,
        side,
        eventType: 'GREAT_SAVE',
        primaryPlayerId: gk?.player.id ?? seed?.playerId,
        primaryPlayerName:
          gk?.player.name ?? seed?.playerName ?? `Kiper ${defTeam.name}`,
        secondaryPlayerId: shooter?.player.id ?? seed?.opponentPlayerId,
        secondaryPlayerName:
          shooter?.player.name ??
          seed?.opponentPlayerName ??
          `penyerang ${attTeam.name}`,
      });
    }
  };

  emitExactSavesForSide('HOME', homeGkSaves, existingSavesHome);
  emitExactSavesForSide('AWAY', awayGkSaves, existingSavesAway);

  // 7. Non-save baseMatchEvents (BIG_CHANCE_MISSED, WOODWORK, HARD_TACKLE) + follow-up contact injuries
  let tackleFollowUpInjuryCount = 0;
  const trySpawnContactInjuryFromTackle = (paramsTackle: {
    minute: number;
    tacklerSide: 'HOME' | 'AWAY';
    tacklerId?: string;
    tacklerName?: string;
    victimId?: string;
    victimName?: string;
  }) => {
    const { minute, tacklerSide, tacklerId, tacklerName, victimId, victimName } =
      paramsTackle;
    if (!victimId || injuredPlayerIds.has(victimId) || tackleFollowUpInjuryCount >= 1) {
      return;
    }
    const victimSide: 'HOME' | 'AWAY' = tacklerSide === 'HOME' ? 'AWAY' : 'HOME';
    const victimClub = victimSide === 'HOME' ? home : away;
    const tacklerClub = tacklerSide === 'HOME' ? home : away;
    const victimParticipants =
      victimSide === 'HOME' ? homeParticipants : awayParticipants;
    const activeVictim = getActiveAt(victimClub.id, minute).find(
      (s) => s.player.id === victimId
    );
    if (!activeVictim || activeVictim.player.originClubId === 'academy') return;

    const triggerChance = isWetPitch || isRivalry ? 0.14 : 0.1;
    if (Math.random() >= triggerChance) return;

    tackleFollowUpInjuryCount += 1;
    injuredPlayerIds.add(victimId);
    const injMinute = clamp(minute + 1, 1, 90);
    const injuryReport = rollCauseBasedInjury({
      path: 'CONTACT',
      playerName: victimName ?? activeVictim.player.name,
      stamina: activeVictim.player.stamina,
      age: activeVictim.player.age,
      weather: pitchAndWeather?.weather,
      contactSubCause: 'TACKLE_IMPACT',
    });

    usedMinutes.add(injMinute);
    ledger.push({
      minute: injMinute,
      side: victimSide,
      eventType: 'INJURY',
      primaryPlayerId: victimId,
      primaryPlayerName: victimName ?? activeVictim.player.name,
      secondaryPlayerId: tacklerId,
      secondaryPlayerName: tacklerName,
      injuryReport,
    });

    events.push({
      minute: injMinute,
      playerId: victimId,
      playerName: victimName ?? activeVictim.player.name,
      teamId: victimClub.id,
      type: 'INJURY',
      injurySource: 'OPPONENT_FOUL',
      causedByTeamId: tacklerClub.id,
      injuryWeeks: injuryReport.matchesOut,
      injuryReport,
      suspendedNextWeek: false,
    });

    // Automatic emergency substitution if quota (< 5) allows & no duplicate entry
    const teamSubsUsed = substitutions.filter((s) => s.teamId === victimClub.id);
    if (teamSubsUsed.length < 5) {
      const usedOrEnteredIds = new Set<string>([
        ...teamSubsUsed.map((s) => s.playerInId),
        ...teamSubsUsed.map((s) => s.playerOutId),
        ...victimParticipants.map((p) => p.player.id),
      ]);
      const replacement = findBestBenchReplacement(
        victimClub.bench ?? [],
        usedOrEnteredIds,
        activeVictim.assignedPos,
        48
      );
      activeVictim.exitedMinute = injMinute;
      if (replacement) {
        const subSlot = createSubEvaluatedSlot({
          club: victimClub,
          starterSlot: activeVictim,
          replacement,
          enteredMinute: injMinute,
          captainId: victimClub.captainId,
          viceCaptainId: victimClub.viceCaptainId,
        });
        victimParticipants.push(subSlot);
        substitutions.push({
          minute: injMinute,
          teamId: victimClub.id,
          playerOutId: activeVictim.player.id,
          playerOutName: activeVictim.player.name,
          playerOutPos: activeVictim.assignedPos,
          playerInId: replacement.id,
          playerInName: replacement.name,
          playerInPos: activeVictim.assignedPos,
          reason: 'INJURY',
        });
        ledger.push({
          minute: injMinute,
          side: victimSide,
          eventType: 'SUBSTITUTION',
          primaryPlayerId: replacement.id,
          primaryPlayerName: replacement.name,
          subOutPlayerId: activeVictim.player.id,
          subOutPlayerName: activeVictim.player.name,
          subReason: 'INJURY',
        });
      }
    } else {
      activeVictim.exitedMinute = injMinute;
    }
  };

  for (const me of baseMatchEvents) {
    if (
      me.type !== 'BIG_CHANCE_MISSED' &&
      me.type !== 'WOODWORK' &&
      me.type !== 'HARD_TACKLE'
    ) {
      continue;
    }
    usedMinutes.add(me.minute);
    const side = sideOf(me.teamId);
    const ownTeamId = side === 'HOME' ? home.id : away.id;
    const oppTeamId = side === 'HOME' ? away.id : home.id;
    const oppActive = getActiveAt(oppTeamId, me.minute);
    const oppGk = oppActive.find((s) => s.assignedPos === 'GK');

    // Efek Pengamat: di laga derbi atau menit >= 78 selisih tipis, pemain muda moral < 62 lebih rentan buang peluang emas
    let resolvedPlayerId = me.playerId;
    let resolvedPlayerName = me.playerName;
    let observerTagged: UnifiedMatchLedgerEntry['quantumPrincipleTag'];
    if (me.type === 'BIG_CHANCE_MISSED' && (isRivalry || me.minute >= 78)) {
      const ownActive = getActiveAt(ownTeamId, me.minute);
      const negYoungsters = ownActive.filter(
        (s) =>
          s.assignedPos !== 'GK' &&
          (s.observerEffectPole ??
            classifyObserverEffectPole(s.player, s.moraleScore)) === 'NEGATIVE' &&
          ['ST', 'CF', 'LW', 'RW', 'CAM', 'CM'].includes(s.assignedPos)
      );
      if (negYoungsters.length > 0 && Math.random() < 0.65) {
        const pickedNeg =
          negYoungsters[Math.floor(Math.random() * negYoungsters.length)];
        resolvedPlayerId = pickedNeg.player.id;
        resolvedPlayerName = pickedNeg.player.name;
        observerTagged = 'OBSERVER_EFFECT';
      } else if (me.playerId) {
        const curSlot = ownActive.find((s) => s.player.id === me.playerId);
        if (
          curSlot &&
          (curSlot.observerEffectPole ??
            classifyObserverEffectPole(curSlot.player, curSlot.moraleScore)) ===
            'NEGATIVE'
        ) {
          observerTagged = 'OBSERVER_EFFECT';
        }
      }
    }

    ledger.push({
      minute: me.minute,
      side,
      eventType: me.type,
      primaryPlayerId: resolvedPlayerId,
      primaryPlayerName: resolvedPlayerName,
      secondaryPlayerId: me.opponentPlayerId ?? oppGk?.player.id,
      secondaryPlayerName: me.opponentPlayerName ?? oppGk?.player.name,
      defenderPlayerId: me.opponentPlayerId,
      defenderPlayerName: me.opponentPlayerName,
      quantumPrincipleTag: observerTagged,
    });
    if (me.type === 'HARD_TACKLE') {
      trySpawnContactInjuryFromTackle({
        minute: me.minute,
        tacklerSide: side,
        tacklerId: me.playerId,
        tacklerName: me.playerName,
        victimId: me.opponentPlayerId,
        victimName: me.opponentPlayerName,
      });
    }
  }

  // Slick-surface extra HARD_TACKLE hazard (+20% on wet pitch)
  if (isWetPitch && Math.random() < 0.2) {
    const isHomeTackler = Math.random() < 0.5;
    const defClub = isHomeTackler ? home : away;
    const attClub = isHomeTackler ? away : home;
    const m = 14 + Math.floor(Math.random() * 70);
    const activeDef = getActiveAt(defClub.id, m).filter((s) =>
      ['CB', 'LB', 'RB', 'CDM', 'CM'].includes(s.assignedPos)
    );
    const activeAtt = getActiveAt(attClub.id, m).filter((s) =>
      ['ST', 'CF', 'LW', 'RW', 'CAM'].includes(s.assignedPos)
    );
    const tackler =
      activeDef.length > 0
        ? activeDef[Math.floor(Math.random() * activeDef.length)]
        : undefined;
    const victim =
      activeAtt.length > 0
        ? activeAtt[Math.floor(Math.random() * activeAtt.length)]
        : undefined;
    if (tackler) {
      usedMinutes.add(m);
      const tacklerSide = isHomeTackler ? 'HOME' : 'AWAY';
      ledger.push({
        minute: m,
        side: tacklerSide,
        eventType: 'HARD_TACKLE',
        primaryPlayerId: tackler.player.id,
        primaryPlayerName: tackler.player.name,
        secondaryPlayerId: victim?.player.id,
        secondaryPlayerName: victim?.player.name,
        defenderPlayerId: victim?.player.id,
        defenderPlayerName: victim?.player.name,
      });
      trySpawnContactInjuryFromTackle({
        minute: m,
        tacklerSide,
        tacklerId: tackler.player.id,
        tacklerName: tackler.player.name,
        victimId: victim?.player.id,
        victimName: victim?.player.name,
      });
    }
  }

  // 8. Outfield defensiveEvents (INTERCEPT, CLEARANCE, SHOT_BLOCKED, GK_SWEEPER_RUSH)
  for (const de of defensiveEvents) {
    if (
      de.type !== 'INTERCEPT' &&
      de.type !== 'CLEARANCE' &&
      de.type !== 'SHOT_BLOCKED' &&
      de.type !== 'GK_SWEEPER_RUSH'
    ) {
      continue;
    }
    const defSide = sideOf(de.teamId);
    const defClub = defSide === 'HOME' ? home : away;
    const attSlots = defSide === 'HOME' ? awayEvaluatedXI : homeEvaluatedXI;
    const isLowBlockDefense =
      defClub.strategy.id === 'park_the_bus' ||
      defClub.strategy.id === 'catenaccio';
    const tunnelProb =
      de.type === 'SHOT_BLOCKED' && isLowBlockDefense
        ? computeTeamCreativityTunnelProbability(attSlots)
        : 0;
    const tunnelBreakthrough =
      de.type === 'SHOT_BLOCKED' &&
      isLowBlockDefense &&
      Math.random() < tunnelProb;

    usedMinutes.add(de.minute);
    ledger.push({
      minute: de.minute,
      side: defSide,
      eventType: de.type,
      primaryPlayerId: de.playerId,
      primaryPlayerName: de.playerName,
      secondaryPlayerId: de.opponentPlayerId,
      secondaryPlayerName: de.opponentPlayerName,
      defenderPlayerId: de.playerId,
      defenderPlayerName: de.playerName,
      isQuantumTunneling: tunnelBreakthrough || undefined,
      quantumPrincipleTag: tunnelBreakthrough ? 'QUANTUM_TUNNELING' : undefined,
      quantumDetailNote: tunnelBreakthrough
        ? `Bola pantul tembakan ${de.opponentPlayerName ?? 'penyerang'} menembus barikade ${defClub.name} lewat sudut sempit!`
        : undefined,
    });
  }

  // 9. 6-10 positional tactical highlights using players actively on pitch at minute m
  type PositionalLedgerType =
    | 'FULLBACK_WINGBACK'
    | 'ANCHOR_REGISTA'
    | 'PLAYMAKER_MIDFIELDER'
    | 'WINGER_FLANK'
    | 'FORWARD_HOLDUP';

  const posCategories: PositionalLedgerType[] = [
    'FULLBACK_WINGBACK',
    'ANCHOR_REGISTA',
    'PLAYMAKER_MIDFIELDER',
    'WINGER_FLANK',
    'FORWARD_HOLDUP',
  ];

  const desiredPosCount = isRivalry ? 9 : 7;
  const posCandidates: number[] = [];
  for (let m = 6; m <= 42; m += 1) {
    if (!usedMinutes.has(m)) posCandidates.push(m);
  }
  for (let m = 49; m <= 87; m += 1) {
    if (!usedMinutes.has(m)) posCandidates.push(m);
  }

  const chosenPosMinutes: number[] = [];
  if (posCandidates.length > 0) {
    const step = posCandidates.length / desiredPosCount;
    for (let i = 0; i < desiredPosCount; i += 1) {
      const idx = Math.min(
        posCandidates.length - 1,
        Math.floor(i * step + step * 0.4)
      );
      const min = posCandidates[idx];
      if (!chosenPosMinutes.includes(min)) chosenPosMinutes.push(min);
    }
    for (const m of posCandidates) {
      if (chosenPosMinutes.length >= desiredPosCount) break;
      if (!chosenPosMinutes.includes(m)) chosenPosMinutes.push(m);
    }
  }
  chosenPosMinutes.sort((a, b) => a - b);

  const catOffset = Math.floor(Math.random() * posCategories.length);
  const homeDom = homePossession >= awayPossession;
  for (let i = 0; i < chosenPosMinutes.length; i += 1) {
    const m = chosenPosMinutes[i];
    const cat = posCategories[(i + catOffset) % posCategories.length];
    const useHome =
      i % 3 === 0 ? homeDom : i % 3 === 1 ? !homeDom : i % 2 === 0;
    const side: 'HOME' | 'AWAY' = useHome ? 'HOME' : 'AWAY';
    const team = useHome ? home : away;
    const activeSlots = getActiveAt(team.id, m);
    const chosenSlot = resolveActivePlayerForCommentaryCategory(cat, activeSlots);
    usedMinutes.add(m);
    ledger.push({
      minute: m,
      side,
      eventType: cat,
      primaryPlayerId: chosenSlot?.player.id,
      primaryPlayerName:
        chosenSlot?.player.name ?? `Pemain ${team.name}`,
    });
  }

  const priorityOf = (t: UnifiedMatchLedgerEntry['eventType']): number => {
    switch (t) {
      case 'PITCH_BRAWL':
        return 0;
      case 'GOAL':
        return 1;
      case 'BLUNDER':
        return 2;
      case 'WOODWORK':
        return 3;
      case 'GREAT_SAVE':
        return 4;
      case 'BIG_CHANCE_MISSED':
      case 'SHOT_BLOCKED':
      case 'GK_SWEEPER_RUSH':
        return 5;
      case 'INTERCEPT':
      case 'CLEARANCE':
      case 'HARD_TACKLE':
      case 'INJURY':
        return 6;
      case 'CARD':
        return 7;
      case 'SUBSTITUTION':
      case 'FULLBACK_WINGBACK':
      case 'ANCHOR_REGISTA':
      case 'PLAYMAKER_MIDFIELDER':
      case 'WINGER_FLANK':
      case 'FORWARD_HOLDUP':
        return 8;
      default:
        return 9;
    }
  };

  return ledger.sort((a, b) => {
    if (a.minute !== b.minute) return a.minute - b.minute;
    return priorityOf(a.eventType) - priorityOf(b.eventType);
  });
}

export function accumulatePlayerPerformanceFromLedger(params: {
  ledger: UnifiedMatchLedgerEntry[];
  homeParticipants: EvaluatedPlayerSlot[];
  awayParticipants: EvaluatedPlayerSlot[];
  outcome: 'HOME_WIN' | 'DRAW' | 'AWAY_WIN';
  pitchBrawl?: PitchBrawlEvent | null;
}): Record<string, PlayerMatchPerformanceStats> {
  const { ledger, homeParticipants, awayParticipants, outcome, pitchBrawl } =
    params;

  const statsMap: Record<string, PlayerMatchPerformanceStats> = {};
  const metaMap = new Map<
    string,
    {
      side: 'HOME' | 'AWAY';
      enteredMinute: number;
      exitedMinute: number;
      lateDecisiveGoals: number;
      brawlRedCard: boolean;
      blunderLedToGoal: boolean;
      hardFouls: number;
    }
  >();

  const registerSide = (
    participants: EvaluatedPlayerSlot[],
    side: 'HOME' | 'AWAY'
  ) => {
    for (const slot of participants) {
      const pid = slot.player.id;
      const mins = Math.max(1, slot.exitedMinute - slot.enteredMinute);
      statsMap[pid] = {
        playerId: pid,
        playerName: slot.player.name,
        position: slot.assignedPos,
        minutesPlayed: mins,
        goals: 0,
        assists: 0,
        shots: 0,
        shotsOnTarget: 0,
        bigChancesMissed: 0,
        woodworkHits: 0,
        keyPasses: 0,
        tacticalHighlights: 0,
        interceptions: 0,
        clearances: 0,
        shotsBlocked: 0,
        saves: 0,
        sweeperActions: 0,
        foulsCommitted: 0,
        yellowCards: 0,
        redCards: 0,
        blunders: 0,
        goalsConcededWhileOnPitch: 0,
        ratingDeltaSummary: [],
        finalRating: 6.5,
      };
      metaMap.set(pid, {
        side,
        enteredMinute: slot.enteredMinute,
        exitedMinute: slot.exitedMinute,
        lateDecisiveGoals: 0,
        brawlRedCard: Boolean(pitchBrawl?.redCardPlayerIds.includes(pid)),
        blunderLedToGoal: false,
        hardFouls: 0,
      });
    }
  };

  registerSide(homeParticipants, 'HOME');
  registerSide(awayParticipants, 'AWAY');

  for (const entry of ledger) {
    const pStats = entry.primaryPlayerId
      ? statsMap[entry.primaryPlayerId]
      : undefined;
    const pMeta = entry.primaryPlayerId
      ? metaMap.get(entry.primaryPlayerId)
      : undefined;
    const sStats = entry.secondaryPlayerId
      ? statsMap[entry.secondaryPlayerId]
      : undefined;

    switch (entry.eventType) {
      case 'GOAL': {
        // Count goals conceded while on pitch for every opposing player active at entry.minute
        const concedingSide: 'HOME' | 'AWAY' =
          entry.side === 'HOME' ? 'AWAY' : 'HOME';
        for (const [pid, meta] of metaMap.entries()) {
          if (
            meta.side === concedingSide &&
            entry.minute >= meta.enteredMinute &&
            entry.minute <= meta.exitedMinute
          ) {
            statsMap[pid].goalsConcededWhileOnPitch += 1;
          }
        }
        if (!entry.isOwnGoal) {
          if (pStats) {
            pStats.goals += 1;
            pStats.shots += 1;
            pStats.shotsOnTarget += 1;
            if (entry.isLateDecisive && pMeta) {
              pMeta.lateDecisiveGoals += 1;
            }
          }
          if (sStats) {
            sStats.assists += 1;
            sStats.keyPasses += 1;
          }
        }
        break;
      }
      case 'BIG_CHANCE_MISSED':
        if (pStats) {
          pStats.bigChancesMissed += 1;
          pStats.shots += 1;
        }
        break;
      case 'WOODWORK':
        if (pStats) {
          pStats.woodworkHits += 1;
          pStats.shots += 1;
        }
        break;
      case 'GREAT_SAVE':
        if (pStats) {
          pStats.saves += 1;
        }
        if (sStats) {
          sStats.shots += 1;
          sStats.shotsOnTarget += 1;
        }
        break;
      case 'GK_SWEEPER_RUSH':
        if (pStats) {
          pStats.sweeperActions += 1;
        }
        break;
      case 'INTERCEPT':
        if (pStats) {
          pStats.interceptions += 1;
        }
        break;
      case 'CLEARANCE':
        if (pStats) {
          pStats.clearances += 1;
        }
        break;
      case 'SHOT_BLOCKED':
        if (pStats) {
          pStats.shotsBlocked += 1;
        }
        if (sStats) {
          sStats.shots += 1;
        }
        break;
      case 'FULLBACK_WINGBACK':
      case 'ANCHOR_REGISTA':
      case 'PLAYMAKER_MIDFIELDER':
      case 'WINGER_FLANK':
        if (pStats) {
          pStats.tacticalHighlights += 1;
          pStats.keyPasses += 1;
        }
        break;
      case 'FORWARD_HOLDUP':
        if (pStats) {
          pStats.tacticalHighlights += 1;
        }
        break;
      case 'HARD_TACKLE':
        if (pStats) {
          pStats.foulsCommitted += 1;
          if (pMeta) pMeta.hardFouls += 1;
        }
        break;
      case 'CARD':
        if (pStats) {
          if (entry.cardKind === 'YELLOW') {
            pStats.yellowCards += 1;
            pStats.foulsCommitted += 1;
          } else {
            pStats.redCards += 1;
            if (!pMeta?.brawlRedCard) {
              pStats.foulsCommitted += 1;
            }
          }
        }
        break;
      case 'BLUNDER':
        if (pStats) {
          pStats.blunders += 1;
          if (entry.ledToGoal && pMeta) {
            pMeta.blunderLedToGoal = true;
          }
        }
        break;
      default:
        break;
    }
  }

  for (const [pid, stats] of Object.entries(statsMap)) {
    const meta = metaMap.get(pid);
    const side = meta?.side ?? 'HOME';
    const teamWon =
      (side === 'HOME' && outcome === 'HOME_WIN') ||
      (side === 'AWAY' && outcome === 'AWAY_WIN');
    const teamDrew = outcome === 'DRAW';
    computeBalancedPlayerMatchRating(stats, teamWon, teamDrew, {
      lateDecisiveGoals: meta?.lateDecisiveGoals ?? 0,
      brawlRedCard: meta?.brawlRedCard ?? false,
      blunderLedToGoal: meta?.blunderLedToGoal ?? false,
      hardFouls: meta?.hardFouls ?? 0,
    });
  }

  // 1. Keterikatan Duet (Quantum Entanglement): dorongan/tekanan rating pasca-perhitungan dasar
  const preEntanglementRatings: Record<string, number> = {};
  for (const [pid, st] of Object.entries(statsMap)) {
    preEntanglementRatings[pid] = st.finalRating;
  }

  const applySideEntanglementLinks = (participants: EvaluatedPlayerSlot[]) => {
    for (const slot of participants) {
      if (!slot.entangledPartnerIds || slot.entangledPartnerIds.length === 0) {
        continue;
      }
      const ownStats = statsMap[slot.player.id];
      if (!ownStats) continue;

      let gotPositive = false;
      let gotNegative = false;
      for (const partnerId of slot.entangledPartnerIds) {
        const partnerStats = statsMap[partnerId];
        if (!partnerStats) continue;
        if (
          partnerStats.goals > 0 ||
          (preEntanglementRatings[partnerId] ?? 0) >= 8.0
        ) {
          gotPositive = true;
        }
        if (partnerStats.redCards > 0 || partnerStats.blunders > 0) {
          gotNegative = true;
        }
      }

      let linkDelta = 0;
      if (gotPositive) {
        linkDelta += 0.2;
        ownStats.ratingDeltaSummary.push('+0.20 Keterikatan Duet');
      }
      if (gotNegative) {
        linkDelta -= 0.25;
        ownStats.ratingDeltaSummary.push('-0.25 Tekanan Duet');
      }
      if (linkDelta !== 0) {
        ownStats.finalRating = Number(
          clamp(ownStats.finalRating + linkDelta, 4.0, 10.0).toFixed(1)
        );
      }
    }
  };

  applySideEntanglementLinks(homeParticipants);
  applySideEntanglementLinks(awayParticipants);

  return statsMap;
}

export function buildThreePhaseMatchBroadcast(params: {
  home: ClubSetup;
  away: ClubSetup;
  homeGoals: number;
  awayGoals: number;
  outcome: 'HOME_WIN' | 'DRAW' | 'AWAY_WIN';
  goals: GoalEvent[];
  events: DisciplineInjuryEvent[];
  matchEvents: MatchEvent[];
  substitutions: MatchSubstitutionEvent[];
  homeEvaluatedXI: EvaluatedPlayerSlot[];
  awayEvaluatedXI: EvaluatedPlayerSlot[];
  homeParticipants?: EvaluatedPlayerSlot[];
  awayParticipants?: EvaluatedPlayerSlot[];
  matchStats: { home: TeamMatchStatistics; away: TeamMatchStatistics };
  supporterImpact: MatchSupporterImpact;
  supporterAtmosphere: SupporterAtmosphereNarrative;
  rivalry: ClubRivalryInfo;
  headToHead?: SeasonHeadToHeadEvaluation;
  rivalryImpact?: RivalryMatchImpact;
  spotlightHooks?: MatchSpotlightHook[];
  homePhilosophy: ClubPhilosophyEvaluation;
  awayPhilosophy: ClubPhilosophyEvaluation;
  editorial: DynamicPostMatchEditorial;
  motmName: string;
  motmRating: number;
  motmPlayerId?: string;
  blunder?: BlunderEvent | null;
  pitchBrawl?: PitchBrawlEvent | null;
  matchLedger?: UnifiedMatchLedgerEntry[];
  pitchAndWeather?: MatchPitchAndWeather;
  playerSeasonContexts?: Record<string, PlayerSeasonContext>;
  tacticalShifts?: MatchTimelineEvent[];
  walkoverResult?: WalkoverForfeitResult | null;
}): ThreePhaseMatchBroadcast {
  const {
    home,
    away,
    homeGoals,
    awayGoals,
    outcome,
    goals,
    events,
    matchEvents,
    substitutions,
    homeEvaluatedXI,
    awayEvaluatedXI,
    homeParticipants,
    awayParticipants,
    matchStats,
    supporterImpact,
    supporterAtmosphere,
    rivalry,
    homePhilosophy,
    awayPhilosophy,
    editorial,
    motmName,
    motmRating,
    motmPlayerId,
  } = params;

  const headToHead =
    params.headToHead ??
    evaluateSeasonHeadToHead(home.id, home.name, away.id, away.name, []);

  const homeAvgOvr = average(homeEvaluatedXI.map((s) => s.player.baseOvr));
  const awayAvgOvr = average(awayEvaluatedXI.map((s) => s.player.baseOvr));
  const rivalryImpact =
    params.rivalryImpact ??
    evaluateRivalryMatchImpact({
      rivalry,
      homeAvgOvr,
      awayAvgOvr,
      homeAvgAggression: matchStats.home.teamAggression,
      awayAvgAggression: matchStats.away.teamAggression,
      homeStrategyId: home.strategy.id,
      awayStrategyId: away.strategy.id,
      tightScoreAt60: false,
      revengeSeekerSide: headToHead.revengeSeekerSide,
    });

  const spotlightHooks =
    params.spotlightHooks ??
    detectMatchSpotlightHooks({
      home,
      away,
      homeGoals,
      awayGoals,
      outcome,
      goals,
      events,
      matchEvents,
      substitutions,
      homeEvaluatedXI,
      awayEvaluatedXI,
      homeParticipants,
      awayParticipants,
      matchStats,
      rivalry,
      rivalryDynamicTag: rivalryImpact.rivalryDynamicTag,
      homePhilosophy,
      awayPhilosophy,
    });

  const topHook = spotlightHooks[0];
  const secondHook = spotlightHooks[1];

  const stadium = supporterImpact.homeProfile.stadiumName;
  const ultras = supporterImpact.homeProfile.ultrasGroup;
  const atm = supporterImpact.effectiveMatchdayAtmosphere;
  const totalGoals = homeGoals + awayGoals;
  const winner =
    outcome === 'HOME_WIN' ? home : outcome === 'AWAY_WIN' ? away : null;
  const loser =
    outcome === 'HOME_WIN' ? away : outcome === 'AWAY_WIN' ? home : null;

  // Non-repeating template selector so consecutive events never feel copy-pasted
  const lastPickedIdx = new Map<string, number>();
  const pickFresh = (bucket: string, options: string[]): string => {
    if (options.length <= 1) return options[0] ?? '';
    const prev = lastPickedIdx.get(bucket);
    let idx = Math.floor(Math.random() * options.length);
    if (prev !== undefined && idx === prev) {
      idx = (idx + 1 + Math.floor(Math.random() * (options.length - 1))) % options.length;
    }
    lastPickedIdx.set(bucket, idx);
    return options[idx];
  };

  // =========================================================================
  // FASE 1: PRA-PERTANDINGAN (PREVIEW MEDIA OLAHRAGA — KONTEKSTUAL & TAJAM)
  // =========================================================================
  const phase1Kicker =
    rivalryImpact.isHighCardWarzone
      ? `PERINGATAN TENSI TINGGI · ${rivalry.rivalryName.toUpperCase()}`
      : rivalryImpact.isGrittyDeadlock
        ? `DUEL ALOT & SEIMBANG · ${rivalry.rivalryName.toUpperCase()}`
        : rivalry.intensity === 'HISTORIC_DERBY'
          ? `PRATINJAU DERBI BERSEJARAH · ${rivalry.rivalryName.toUpperCase()}`
          : rivalry.intensity === 'FIERCE_RIVALRY'
            ? `SOROTAN RIVALITAS PANAS · ${rivalry.rivalryName.toUpperCase()}`
            : rivalry.intensity === 'EUROPEAN_GRUDGE'
              ? `MALAM BESAR EROPA · ${rivalry.rivalryName.toUpperCase()}`
              : `PRATINJAU PERTANDINGAN · ${stadium.toUpperCase()}`;

  const phase1Headline = rivalryImpact.isHighCardWarzone
    ? pickFresh('p1h', [
        `Aroma Kartu di ${rivalry.rivalryName}! ${home.name} vs ${away.name} Diprediksi Berlangsung Keras`,
        `Siap Beradu Fisik! Tensi ${rivalry.rivalryName} Memuncak Sebelum Kickoff di ${stadium}`,
        `${home.name} vs ${away.name}: Benturan Keras Menanti dalam Edisi Panas ${rivalry.rivalryName}`,
      ])
    : rivalryImpact.isGrittyDeadlock
      ? pickFresh('p1h', [
          `Catur Taktik Ketat di ${rivalry.rivalryName}: ${home.name} dan ${away.name} Berjarak Tipis`,
          `Minim Ruang di ${stadium}! ${home.name} Kontra ${away.name} Berpotensi Ditentukan Satu Momen`,
        ])
      : rivalry.intensity === 'HISTORIC_DERBY'
        ? pickFresh('p1h', [
            `${rivalry.rivalryName} Membara: ${home.name} Siap Meladeni ${away.name} di ${stadium}`,
            `Harga Diri Dipertaruhkan! ${home.name} dan ${away.name} Bentrok dalam ${rivalry.rivalryName}`,
          ])
        : homePhilosophy.tier === 'BENTURAN_FILOSOFI'
          ? `Tekanan Besar di ${stadium}: ${home.name} Pertaruhkan Eksperimen Baru Melawan ${away.name}`
          : awayPhilosophy.tier === 'BENTURAN_FILOSOFI'
            ? `Misi Berisiko ${away.name}: Datang ke ${stadium} dengan Gaya yang Mengusik Tradisi Klub`
            : atm >= 92
              ? `Teror Atmosfer ${stadium} Menanti Kedatangan ${away.name}`
              : pickFresh('p1h', [
                  `Duel Strategi di ${stadium}: ${home.name} Bertekad Redam ${away.name}`,
                  `${home.name} vs ${away.name}: Siapa Penguasa Papan Skor Pekan Ini?`,
                  `Ujian Konsistensi Pekan Ini: ${home.name} Tantang ${away.name} di ${stadium}`,
                ]);

  const pressureReasons: string[] = [];
  if (rivalryImpact.ovrDiff < 3.5 && rivalry.isRivalry) {
    pressureReasons.push(
      `selisih kekuatan kedua skuad sangat tipis (${rivalryImpact.ovrDiff.toFixed(1)} poin), membuat duel lini tengah bakal berlangsung rapat dan hati-hati`
    );
  }
  if (rivalryImpact.extremeStyleClash) {
    pressureReasons.push(
      `terjadi tabrakan gaya ekstrem antara pendekatan menekan agresif dan blok pertahanan rendah yang kerap memancing pelanggaran taktis`
    );
  }
  if (rivalryImpact.combinedAvgAggression >= 68 && rivalry.isRivalry) {
    pressureReasons.push(
      `tingginya karakter agresif kedua tim membuat wasit diperkirakan harus bekerja ekstra keras sejak menit awal`
    );
  }
  if (
    homePhilosophy.tier === 'BENTURAN_FILOSOFI' ||
    awayPhilosophy.tier === 'BENTURAN_FILOSOFI'
  ) {
    const tenseClub =
      homePhilosophy.tier === 'BENTURAN_FILOSOFI' ? home : away;
    pressureReasons.push(
      `sorotan tribun terhadap ${tenseClub.name} yang berani keluar dari jati diri klasik klub menambah beban psikologis bagi para pemainnya`
    );
  }

  const tensionClause =
    pressureReasons.length > 0
      ? ` Laga ini diprediksi sarat ketegangan karena ${pressureReasons.join('; serta ')}.`
      : '';

  const stadiumAtmosphere = `${supporterAtmosphere.preMatch} Dukungan dari ${ultras} diprediksi menjaga tensi tribun ${stadium} tetap tinggi di bawah kategori atmosfer ${supporterImpact.homeProfile.tierLabel}.${homePhilosophy.tier === 'BENTURAN_FILOSOFI' ? ` Meski demikian, sebagian pendukung tuan rumah tampak mulai gelisah menanti bukti dari racikan baru ${home.coach.name}.` : ''}`;

  const rivalryStory = `${rivalry.isRivalry ? `${rivalry.rivalryName} — ` : ''}${rivalry.preMatchStory}${tensionClause}${headToHead.meetings.length > 0 ? ` ${headToHead.preMatchNarrative}` : ''}`;

  const describePhilosophyLine = (
    club: ClubSetup,
    evalData: ClubPhilosophyEvaluation
  ): string => {
    if (evalData.tier === 'BENTURAN_FILOSOFI') {
      return `${club.name} (${club.formation.name}, ${club.strategy.name}) sedang berada di bawah tekanan media karena pendekatan tersebut berbenturan tajam dengan identitas ${evalData.profile.philosophyName}.`;
    }
    if (evalData.tier === 'DNA_SEMPURNA') {
      return `${club.name} tampil penuh keyakinan lewat DNA murni ${evalData.profile.philosophyName} dalam skema ${club.formation.name} dan gaya ${club.strategy.name}.`;
    }
    if (evalData.tier === 'SELARAS') {
      return `${club.name} mengusung ${club.formation.name} (${club.strategy.name}) yang menyatu baik dengan tradisi ${evalData.profile.philosophyName}.`;
    }
    return `${club.name} memilih kompromi taktis ${club.formation.name} (${club.strategy.name}) alih-alih pakem klasik ${evalData.profile.philosophyName}.`;
  };

  const tacticalAndPhilosophyPreview = `${describePhilosophyLine(home, homePhilosophy)} Di sisi lain, ${describePhilosophyLine(away, awayPhilosophy)} ${rivalryImpact.isGrittyDeadlock ? 'Keseimbangan kualitas ini membuat gol pertama atau bola mati berpotensi menjadi pembeda tunggal.' : rivalryImpact.extremeStyleClash ? 'Pertanyaan besarnya adalah apakah gelombang pressing tinggi mampu merobohkan benteng rendah, atau justru dihukum serangan balik cepat.' : `Duel adu cerdas antara ${home.coach.name} dan ${away.coach.name} akan ditentukan oleh konsistensi transisi sepanjang sembilan puluh menit.`}`;

  const pickKeySpotlightPlayers = (slots: EvaluatedPlayerSlot[]): string => {
    const outfield = [...slots]
      .filter((s) => s.assignedPos !== 'GK')
      .sort(
        (a, b) =>
          b.player.baseOvr +
          b.formBonus * 0.45 -
          (a.player.baseOvr + a.formBonus * 0.45)
      );
    const ordered =
      outfield.length >= 2
        ? outfield
        : [...slots].sort((a, b) => b.player.baseOvr - a.player.baseOvr);
    const top = ordered.slice(0, 2);
    if (top.length === 0) return 'para pilar utama';
    return top
      .map((s) => {
        const capTag = s.isCaptain ? ' (Kapten)' : '';
        const roleLabel = getIndonesianPositionLabel(s.assignedPos);
        return `${s.player.name}${capTag} (${roleLabel})`;
      })
      .join(' dan ');
  };

  const keyPlayersSpotlight = `Sorotan kamera tertuju pada ${pickKeySpotlightPlayers(homeEvaluatedXI)} sebagai motor utama ${home.name}, beradu tajam dengan ${pickKeySpotlightPlayers(awayEvaluatedXI)} yang menjadi tumpuan ${away.name} dalam memecah kebuntuan.`;

  // =========================================================================
  // FASE 2: JALANNYA PERTANDINGAN (MULTI-VARIASI & SADAR KONTEKS LIVE)
  // =========================================================================
  const broadcastTitle = rivalry.isRivalry
    ? `SIARAN LANGSUNG ${rivalry.rivalryName.toUpperCase()}: ${home.name} vs ${away.name}`
    : `SIARAN LANGSUNG: ${home.name} vs ${away.name} — ${stadium}`;

  const getPeriodLabel = (
    minute: number
  ): LiveCommentaryEntry['periodLabel'] => {
    if (minute <= 45) return 'BABAK PERTAMA';
    if (minute >= 90) return 'MASA INJURY TIME';
    return 'BABAK KEDUA';
  };

  interface RawBroadcastItem {
    minute: number;
    priority: number;
    eventType: LiveCommentaryEntry['eventType'];
    teamId?: string;
    playerId?: string;
    playerName?: string;
    secondaryPlayerId?: string;
    secondaryPlayerName?: string;
    subOutPlayerId?: string;
    subOutPlayerName?: string;
    subReason?: string;
    scoringTeamId?: string;
    isOwnGoal?: boolean;
    isPenalty?: boolean;
    goalType?: GoalEvent['goalType'];
    isCardType?: 'YELLOW' | 'RED' | 'SECOND_YELLOW';
    badge: string;
    headline: string;
    baseCommentary: string;
    isHighlight: boolean;
    newFormation?: FormationId;
    newPhilosophy?: PlayingPhilosophyId;
    animationCue?: MatchAnimationCue;
  }

  const pitchAndWeather = params.pitchAndWeather ?? rollRealisticMatchWeather();
  const seasonContexts = params.playerSeasonContexts ?? {};

  const getPlayerCtx = (playerId?: string): PlayerSeasonContext | undefined =>
    playerId ? seasonContexts[playerId] : undefined;

  const getActiveRosterAtMinute = (
    side: 'HOME' | 'AWAY',
    minute: number
  ): EvaluatedPlayerSlot[] => {
    const isHome = side === 'HOME';
    const starters = isHome ? homeEvaluatedXI : awayEvaluatedXI;
    const allP = (isHome ? homeParticipants : awayParticipants) ?? starters;
    const teamId = isHome ? home.id : away.id;
    const activeMap = new Map<string, EvaluatedPlayerSlot>();
    for (const s of starters) activeMap.set(s.player.id, s);
    const teamSubs = substitutions
      .filter((sub) => sub.teamId === teamId && sub.minute <= minute)
      .sort((a, b) => a.minute - b.minute);
    for (const sub of teamSubs) {
      activeMap.delete(sub.playerOutId);
      const subSlot = allP.find((p) => p.player.id === sub.playerInId);
      if (subSlot) {
        activeMap.set(subSlot.player.id, subSlot);
      } else {
        const ref = starters.find((s) => s.player.id === sub.playerOutId);
        if (ref) {
          activeMap.set(sub.playerInId, {
            ...ref,
            assignedPos: sub.playerInPos,
            player: { ...ref.player, id: sub.playerInId, name: sub.playerInName },
          });
        }
      }
    }
    for (const ev of events) {
      if (ev.type === 'RED_CARD' && ev.teamId === teamId && ev.minute <= minute) {
        activeMap.delete(ev.playerId);
      }
    }
    return Array.from(activeMap.values());
  };

  const rawItems: RawBroadcastItem[] = [];
  const usedCommentaryKeys = new Set<string>();

  const homeKeeperSlot = homeEvaluatedXI.find((s) => s.assignedPos === 'GK');
  const awayKeeperSlot = awayEvaluatedXI.find((s) => s.assignedPos === 'GK');
  const homeKeeperName =
    homeKeeperSlot?.player.name ?? `Kiper ${home.name}`;
  const awayKeeperName =
    awayKeeperSlot?.player.name ?? `Kiper ${away.name}`;
  const richActorById = new Map<string, RichActorRef>();
  for (const s of [
    ...homeEvaluatedXI,
    ...awayEvaluatedXI,
    ...(homeParticipants ?? []),
    ...(awayParticipants ?? []),
  ]) {
    if (!richActorById.has(s.player.id)) {
      richActorById.set(s.player.id, {
        id: s.player.id,
        name: s.player.name,
        primaryPos: s.player.primaryPos,
        secondaryPos: s.player.secondaryPos,
        baseOvr: s.player.baseOvr,
        age: s.player.age,
      });
    }
  }
  const homeActiveActors: RichActorRef[] = homeEvaluatedXI.map((s) => ({
    id: s.player.id,
    name: s.player.name,
    primaryPos: s.player.primaryPos,
    secondaryPos: s.player.secondaryPos,
    baseOvr: s.player.baseOvr,
    age: s.player.age,
  }));
  const awayActiveActors: RichActorRef[] = awayEvaluatedXI.map((s) => ({
    id: s.player.id,
    name: s.player.name,
    primaryPos: s.player.primaryPos,
    secondaryPos: s.player.secondaryPos,
    baseOvr: s.player.baseOvr,
    age: s.player.age,
  }));
  const homeDefenderName =
    homeEvaluatedXI.find((s) =>
      ['CB', 'LB', 'RB', 'CDM'].includes(s.assignedPos)
    )?.player.name ?? `Bek ${home.name}`;
  const awayDefenderName =
    awayEvaluatedXI.find((s) =>
      ['CB', 'LB', 'RB', 'CDM'].includes(s.assignedPos)
    )?.player.name ?? `Bek ${away.name}`;
  const getActiveKeeperNameAtMinute = (
    side: 'HOME' | 'AWAY',
    minute: number
  ): string => {
    const active = getActiveRosterAtMinute(side, minute);
    const gk = active.find((s) => s.assignedPos === 'GK') ?? active[0];
    if (gk) return gk.player.name;
    return side === 'HOME' ? homeKeeperName : awayKeeperName;
  };
  const getActiveDefenderNameAtMinute = (
    side: 'HOME' | 'AWAY',
    minute: number
  ): string => {
    const active = getActiveRosterAtMinute(side, minute);
    const def =
      active.find((s) => ['CB', 'LB', 'RB', 'CDM'].includes(s.assignedPos)) ??
      active.find((s) => s.assignedPos !== 'GK');
    if (def) return def.player.name;
    return side === 'HOME' ? homeDefenderName : awayDefenderName;
  };

  const pickPreferredCardCommentary = (
    preferredIndices: number[],
    vars: IconicCommentaryVars
  ): string => {
    const available = preferredIndices.filter(
      (idx) => !usedCommentaryKeys.has(`CARD:${idx}`)
    );
    if (available.length > 0) {
      const chosenIdx =
        available[Math.floor(Math.random() * available.length)];
      usedCommentaryKeys.add(`CARD:${chosenIdx}`);
      return renderIconicCommentaryTemplate(
        ICONIC_COMMENTARY_BANK.CARD[chosenIdx],
        vars,
        true
      );
    }
    return pickUniqueIconicCommentary({
      category: 'CARD',
      vars,
      usedKeys: usedCommentaryKeys,
    });
  };

  const sortedGoalsForCommentary = [...goals].sort(
    (a, b) => a.minute - b.minute
  );
  const hasUnifiedLedger = Boolean(
    params.matchLedger && params.matchLedger.length > 0
  );

  if (hasUnifiedLedger && params.matchLedger) {
    const ledgerPosMeta: Record<
      | 'FULLBACK_WINGBACK'
      | 'ANCHOR_REGISTA'
      | 'PLAYMAKER_MIDFIELDER'
      | 'WINGER_FLANK'
      | 'FORWARD_HOLDUP',
      { badge: string; headlinePrefix: string }
    > = {
      FULLBACK_WINGBACK: {
        badge: 'AKSI BEK SAYAP',
        headlinePrefix: 'Koridor Sayap',
      },
      ANCHOR_REGISTA: {
        badge: 'KONTROL JANGKAR',
        headlinePrefix: 'Pengatur Ritme',
      },
      PLAYMAKER_MIDFIELDER: {
        badge: 'VISI PLAYMAKER',
        headlinePrefix: 'Kreativitas',
      },
      WINGER_FLANK: {
        badge: 'DRIBEL SAYAP',
        headlinePrefix: 'Ancaman Sayap',
      },
      FORWARD_HOLDUP: {
        badge: 'HOLD-UP STRIKER',
        headlinePrefix: 'Poros Depan',
      },
    };

    let ledgerGoalHome = 0;
    let ledgerGoalAway = 0;
    const sortedLedger = [...params.matchLedger].sort((a, b) => a.minute - b.minute);

    for (const entry of sortedLedger) {
      const isHomeSide = entry.side === 'HOME';
      const team = isHomeSide ? home : away;
      const opp = isHomeSide ? away : home;
      const teamId = team.id;
      const teamSide: 'HOME' | 'AWAY' = isHomeSide ? 'HOME' : 'AWAY';
      const oppSide: 'HOME' | 'AWAY' = isHomeSide ? 'AWAY' : 'HOME';
      const teamKeeper = getActiveKeeperNameAtMinute(teamSide, entry.minute);
      const oppKeeper = getActiveKeeperNameAtMinute(oppSide, entry.minute);
      const teamDefender = getActiveDefenderNameAtMinute(teamSide, entry.minute);
      const oppDefender = getActiveDefenderNameAtMinute(oppSide, entry.minute);
      const actor = entry.primaryPlayerName ?? `Pemain ${team.name}`;
      const secondary = entry.secondaryPlayerName ?? oppKeeper;

      switch (entry.eventType) {
        case 'GOAL': {
          const prevH = ledgerGoalHome;
          const prevA = ledgerGoalAway;
          if (isHomeSide) ledgerGoalHome += 1;
          else ledgerGoalAway += 1;
          const scoreStr = `${ledgerGoalHome}-${ledgerGoalAway}`;
          const isEqualizer = prevH !== prevA && ledgerGoalHome === ledgerGoalAway;
          const isLeadFlip =
            (prevH < prevA && ledgerGoalHome > ledgerGoalAway) ||
            (prevA < prevH && ledgerGoalAway > ledgerGoalHome);

          const badge = entry.isOwnGoal
            ? 'BUNUH DIRI'
            : entry.isPenalty
              ? 'PENALTI!'
              : entry.goalType === 'LONG_RANGE_SCREAMER' ||
                  entry.goalType === 'FREE_KICK_DIRECT'
                ? 'GOL SPEKTAKULER!'
                : entry.isQuantumTunneling
                  ? 'GOL KEJUTAN!'
                  : 'GOL!';
          const headline = entry.isOwnGoal
            ? `GOL BUNUH DIRI! ${actor} (${team.name})`
            : entry.isPenalty
              ? `EKSEKUSI PENALTI! ${actor} (${team.name})`
              : entry.goalType === 'LONG_RANGE_SCREAMER'
                ? `ROKET JARAK JAUH! ${actor} (${team.name})`
                : entry.goalType === 'HEADER'
                  ? `SUNDULAN MAUT! ${actor} (${team.name})`
                  : entry.goalType === 'COUNTER_ATTACK'
                    ? `SERANGAN BALIK KILAT! ${actor} (${team.name})`
                    : `GOL! ${actor} Membawa ${team.name} Bergemuruh`;

          let baseCommentary: string;
          if (entry.isOwnGoal) {
            baseCommentary = pickFresh('goal_og', [
              `Petaka di kotak penalti! Sapuan yang tak sempurna dari ${actor} justru mengarah ke gawang sendiri dan menguntungkan ${team.name}.`,
              `Nasib malang menimpa lini belakang ${opp.name}! Bola pantul mengenai ${actor} sebelum bergulir melewati garis gawang.`,
              `Kesalahpahaman fatal di area pertahanan berujung gol bunuh diri dari ${actor}. ${team.name} mendapat berkah tak terduga!`,
              `Momen horor bagi ${opp.name} — upaya memotong umpan silang malah berubah menjadi gol bunuh diri oleh ${actor}.`,
            ]);
          } else {
            const goalCategory: IconicCommentaryCategory =
              entry.isLateDecisive || entry.minute >= 80 || isEqualizer || isLeadFlip
                ? 'GOAL_LATE_OR_COMEBACK'
                : entry.goalType === 'LONG_RANGE_SCREAMER' ||
                    entry.goalType === 'FREE_KICK_DIRECT'
                  ? 'GOAL_LONG_RANGE'
                  : 'GOAL_STANDARD';
            baseCommentary = pickUniqueIconicCommentary({
              category: goalCategory,
              vars: {
                player: actor,
                keeper: entry.defenderPlayerName ?? oppKeeper,
                defender: oppDefender,
                team: team.name,
                opponent: opp.name,
                minute: entry.minute,
                score: scoreStr,
              },
              usedKeys: usedCommentaryKeys,
            });
            if (entry.isQuantumTunneling) {
              baseCommentary += ` Terobosan tak terduga! Bola pantul dari sudut sempit sukses menembus barikade pertahanan rapat ${opp.name}!`;
            }
            if (entry.secondaryPlayerName && !entry.isOwnGoal) {
              baseCommentary += ` Umpan matang ${entry.secondaryPlayerName} menjadi kreator utama terciptanya gol ini.`;
            }
          }

          rawItems.push({
            minute: entry.minute,
            priority: 1,
            eventType: 'GOAL',
            teamId,
            playerId: entry.primaryPlayerId,
            playerName: actor,
            secondaryPlayerId: entry.secondaryPlayerId,
            secondaryPlayerName: entry.secondaryPlayerName,
            scoringTeamId: teamId,
            isOwnGoal: entry.isOwnGoal,
            isPenalty: entry.isPenalty,
            goalType: entry.goalType,
            badge,
            headline,
            baseCommentary,
            isHighlight: true,
          });
          break;
        }
        case 'PITCH_BRAWL': {
          rawItems.push({
            minute: entry.minute,
            priority: 0,
            eventType: 'PITCH_BRAWL',
            teamId,
            playerId: entry.primaryPlayerId,
            playerName: actor,
            badge: 'KERIBUTAN DERBI',
            headline: `${entry.minute}' Kerusuhan Besar Pecah! (${rivalry.rivalryName})`,
            baseCommentary: pickUniqueIconicCommentary({
              category: 'PITCH_BRAWL',
              vars: {
                player: actor,
                defender: entry.secondaryPlayerName ?? oppDefender,
                team: team.name,
                opponent: opp.name,
                minute: entry.minute,
              },
              usedKeys: usedCommentaryKeys,
            }),
            isHighlight: true,
          });
          break;
        }
        case 'BLUNDER': {
          rawItems.push({
            minute: entry.minute,
            priority: 2,
            eventType: 'BLUNDER',
            teamId,
            playerId: entry.primaryPlayerId,
            playerName: actor,
            badge: 'BLUNDER!',
            headline: `${entry.minute}' Blunder Fatal (${actor})`,
            baseCommentary: pickUniqueIconicCommentary({
              category: 'BLUNDER',
              vars: {
                player: actor,
                defender: actor,
                keeper: teamKeeper,
                team: team.name,
                opponent: opp.name,
                minute: entry.minute,
              },
              usedKeys: usedCommentaryKeys,
            }),
            isHighlight: true,
          });
          break;
        }
        case 'WOODWORK': {
          rawItems.push({
            minute: entry.minute,
            priority: 3,
            eventType: 'WOODWORK',
            teamId,
            playerId: entry.primaryPlayerId,
            playerName: actor,
            badge: 'TIANG GAWANG!',
            headline: `${entry.minute}' Menghantam Tiang (${team.name})`,
            baseCommentary: pickUniqueIconicCommentary({
              category: 'WOODWORK',
              vars: {
                player: actor,
                keeper: secondary,
                team: team.name,
                opponent: opp.name,
                minute: entry.minute,
              },
              usedKeys: usedCommentaryKeys,
            }),
            isHighlight: true,
          });
          break;
        }
        case 'GREAT_SAVE': {
          rawItems.push({
            minute: entry.minute,
            priority: 4,
            eventType: 'GREAT_SAVE',
            teamId,
            playerId: entry.primaryPlayerId,
            playerName: actor,
            secondaryPlayerId: entry.secondaryPlayerId,
            secondaryPlayerName: entry.secondaryPlayerName,
            badge: 'PENYELAMATAN',
            headline: `${entry.minute}' Penyelamatan Refleks (${team.name})`,
            baseCommentary: pickUniqueIconicCommentary({
              category: 'GREAT_SAVE',
              vars: {
                keeper: actor,
                player: entry.secondaryPlayerName ?? `penyerang ${opp.name}`,
                team: team.name,
                opponent: opp.name,
                minute: entry.minute,
              },
              usedKeys: usedCommentaryKeys,
            }),
            isHighlight: true,
          });
          break;
        }
        case 'BIG_CHANCE_MISSED': {
          let missCommentary = pickUniqueIconicCommentary({
            category: 'BIG_CHANCE_MISSED',
            vars: {
              player: actor,
              keeper: secondary,
              team: team.name,
              opponent: opp.name,
              minute: entry.minute,
            },
            usedKeys: usedCommentaryKeys,
          });
          if (entry.quantumPrincipleTag === 'OBSERVER_EFFECT') {
            missCommentary += ` Tekanan besar di momen krusial tampak membebani ketenangan pemain muda ${actor}.`;
          }
          rawItems.push({
            minute: entry.minute,
            priority: 5,
            eventType: 'BIG_CHANCE_MISSED',
            teamId,
            playerId: entry.primaryPlayerId,
            playerName: actor,
            badge: 'NYARIS GOL!',
            headline: `${entry.minute}' Peluang Emas Gagal (${team.name})`,
            baseCommentary: missCommentary,
            isHighlight: true,
          });
          break;
        }
        case 'SHOT_BLOCKED': {
          const isTunnelRebound = Boolean(entry.isQuantumTunneling);
          const shooterName =
            entry.secondaryPlayerName ?? `penyerang ${opp.name}`;
          rawItems.push({
            minute: entry.minute,
            priority: isTunnelRebound ? 4 : 5,
            eventType: 'SHOT_BLOCKED',
            teamId,
            playerId: entry.primaryPlayerId,
            playerName: actor,
            badge: isTunnelRebound ? 'CELAH PERTAHANAN!' : 'BLOK KRUSIAL',
            headline: isTunnelRebound
              ? `${entry.minute}' Tembakan Pantul Tembus Barikade (${opp.name})`
              : `${entry.minute}' Blok Badan Krusial (${team.name})`,
            baseCommentary: isTunnelRebound
              ? `${entry.minute}' — Bola sepakan ${shooterName} sempat membentur blok ${actor} (${team.name}), namun pantulan sudut sempit justru menembus barikade pertahanan rapat dan memaksa kiper berjibaku!`
              : pickUniqueIconicCommentary({
                  category: 'SHOT_BLOCKED',
                  vars: {
                    defender: actor,
                    player: shooterName,
                    team: team.name,
                    opponent: opp.name,
                    minute: entry.minute,
                  },
                  usedKeys: usedCommentaryKeys,
                }),
            isHighlight: isTunnelRebound,
          });
          break;
        }
        case 'GK_SWEEPER_RUSH': {
          rawItems.push({
            minute: entry.minute,
            priority: 5,
            eventType: 'GK_SWEEPER_RUSH',
            teamId,
            playerId: entry.primaryPlayerId,
            playerName: actor,
            badge: 'SWEEPER KEEPER',
            headline: `${entry.minute}' Aksi Sweeper Keeper (${team.name})`,
            baseCommentary: pickUniqueIconicCommentary({
              category: 'GK_SWEEPER_RUSH',
              vars: {
                keeper: actor,
                player: entry.secondaryPlayerName ?? `penyerang ${opp.name}`,
                team: team.name,
                opponent: opp.name,
                minute: entry.minute,
              },
              usedKeys: usedCommentaryKeys,
            }),
            isHighlight: false,
          });
          break;
        }
        case 'INTERCEPT': {
          rawItems.push({
            minute: entry.minute,
            priority: 6,
            eventType: 'INTERCEPT',
            teamId,
            playerId: entry.primaryPlayerId,
            playerName: actor,
            badge: 'INTERSEP',
            headline: `${entry.minute}' Intersep Krusial (${team.name})`,
            baseCommentary: pickUniqueIconicCommentary({
              category: 'INTERCEPT',
              vars: {
                defender: actor,
                player: entry.secondaryPlayerName ?? `penyerang ${opp.name}`,
                team: team.name,
                opponent: opp.name,
                minute: entry.minute,
              },
              usedKeys: usedCommentaryKeys,
            }),
            isHighlight: false,
          });
          break;
        }
        case 'CLEARANCE': {
          rawItems.push({
            minute: entry.minute,
            priority: 6,
            eventType: 'CLEARANCE',
            teamId,
            playerId: entry.primaryPlayerId,
            playerName: actor,
            badge: 'SAPUAN BERSIH',
            headline: `${entry.minute}' Sapuan Bersih (${team.name})`,
            baseCommentary: pickUniqueIconicCommentary({
              category: 'CLEARANCE',
              vars: {
                defender: actor,
                keeper: teamKeeper,
                player: entry.secondaryPlayerName ?? `penyerang ${opp.name}`,
                team: team.name,
                opponent: opp.name,
                minute: entry.minute,
              },
              usedKeys: usedCommentaryKeys,
            }),
            isHighlight: false,
          });
          break;
        }
        case 'HARD_TACKLE': {
          rawItems.push({
            minute: entry.minute,
            priority: 6,
            eventType: 'HARD_TACKLE',
            teamId,
            playerId: entry.primaryPlayerId,
            playerName: actor,
            badge: 'TEKEL KERAS',
            headline: `${entry.minute}' Tekel Keras (${team.name})`,
            baseCommentary: pickUniqueIconicCommentary({
              category: 'HARD_TACKLE',
              vars: {
                player: actor,
                defender: teamDefender,
                team: team.name,
                opponent: opp.name,
                minute: entry.minute,
              },
              usedKeys: usedCommentaryKeys,
            }),
            isHighlight: false,
          });
          break;
        }
        case 'INJURY': {
          const rep = entry.injuryReport;
          const commentary = rep
            ? `${entry.minute}' — ${rep.commentaryNote} (${rep.diagnosisLabel}; estimasi menepi ${rep.matchesOut} laga).`
            : `${entry.minute}' — Tim medis bergegas masuk menangani ${actor} (${team.name}) yang mengalami cedera di atas lapangan.`;
          rawItems.push({
            minute: entry.minute,
            priority: 6,
            eventType: 'INJURY',
            teamId,
            playerId: entry.primaryPlayerId,
            playerName: actor,
            badge: 'CEDERA',
            headline: `Momen Cemas: ${actor} (${team.name}) Mengalami Cedera`,
            baseCommentary: commentary,
            isHighlight: true,
          });
          break;
        }
        case 'CARD': {
          const inc = entry.cardIncident;
          if (entry.cardKind === 'SECOND_YELLOW') {
            const baseCommentary =
              inc?.cause === 'DISSENT_TIME_WASTING'
                ? `${entry.minute}' — KARTU KUNING KEDUA! Emosi tak terkendali dan protes keras ${actor} kepada wasit membuat ia diusir keluar dan meninggalkan ${team.name} dengan sepuluh pemain!`
                : pickPreferredCardCommentary([4, 7, 2], {
                    player: actor,
                    team: team.name,
                    opponent: opp.name,
                    minute: entry.minute,
                  });
            rawItems.push({
              minute: entry.minute,
              priority: 2,
              eventType: 'CARD',
              teamId,
              playerId: entry.primaryPlayerId,
              playerName: actor,
              secondaryPlayerId: entry.secondaryPlayerId,
              secondaryPlayerName: entry.secondaryPlayerName,
              isCardType: 'SECOND_YELLOW',
              badge: 'KARTU MERAH',
              headline: `KARTU KUNING KEDUA! ${actor} (${team.name}) Diusir Keluar`,
              baseCommentary,
              isHighlight: true,
            });
          } else if (entry.cardKind === 'RED') {
            const baseCommentary =
              inc?.cause === 'VIOLENT_CONDUCT_BRAWL'
                ? `${entry.minute}' — KARTU MERAH LANGSUNG! ${actor} (${team.name}) diganjar hukuman berat akibat aksi kekerasan di tengah keributan dan terancam larangan tampil ${inc.suspensionMatches} pertandingan!`
                : inc?.cause === 'TACTICAL_CYNICAL_FOUL'
                  ? `${entry.minute}' — KARTU MERAH! Sebagai pemain bertahan terakhir, ${actor} (${team.name}) menjatuhkan pemain ${opp.name} untuk menggagalkan peluang gol bersih!`
                  : pickPreferredCardCommentary([2, 7, 4], {
                      player: actor,
                      team: team.name,
                      opponent: opp.name,
                      minute: entry.minute,
                    });
            rawItems.push({
              minute: entry.minute,
              priority: 2,
              eventType: 'CARD',
              teamId,
              playerId: entry.primaryPlayerId,
              playerName: actor,
              secondaryPlayerId: entry.secondaryPlayerId,
              secondaryPlayerName: entry.secondaryPlayerName,
              isCardType: 'RED',
              badge: 'KARTU MERAH',
              headline: `KARTU MERAH LANGSUNG! ${actor} (${team.name}) Diusir Wasit`,
              baseCommentary,
              isHighlight: true,
            });
          } else {
            const baseCommentary =
              inc?.cause === 'DISSENT_TIME_WASTING'
                ? `${entry.minute}' — Kartu kuning untuk ${actor} (${team.name})! Wasit menilai ia sengaja mengulur waktu dan melancarkan protes berlebihan di menit krusial.`
                : inc?.cause === 'TACTICAL_CYNICAL_FOUL'
                  ? pickPreferredCardCommentary([1, 0, 5], {
                      player: actor,
                      team: team.name,
                      opponent: opp.name,
                      minute: entry.minute,
                    })
                  : pickPreferredCardCommentary([0, 5, 6, 3], {
                      player: actor,
                      team: team.name,
                      opponent: opp.name,
                      minute: entry.minute,
                    });
            rawItems.push({
              minute: entry.minute,
              priority: 7,
              eventType: 'CARD',
              teamId,
              playerId: entry.primaryPlayerId,
              playerName: actor,
              secondaryPlayerId: entry.secondaryPlayerId,
              secondaryPlayerName: entry.secondaryPlayerName,
              isCardType: 'YELLOW',
              badge: 'KARTU KUNING',
              headline: `Kartu Kuning untuk ${actor} (${team.name})`,
              baseCommentary,
              isHighlight: Boolean(
                entry.suspendedNextWeek || rivalryImpact.isHighCardWarzone
              ),
            });
          }
          break;
        }
        case 'SUBSTITUTION': {
          const isFirstHalf = entry.subReason === 'EARLY_FATIGUE';
          const outName = entry.subOutPlayerName ?? 'rekan setimnya';
          rawItems.push({
            minute: entry.minute,
            priority: 8,
            eventType: 'SUBSTITUTION',
            teamId,
            playerId: entry.primaryPlayerId,
            playerName: actor,
            subOutPlayerId: entry.subOutPlayerId,
            subOutPlayerName: outName,
            subReason: entry.subReason,
            badge: isFirstHalf ? 'BABAK 1' : 'PERGANTIAN',
            headline: isFirstHalf
              ? `Pergantian Cepat ${team.name}: ${actor} Masuk`
              : `Penyegaran ${team.name}: ${actor} Gantikan ${outName}`,
            baseCommentary: isFirstHalf
              ? `Keputusan berani di tepi lapangan! Pelatih menarik ${outName} yang tampak kesulitan menjaga napas di babak pertama dan memasukkan tenaga segar ${actor}.`
              : entry.subReason === 'INJURY'
                ? `Pergantian terpaksa dilakukan kubu ${team.name} — ${actor} segera mengambil tempat ${outName} yang tak bisa melanjutkan pertandingan.`
                : entry.subReason === 'FATIGUE'
                  ? `Kaki-kaki segar diturunkan! ${actor} masuk menggantikan ${outName} demi menjaga intensitas hingga peluit panjang.`
                  : `Sentuhan taktis dari bangku cadangan saat ${actor} masuk mengisi peran ${outName}.`,
            isHighlight: isFirstHalf || entry.subReason === 'INJURY',
          });
          break;
        }
        case 'FULLBACK_WINGBACK':
        case 'ANCHOR_REGISTA':
        case 'PLAYMAKER_MIDFIELDER':
        case 'WINGER_FLANK':
        case 'FORWARD_HOLDUP': {
          const meta = ledgerPosMeta[entry.eventType];
          rawItems.push({
            minute: entry.minute,
            priority: 8,
            eventType: 'TACTICAL_NOTE',
            teamId,
            playerId: entry.primaryPlayerId,
            playerName: actor,
            badge: meta.badge,
            headline: `${meta.headlinePrefix} ${team.name}: ${actor}`,
            baseCommentary: pickUniqueIconicCommentary({
              category: entry.eventType,
              vars: {
                player: actor,
                team: team.name,
                opponent: opp.name,
                minute: entry.minute,
              },
              usedKeys: usedCommentaryKeys,
            }),
            isHighlight: false,
          });
          break;
        }
        case 'STALEMATE': {
          rawItems.push({
            minute: entry.minute,
            priority: 9,
            eventType: 'TACTICAL_NOTE',
            badge: 'ANALISIS BUNTU',
            headline:
              entry.minute <= 45
                ? 'Alur Datar & Minim Peluang'
                : 'Kreativitas Masih Terkunci di Lini Tengah',
            baseCommentary: pickUniqueIconicCommentary({
              category: 'STALEMATE',
              vars: {
                team: team.name,
                opponent: opp.name,
                minute: entry.minute,
              },
              usedKeys: usedCommentaryKeys,
            }),
            isHighlight: false,
          });
          break;
        }
      }
    }

    // Include injury alerts from discipline/injury events if not already covered by matchLedger
    for (const ev of events) {
      if (ev.type !== 'INJURY') continue;
      if (
        params.matchLedger.some(
          (m) => m.eventType === 'INJURY' && m.primaryPlayerId === ev.playerId
        )
      ) {
        continue;
      }
      const isHomeEv = ev.teamId === home.id;
      const teamLabel = isHomeEv ? home.name : away.name;
      const oppLabel = isHomeEv ? away.name : home.name;
      const rep = ev.injuryReport;
      const cause =
        ev.injurySource === 'OPPONENT_FOUL'
          ? `usai berbenturan keras dengan pemain ${oppLabel}`
          : 'akibat ketegangan otot di tengah tempo tinggi pertandingan';
      rawItems.push({
        minute: ev.minute,
        priority: 6,
        eventType: 'INJURY',
        teamId: ev.teamId,
        playerId: ev.playerId,
        playerName: ev.playerName,
        badge: 'CEDERA',
        headline: `Momen Cemas: ${ev.playerName} (${teamLabel}) Terkapar`,
        baseCommentary: rep
          ? `${ev.minute}' — ${rep.commentaryNote} (${rep.diagnosisLabel}; estimasi absen ${rep.matchesOut} laga).`
          : `Tim medis bergegas masuk ke lapangan! ${ev.playerName} (${teamLabel}) mengalami cedera ${cause} dan terancam menepi sekitar ${ev.injuryWeeks ?? 1} laga.`,
        isHighlight: true,
      });
    }
  } else {
  let goalTrackHome = 0;
  let goalTrackAway = 0;

  for (const g of sortedGoalsForCommentary) {
    const isHomeScoring = g.teamId === home.id;
    const prevHome = goalTrackHome;
    const prevAway = goalTrackAway;
    if (isHomeScoring) {
      goalTrackHome += 1;
    } else {
      goalTrackAway += 1;
    }
    const scoreStr = `${goalTrackHome}-${goalTrackAway}`;
    const isEqualizer = prevHome !== prevAway && goalTrackHome === goalTrackAway;
    const isLeadFlip =
      (prevHome < prevAway && goalTrackHome > goalTrackAway) ||
      (prevAway < prevHome && goalTrackAway > goalTrackHome);

    const teamShort = isHomeScoring ? home.name : away.name;
    const teamName = isHomeScoring ? home.name : away.name;
    const oppName = isHomeScoring ? away.name : home.name;
    const oppShort = isHomeScoring ? away.name : home.name;
    const oppSideForGoal: 'HOME' | 'AWAY' = isHomeScoring ? 'AWAY' : 'HOME';
    const oppKeeper = getActiveKeeperNameAtMinute(oppSideForGoal, g.minute);
    const oppDefender = getActiveDefenderNameAtMinute(oppSideForGoal, g.minute);

    const badge = g.isOwnGoal
      ? 'BUNUH DIRI'
      : g.isPenalty
        ? 'PENALTI!'
        : g.goalType === 'LONG_RANGE_SCREAMER' || g.goalType === 'FREE_KICK_DIRECT'
          ? 'GOL SPEKTAKULER!'
          : g.isQuantumTunneling
            ? 'GOL KEJUTAN!'
            : 'GOL!';

    const headline = g.isOwnGoal
      ? `GOL BUNUH DIRI! ${g.scorerName} (${teamShort})`
      : g.isPenalty
        ? `EKSEKUSI PENALTI! ${g.scorerName} (${teamShort})`
        : g.goalType === 'LONG_RANGE_SCREAMER'
          ? `ROKET JARAK JAUH! ${g.scorerName} (${teamShort})`
          : g.goalType === 'HEADER'
            ? `SUNDULAN MAUT! ${g.scorerName} (${teamShort})`
            : g.goalType === 'COUNTER_ATTACK'
              ? `SERANGAN BALIK KILAT! ${g.scorerName} (${teamShort})`
              : `GOL! ${g.scorerName} Membawa ${teamName} Bergemuruh`;

    let baseCommentary: string;
    if (g.isOwnGoal) {
      baseCommentary = pickFresh('goal_og', [
        `Petaka di kotak penalti! Sapuan yang tak sempurna dari ${g.scorerName} justru mengarah ke gawang sendiri dan menguntungkan ${teamName}.`,
        `Nasib malang menimpa lini belakang ${oppShort}! Bola pantul mengenai ${g.scorerName} sebelum bergulir melewati garis gawang.`,
        `Kesalahpahaman fatal di area pertahanan berujung gol bunuh diri dari ${g.scorerName}. ${teamName} mendapat berkah tak terduga!`,
        `Momen horor bagi ${oppShort} — upaya memotong umpan silang malah berubah menjadi gol bunuh diri oleh ${g.scorerName}.`,
      ]);
    } else {
      const goalCategory: IconicCommentaryCategory =
        g.minute >= 80 || isEqualizer || isLeadFlip
          ? 'GOAL_LATE_OR_COMEBACK'
          : g.goalType === 'LONG_RANGE_SCREAMER' ||
              g.goalType === 'FREE_KICK_DIRECT'
            ? 'GOAL_LONG_RANGE'
            : 'GOAL_STANDARD';
      baseCommentary = pickUniqueIconicCommentary({
        category: goalCategory,
        vars: {
          player: g.scorerName,
          keeper: oppKeeper,
          defender: oppDefender,
          team: teamName,
          opponent: oppName,
          minute: g.minute,
          score: scoreStr,
        },
        usedKeys: usedCommentaryKeys,
      });
    }

    rawItems.push({
      minute: g.minute,
      priority: 1,
      eventType: 'GOAL',
      teamId: g.teamId,
      playerId: g.scorerId,
      playerName: g.scorerName,
      secondaryPlayerId: g.assistId ?? undefined,
      secondaryPlayerName: g.assistName ?? undefined,
      scoringTeamId: g.teamId,
      isOwnGoal: g.isOwnGoal,
      isPenalty: g.isPenalty,
      goalType: g.goalType,
      badge,
      headline,
      baseCommentary,
      isHighlight: true,
    });
  }

  for (const me of matchEvents) {
    if (
      me.type !== 'BIG_CHANCE_MISSED' &&
      me.type !== 'WOODWORK' &&
      me.type !== 'GREAT_SAVE' &&
      me.type !== 'HARD_TACKLE' &&
      me.type !== 'BLUNDER' &&
      me.type !== 'INTERCEPT' &&
      me.type !== 'CLEARANCE' &&
      me.type !== 'SHOT_BLOCKED' &&
      me.type !== 'GK_SWEEPER_RUSH' &&
      me.type !== 'PITCH_BRAWL'
    ) {
      continue;
    }
    const teamShort = me.teamId === home.id ? home.name : away.name;
    const oppShort = me.teamId === home.id ? away.name : home.name;
    const actor = me.playerName ?? 'pemain';
    const oppActor = me.opponentPlayerName ?? `pemain ${oppShort}`;

    const badge =
      me.type === 'PITCH_BRAWL'
        ? 'KERIBUTAN DERBI'
        : me.type === 'BLUNDER'
          ? 'BLUNDER!'
          : me.type === 'WOODWORK'
            ? 'TIANG GAWANG!'
            : me.type === 'GREAT_SAVE'
              ? 'PENYELAMATAN'
              : me.type === 'GK_SWEEPER_RUSH'
                ? 'SWEEPER KEEPER'
                : me.type === 'SHOT_BLOCKED'
                  ? 'BLOK KRUSIAL'
                  : me.type === 'INTERCEPT'
                    ? 'INTERSEP'
                    : me.type === 'CLEARANCE'
                      ? 'SAPUAN BERSIH'
                      : me.type === 'BIG_CHANCE_MISSED'
                        ? 'NYARIS GOL!'
                        : 'TEKEL KERAS';
    const priority =
      me.type === 'PITCH_BRAWL'
        ? 0
        : me.type === 'BLUNDER'
          ? 2
          : me.type === 'WOODWORK'
            ? 3
            : me.type === 'GREAT_SAVE'
              ? 4
              : me.type === 'BIG_CHANCE_MISSED'
                ? 5
                : me.type === 'SHOT_BLOCKED' || me.type === 'GK_SWEEPER_RUSH'
                  ? 5
                  : me.type === 'INTERCEPT' || me.type === 'CLEARANCE'
                    ? 6
                    : 6;

    const isHomeTeam = me.teamId === home.id;
    const teamSideKey: 'HOME' | 'AWAY' = isHomeTeam ? 'HOME' : 'AWAY';
    const oppSideKey: 'HOME' | 'AWAY' = isHomeTeam ? 'AWAY' : 'HOME';
    const teamName = isHomeTeam ? home.name : away.name;
    const oppName = isHomeTeam ? away.name : home.name;
    const teamKeeper = getActiveKeeperNameAtMinute(teamSideKey, me.minute);
    const oppKeeper = getActiveKeeperNameAtMinute(oppSideKey, me.minute);
    const teamDefender = getActiveDefenderNameAtMinute(teamSideKey, me.minute);

    let baseCommentary = me.narrative;
    if (me.type === 'PITCH_BRAWL') {
      baseCommentary = pickUniqueIconicCommentary({
        category: 'PITCH_BRAWL',
        vars: {
          player: actor,
          defender: actor,
          team: teamName,
          opponent: oppName,
          minute: me.minute,
        },
        usedKeys: usedCommentaryKeys,
      });
    } else if (me.type === 'BLUNDER') {
      baseCommentary = pickUniqueIconicCommentary({
        category: 'BLUNDER',
        vars: {
          player: actor,
          defender: actor,
          keeper: teamKeeper,
          team: teamName,
          opponent: oppName,
          minute: me.minute,
        },
        usedKeys: usedCommentaryKeys,
      });
    } else if (me.type === 'BIG_CHANCE_MISSED') {
      baseCommentary = pickUniqueIconicCommentary({
        category: 'BIG_CHANCE_MISSED',
        vars: {
          player: actor,
          keeper: oppKeeper,
          team: teamName,
          opponent: oppName,
          minute: me.minute,
        },
        usedKeys: usedCommentaryKeys,
      });
    } else if (me.type === 'GREAT_SAVE') {
      baseCommentary = pickUniqueIconicCommentary({
        category: 'GREAT_SAVE',
        vars: {
          keeper: actor,
          player: oppActor,
          team: teamName,
          opponent: oppName,
          minute: me.minute,
        },
        usedKeys: usedCommentaryKeys,
      });
    } else if (me.type === 'WOODWORK') {
      baseCommentary = pickUniqueIconicCommentary({
        category: 'WOODWORK',
        vars: {
          player: actor,
          keeper: oppKeeper,
          team: teamName,
          opponent: oppName,
          minute: me.minute,
        },
        usedKeys: usedCommentaryKeys,
      });
    } else if (me.type === 'SHOT_BLOCKED') {
      baseCommentary = pickUniqueIconicCommentary({
        category: 'SHOT_BLOCKED',
        vars: {
          defender: actor,
          player: oppActor,
          team: teamName,
          opponent: oppName,
          minute: me.minute,
        },
        usedKeys: usedCommentaryKeys,
      });
    } else if (me.type === 'INTERCEPT') {
      baseCommentary = pickUniqueIconicCommentary({
        category: 'INTERCEPT',
        vars: {
          defender: actor,
          player: oppActor,
          team: teamName,
          opponent: oppName,
          minute: me.minute,
        },
        usedKeys: usedCommentaryKeys,
      });
    } else if (me.type === 'CLEARANCE') {
      baseCommentary = pickUniqueIconicCommentary({
        category: 'CLEARANCE',
        vars: {
          defender: actor,
          keeper: teamKeeper,
          player: oppActor,
          team: teamName,
          opponent: oppName,
          minute: me.minute,
        },
        usedKeys: usedCommentaryKeys,
      });
    } else if (me.type === 'GK_SWEEPER_RUSH') {
      baseCommentary = pickUniqueIconicCommentary({
        category: 'GK_SWEEPER_RUSH',
        vars: {
          keeper: actor,
          player: oppActor,
          team: teamName,
          opponent: oppName,
          minute: me.minute,
        },
        usedKeys: usedCommentaryKeys,
      });
    } else if (me.type === 'HARD_TACKLE') {
      baseCommentary = pickUniqueIconicCommentary({
        category: 'HARD_TACKLE',
        vars: {
          player: actor,
          defender: teamDefender,
          team: teamName,
          opponent: oppName,
          minute: me.minute,
        },
        usedKeys: usedCommentaryKeys,
      });
    }

    rawItems.push({
      minute: me.minute,
      priority,
      eventType: me.type,
      teamId: me.teamId,
      playerId: me.playerId,
      playerName: me.playerName,
      badge,
      headline: me.title,
      baseCommentary,
      isHighlight:
        me.type !== 'INTERCEPT' &&
        me.type !== 'CLEARANCE' &&
        me.type !== 'SHOT_BLOCKED',
    });
  }

  for (const ev of events) {
    const isHomeEv = ev.teamId === home.id;
    const teamShort = isHomeEv ? home.name : away.name;
    const teamName = isHomeEv ? home.name : away.name;
    const oppShort = isHomeEv ? away.name : home.name;
    const oppName = isHomeEv ? away.name : home.name;
    if (ev.type === 'RED_CARD') {
      if (ev.isSecondYellow) {
        rawItems.push({
          minute: ev.minute,
          priority: 2,
          eventType: 'CARD',
          teamId: ev.teamId,
          playerId: ev.playerId,
          playerName: ev.playerName,
          isCardType: 'SECOND_YELLOW',
          badge: 'KARTU MERAH',
          headline: `KARTU KUNING KEDUA! ${ev.playerName} (${teamShort}) Diusir Keluar`,
          baseCommentary: pickPreferredCardCommentary([4, 7, 2], {
            player: ev.playerName,
            team: teamName,
            opponent: oppName,
            minute: ev.minute,
          }),
          isHighlight: true,
        });
      } else {
        rawItems.push({
          minute: ev.minute,
          priority: 2,
          eventType: 'CARD',
          teamId: ev.teamId,
          playerId: ev.playerId,
          playerName: ev.playerName,
          isCardType: 'RED',
          badge: 'KARTU MERAH',
          headline: `KARTU MERAH LANGSUNG! ${ev.playerName} (${teamShort}) Diusir Wasit`,
          baseCommentary: pickPreferredCardCommentary([2, 7, 4], {
            player: ev.playerName,
            team: teamName,
            opponent: oppName,
            minute: ev.minute,
          }),
          isHighlight: true,
        });
      }
    } else if (ev.type === 'YELLOW_CARD') {
      rawItems.push({
        minute: ev.minute,
        priority: 7,
        eventType: 'CARD',
        teamId: ev.teamId,
        playerId: ev.playerId,
        playerName: ev.playerName,
        isCardType: 'YELLOW',
        badge: 'KARTU KUNING',
        headline: `Kartu Kuning untuk ${ev.playerName} (${teamShort})`,
        baseCommentary: pickPreferredCardCommentary([0, 1, 3, 5, 6], {
          player: ev.playerName,
          team: teamName,
          opponent: oppName,
          minute: ev.minute,
        }),
        isHighlight: Boolean(ev.suspendedNextWeek || rivalryImpact.isHighCardWarzone),
      });
    } else if (ev.type === 'INJURY') {
      const rep = ev.injuryReport;
      const cause =
        ev.injurySource === 'OPPONENT_FOUL'
          ? `usai berbenturan keras dengan pemain ${oppShort}`
          : 'akibat ketegangan otot di tengah tempo tinggi pertandingan';
      rawItems.push({
        minute: ev.minute,
        priority: 6,
        eventType: 'INJURY',
        teamId: ev.teamId,
        playerId: ev.playerId,
        playerName: ev.playerName,
        badge: 'CEDERA',
        headline: `Momen Cemas: ${ev.playerName} (${teamShort}) Terkapar`,
        baseCommentary: rep
          ? `${ev.minute}' — ${rep.commentaryNote} (${rep.diagnosisLabel}; estimasi absen ${rep.matchesOut} laga).`
          : `Tim medis bergegas masuk ke lapangan! ${ev.playerName} (${teamShort}) mengalami cedera ${cause} dan terancam menepi sekitar ${ev.injuryWeeks ?? 1} laga.`,
        isHighlight: true,
      });
    }
  }

  for (const sub of substitutions) {
    const teamShort = sub.teamId === home.id ? home.name : away.name;
    const isFirstHalf = sub.reason === 'EARLY_FATIGUE';
    const badge = isFirstHalf ? 'BABAK 1' : 'PERGANTIAN';
    const headline = isFirstHalf
      ? `Pergantian Cepat ${teamShort}: ${sub.playerInName} Masuk`
      : `Penyegaran ${teamShort}: ${sub.playerInName} Gantikan ${sub.playerOutName}`;
    const baseCommentary = isFirstHalf
      ? `Keputusan berani di tepi lapangan! Pelatih menarik ${sub.playerOutName} yang tampak kesulitan menjaga napas di babak pertama dan memasukkan tenaga segar ${sub.playerInName}.`
      : sub.reason === 'INJURY'
        ? `Pergantian terpaksa dilakukan kubu ${teamShort} — ${sub.playerInName} segera mengambil tempat ${sub.playerOutName} yang tak bisa melanjutkan pertandingan.`
        : sub.reason === 'FATIGUE'
          ? `Kaki-kaki segar diturunkan! ${sub.playerInName} masuk menggantikan ${sub.playerOutName} demi menjaga intensitas hingga peluit panjang.`
          : `Sentuhan taktis dari bangku cadangan saat ${sub.playerInName} masuk mengisi peran ${sub.playerOutName}.`;
    rawItems.push({
      minute: sub.minute,
      priority: 8,
      eventType: 'SUBSTITUTION',
      teamId: sub.teamId,
      playerId: sub.playerInId,
      playerName: sub.playerInName,
      subOutPlayerId: sub.playerOutId,
      subOutPlayerName: sub.playerOutName,
      subReason: sub.reason,
      badge,
      headline,
      baseCommentary,
      isHighlight: isFirstHalf || sub.reason === 'INJURY',
    });
  }

  // Sisipkan 6-10 sorotan posisi dinamis memakai pemain yang benar-benar aktif di lapangan pada menit tersebut
  const getActiveSlotsAtMinute = (
    teamId: string,
    minute: number
  ): EvaluatedPlayerSlot[] => {
    const isHome = teamId === home.id;
    const starters = isHome ? homeEvaluatedXI : awayEvaluatedXI;
    const allParticipants = (isHome ? homeParticipants : awayParticipants) ?? starters;
    const activeMap = new Map<string, EvaluatedPlayerSlot>();
    for (const s of starters) {
      activeMap.set(s.player.id, s);
    }

    const teamSubs = substitutions
      .filter((sub) => sub.teamId === teamId && sub.minute <= minute)
      .sort((a, b) => a.minute - b.minute);
    for (const sub of teamSubs) {
      activeMap.delete(sub.playerOutId);
      const subSlot = allParticipants.find(
        (p) => p.player.id === sub.playerInId
      );
      if (subSlot) {
        activeMap.set(subSlot.player.id, subSlot);
      } else {
        const refSlot = starters.find((s) => s.player.id === sub.playerOutId);
        if (refSlot) {
          activeMap.set(sub.playerInId, {
            ...refSlot,
            assignedPos: sub.playerInPos,
            player: {
              ...refSlot.player,
              id: sub.playerInId,
              name: sub.playerInName,
            },
          });
        }
      }
    }

    for (const ev of events) {
      if (
        ev.type === 'RED_CARD' &&
        ev.teamId === teamId &&
        ev.minute <= minute
      ) {
        activeMap.delete(ev.playerId);
      }
    }

    return Array.from(activeMap.values());
  };

  type PositionalHighlightCategory =
    | 'FULLBACK_WINGBACK'
    | 'ANCHOR_REGISTA'
    | 'PLAYMAKER_MIDFIELDER'
    | 'WINGER_FLANK'
    | 'FORWARD_HOLDUP';

  const positionalMeta: Record<
    PositionalHighlightCategory,
    { badge: string; headlinePrefix: string }
  > = {
    FULLBACK_WINGBACK: {
      badge: 'AKSI BEK SAYAP',
      headlinePrefix: 'Koridor Sayap',
    },
    ANCHOR_REGISTA: {
      badge: 'KONTROL JANGKAR',
      headlinePrefix: 'Pengatur Ritme',
    },
    PLAYMAKER_MIDFIELDER: {
      badge: 'VISI PLAYMAKER',
      headlinePrefix: 'Kreativitas',
    },
    WINGER_FLANK: {
      badge: 'DRIBEL SAYAP',
      headlinePrefix: 'Ancaman Sayap',
    },
    FORWARD_HOLDUP: {
      badge: 'HOLD-UP STRIKER',
      headlinePrefix: 'Poros Depan',
    },
  };

  const positionalCategories: PositionalHighlightCategory[] = [
    'FULLBACK_WINGBACK',
    'ANCHOR_REGISTA',
    'PLAYMAKER_MIDFIELDER',
    'WINGER_FLANK',
    'FORWARD_HOLDUP',
  ];

  // 6 hingga 10 momen sorotan posisi tersebar sepanjang laga
  const desiredPositionalCount = rivalry.isRivalry ? 9 : 7;
  const usedPositionalMinutes = new Set<number>(rawItems.map((it) => it.minute));
  const posCandidateMinutes: number[] = [];
  for (let m = 6; m <= 42; m += 1) {
    if (!usedPositionalMinutes.has(m)) posCandidateMinutes.push(m);
  }
  for (let m = 49; m <= 87; m += 1) {
    if (!usedPositionalMinutes.has(m)) posCandidateMinutes.push(m);
  }

  const chosenPosMinutes: number[] = [];
  if (posCandidateMinutes.length > 0) {
    const step = posCandidateMinutes.length / desiredPositionalCount;
    for (let i = 0; i < desiredPositionalCount; i += 1) {
      const idx = Math.min(
        posCandidateMinutes.length - 1,
        Math.floor(i * step + step * 0.4)
      );
      const min = posCandidateMinutes[idx];
      if (!chosenPosMinutes.includes(min)) chosenPosMinutes.push(min);
    }
    for (const m of posCandidateMinutes) {
      if (chosenPosMinutes.length >= desiredPositionalCount) break;
      if (!chosenPosMinutes.includes(m)) chosenPosMinutes.push(m);
    }
  }
  chosenPosMinutes.sort((a, b) => a - b);

  // Acak urutan awal kategori agar kelima posisi selalu merata
  const catOffset = Math.floor(Math.random() * positionalCategories.length);
  const homeDominatesPoss = matchStats.home.possession >= matchStats.away.possession;

  for (let i = 0; i < chosenPosMinutes.length; i += 1) {
    const m = chosenPosMinutes[i];
    const cat = positionalCategories[(i + catOffset) % positionalCategories.length];
    const useHome =
      i % 3 === 0 ? homeDominatesPoss : i % 3 === 1 ? !homeDominatesPoss : i % 2 === 0;
    const team = useHome ? home : away;
    const opp = useHome ? away : home;
    const activeSlots = getActiveSlotsAtMinute(team.id, m);
    const chosenSlot = resolveActivePlayerForCommentaryCategory(cat, activeSlots);
    const playerName = chosenSlot?.player.name ?? `Pemain ${team.name}`;
    const meta = positionalMeta[cat];

    rawItems.push({
      minute: m,
      priority: 8,
      eventType: 'TACTICAL_NOTE',
      teamId: team.id,
      playerId: chosenSlot?.player.id,
      playerName,
      badge: meta.badge,
      headline: `${meta.headlinePrefix} ${team.name}: ${playerName}`,
      baseCommentary: pickUniqueIconicCommentary({
        category: cat,
        vars: {
          player: playerName,
          team: team.name,
          opponent: opp.name,
          minute: m,
        },
        usedKeys: usedCommentaryKeys,
      }),
      isHighlight: false,
    });
  }
  }

  // Flag boring stalemates & combined shots for both Phase 2 ambient notes and Phase 3 headlines
  const totalShotsCombined = matchStats.home.shots + matchStats.away.shots;
  const isBoringStalemate = totalGoals === 0 && totalShotsCombined <= 15;

  // Target chronological live entries (32-42 realistic TV broadcast distribution):
  // ~25-30% sorotan utama (gol, save krusial, peluang emas, tiang, blunder, kartu merah)
  // ~70-75% alur pertandingan realistis (aksi bertahan, peran posisi, taktik, wasit, suporter, cuaca, lineup/form)
  const targetMinTotal = rivalry.isRivalry ? 36 : 32;
  const targetMaxTotal = rivalry.isRivalry ? 42 : 40;
  const anchorCount = 3; // KICKOFF + HALFTIME + FULLTIME
  // Pastikan setiap pertandingan selalu memiliki minimal 5 konteks siaran realistis
  // (lineup/form musim, instruksi pelatih, alur wasit, suporter, serta cuaca/lapangan)
  const minRealisticContext = 5;
  const rawNeeded = Math.max(
    minRealisticContext,
    Math.min(targetMaxTotal - anchorCount, Math.max(targetMinTotal - anchorCount, rawItems.length)) -
      rawItems.length
  );

  // Build authentic lineup & season-form insight line using active players at minute m
  const buildLineupOrFormInsight = (minute: number, side: 'HOME' | 'AWAY'): {
    headline: string;
    commentary: string;
    playerId?: string;
    playerName?: string;
  } => {
    const team = side === 'HOME' ? home : away;
    const opp = side === 'HOME' ? away : home;
    const active = getActiveRosterAtMinute(side, minute);
    const outfieldActive = active.filter((s) => s.assignedPos !== 'GK');
    const pool = outfieldActive.length > 0 ? outfieldActive : active;

    // 1. Check high-OVR (>= 82) star rotated to bench (only early in match)
    if (minute <= 22) {
      const highOvrBench = (team.bench ?? [])
        .filter((p) => p.baseOvr >= 82 && !active.some((a) => a.player.id === p.id))
        .sort((a, b) => b.baseOvr - a.baseOvr)[0];
      if (highOvrBench) {
        return {
          headline: `Rotasi Skuad ${team.name}: ${highOvrBench.name} di Bangku Cadangan`,
          commentary: `Salah satu cerita menarik dari susunan pemain malam ini: ${highOvrBench.name} (OVR ${highOvrBench.baseOvr}) disimpan di bangku cadangan ${team.name} sebagai opsi pemecah kebuntuan, sementara lini serang ${team.name} tampil dengan energi berbeda.`,
        };
      }
      const youngStarter = pool
        .filter((s) => s.player.age <= 21)
        .sort((a, b) => a.player.age - b.player.age)[0];
      if (youngStarter) {
        return {
          headline: `Kepercayaan Penuh pada Pemain Muda ${team.name}`,
          commentary: `Pelatih ${team.coach.name} memberi panggung sejak menit awal kepada ${youngStarter.player.name} (${youngStarter.player.age} tahun). Sejauh ini pergerakannya terlihat tenang dan disiplin menjaga struktur tim.`,
          playerId: youngStarter.player.id,
          playerName: youngStarter.player.name,
        };
      }
    }

    // 2. Check standout season rating (>= 7.45) or top club performer or streak
    const standout = pool.find((s) => {
      const ctx = getPlayerCtx(s.player.id);
      return (
        ctx &&
        ctx.seasonAppearances >= 2 &&
        (ctx.seasonAvgRating >= 7.45 || ctx.isTopClubPerformer || ctx.isInGoalOrAssistStreak)
      );
    });
    if (standout) {
      const ctx = getPlayerCtx(standout.player.id)!;
      const contribNote =
        ctx.seasonGoals + ctx.seasonAssists >= 4
          ? ` (${ctx.seasonGoals} gol, ${ctx.seasonAssists} assist musim ini)`
          : '';
      return {
        headline: `Sorotan Performa Musim Ini: ${standout.player.name}`,
        commentary: `Dengan rata-rata rating ${ctx.seasonAvgRating.toFixed(2)} musim ini${contribNote}, setiap pergerakan ${standout.player.name} selalu diawasi ketat dua pemain ${opp.name} begitu bola mendekat.`,
        playerId: standout.player.id,
        playerName: standout.player.name,
      };
    }

    // 3. Check form slump (< 6.35 after >= 3 apps)
    const slumpSlot = pool.find((s) => {
      const ctx = getPlayerCtx(s.player.id);
      return ctx && ctx.seasonAppearances >= 3 && (ctx.isInFormSlump || ctx.seasonAvgRating < 6.35);
    });
    if (slumpSlot) {
      const ctx = getPlayerCtx(slumpSlot.player.id)!;
      return {
        headline: `Ujian Konsistensi ${slumpSlot.player.name}`,
        commentary: `Setelah melalui beberapa pekan yang cukup berat musim ini (rata-rata rating ${ctx.seasonAvgRating.toFixed(2)}), ${slumpSlot.player.name} tampil lebih sederhana demi membangun kembali kepercayaan dirinya di atas lapangan.`,
        playerId: slumpSlot.player.id,
        playerName: slumpSlot.player.name,
      };
    }

    // 4. Fallback using active player from pool
    const picked = pool[Math.floor(Math.random() * Math.max(1, pool.length))];
    const pickedName = picked?.player.name ?? `pemain ${team.name}`;
    const ctx = getPlayerCtx(picked?.player.id);
    const ratingStr =
      ctx && ctx.seasonAppearances > 0 ? ctx.seasonAvgRating.toFixed(2) : '6.80';
    return {
      headline: `Disiplin Kolektif ${team.name}`,
      commentary: pickUniqueIconicCommentary({
        category: 'LINEUP_FORM_CONTEXT',
        vars: {
          player: pickedName,
          team: team.name,
          opponent: opp.name,
          seasonRating: ratingStr,
          replacedName: team.bench?.[0]?.name ?? 'pemain rotasi',
          minute,
        },
        usedKeys: usedCommentaryKeys,
      }),
      playerId: picked?.player.id,
      playerName: pickedName,
    };
  };

  if (rawNeeded > 0) {
    const usedMinutes = new Set<number>(rawItems.map((it) => it.minute));
    const candidateSlots: number[] = [];
    for (let m = 2; m <= 44; m += 1) {
      if (!usedMinutes.has(m)) candidateSlots.push(m);
    }
    for (let m = 47; m <= 93; m += 1) {
      if (!usedMinutes.has(m)) candidateSlots.push(m);
    }

    const pickedMinutes: number[] = [];
    if (candidateSlots.length > 0) {
      const step = candidateSlots.length / rawNeeded;
      for (let i = 0; i < rawNeeded; i += 1) {
        const idx = Math.min(
          candidateSlots.length - 1,
          Math.floor(i * step + step * 0.45)
        );
        const min = candidateSlots[idx];
        if (!pickedMinutes.includes(min)) {
          pickedMinutes.push(min);
        }
      }
      for (const m of candidateSlots) {
        if (pickedMinutes.length >= rawNeeded) break;
        if (!pickedMinutes.includes(m)) pickedMinutes.push(m);
      }
    }
    pickedMinutes.sort((a, b) => a - b);

    const weatherSpecificPool: Record<MatchWeatherCondition, string[]> = {
      CLEAR_CRISP: [
        `Permukaan rumput karpet di ${stadium} terlihat sangat mulus malam ini — aliran umpan pendek kedua tim berjalan rapi tanpa pantulan liar.`,
        `Cuaca cerah sejuk membuat tempo lari para pemain terjaga konstan; kualitas umpan satu-dua terlihat menonjol.`,
      ],
      LIGHT_RAIN_SLICK: [
        `Gerimis ringan membuat permukaan rumput makin licin (zippy turf) — bola mendatar meluncur lebih cepat sehingga kontrol pertama wajib rapat.`,
        `Kiper dan bek tengah tampak lebih berhati-hati mengantisipasi tembakan mendatar karena bola memantul lebih kencang di rumput basah.`,
      ],
      HEAVY_DOWNPOUR: [
        `Hujan deras yang mengguyur ${stadium} mulai menimbulkan genangan tipis di beberapa sisi lapangan; tekel meluncur makin berisiko dan duel fisik kian kerap terjadi.`,
        `Bola sempat tertahan di area sayap akibat air yang menggenang — kedua tim mulai mengurangi umpan pendek di dekat garis tepi.`,
      ],
      GUSTY_WIND: [
        `Embusan angin kencang di ${stadium} membuat arah tendangan gawang dan umpan lambung jauh sedikit sulit ditebak.`,
        `Para pemain sayap tampak lebih sering memilih umpan silang mendatar ketimbang lambung tinggi akibat terpaan angin dari sudut stadion.`,
      ],
      HUMID_WARM: [
        `Udara hangat dan lembap mulai menguras tenaga; terlihat beberapa pemain memanfaatkan setiap jeda bola mati untuk mengatur napas.`,
        `Di 20 menit terakhir di bawah suhu lembap ini, kebugaran fisik dan waktu pergantian pemain akan sangat menentukan ketajaman transisi.`,
      ],
    };

    const flowRotation = [
      'LINEUP_FORM_CONTEXT',
      'MANAGER_TACTICS',
      'REFEREE_FLOW',
      'SUPPORTER_PULSE',
      'PITCH_WEATHER_SIDELINE',
    ] as const;

    let lineupShownCount = 0;
    let weatherShownCount = 0;

    for (let i = 0; i < pickedMinutes.length; i += 1) {
      const m = pickedMinutes[i];
      const useHome = i % 2 === 0;
      const side: 'HOME' | 'AWAY' = useHome ? 'HOME' : 'AWAY';
      const team = useHome ? home : away;
      const opp = useHome ? away : home;
      const activeAtM = getActiveRosterAtMinute(side, m);
      const activeOutfield = activeAtM.filter((s) => s.assignedPos !== 'GK');
      const activePick = (
        activeOutfield.length > 0 ? activeOutfield : activeAtM
      )[i % Math.max(1, activeOutfield.length > 0 ? activeOutfield.length : activeAtM.length)];
      const activePlayerName = activePick?.player.name ?? `pemain ${team.name}`;

      if (isBoringStalemate && i % 3 === 1) {
        rawItems.push({
          minute: m,
          priority: 9,
          eventType: 'TACTICAL_NOTE',
          teamId: team.id,
          playerId: activePick?.player.id,
          playerName: activePlayerName,
          badge: 'ANALISIS BUNTU',
          headline:
            m <= 45
              ? 'Alur Datar & Minim Peluang'
              : 'Kreativitas Masih Terkunci di Lini Tengah',
          baseCommentary: pickUniqueIconicCommentary({
            category: 'STALEMATE',
            vars: {
              team: team.name,
              opponent: opp.name,
              minute: m,
            },
            usedKeys: usedCommentaryKeys,
          }),
          isHighlight: false,
        });
        continue;
      }

      // Distribusikan merata kelima konteks siaran realistis pada setiap laga
      let flowKind: (typeof flowRotation)[number];
      if (i < flowRotation.length) {
        flowKind = flowRotation[i];
      } else if (
        pitchAndWeather.weather !== 'CLEAR_CRISP' &&
        weatherShownCount < 2 &&
        m >= 70
      ) {
        flowKind = 'PITCH_WEATHER_SIDELINE';
      } else {
        flowKind = flowRotation[i % flowRotation.length];
        if (flowKind === 'LINEUP_FORM_CONTEXT' && lineupShownCount >= 2) {
          flowKind = 'MANAGER_TACTICS';
        }
      }

      if (flowKind === 'LINEUP_FORM_CONTEXT') {
        lineupShownCount += 1;
        const insight = buildLineupOrFormInsight(m, side);
        rawItems.push({
          minute: m,
          priority: 9,
          eventType: 'TACTICAL_NOTE',
          teamId: team.id,
          playerId: insight.playerId,
          playerName: insight.playerName,
          badge: 'KONTEKS LINEUP',
          headline: insight.headline,
          baseCommentary: insight.commentary,
          isHighlight: false,
        });
      } else if (flowKind === 'MANAGER_TACTICS') {
        rawItems.push({
          minute: m,
          priority: 9,
          eventType: 'TACTICAL_NOTE',
          teamId: team.id,
          playerId: activePick?.player.id,
          playerName: activePlayerName,
          badge: 'AREA TEKNIS',
          headline: `Instruksi ${team.coach.name}`,
          baseCommentary: pickUniqueIconicCommentary({
            category: 'MANAGER_TACTICS',
            vars: {
              coach: team.coach.name,
              team: team.name,
              opponent: opp.name,
              player: activePlayerName,
              minute: m,
            },
            usedKeys: usedCommentaryKeys,
          }),
          isHighlight: false,
        });
      } else if (flowKind === 'REFEREE_FLOW') {
        rawItems.push({
          minute: m,
          priority: 9,
          eventType: 'TACTICAL_NOTE',
          teamId: team.id,
          playerId: activePick?.player.id,
          playerName: activePlayerName,
          badge: 'KONTROL WASIT',
          headline: `Ritme Pertandingan & Keputusan Wasit`,
          baseCommentary: pickUniqueIconicCommentary({
            category: 'REFEREE_FLOW',
            vars: {
              team: team.name,
              opponent: opp.name,
              player: activePlayerName,
              minute: m,
            },
            usedKeys: usedCommentaryKeys,
          }),
          isHighlight: false,
        });
      } else if (flowKind === 'SUPPORTER_PULSE') {
        const useDerbyFlavor = rivalry.isRivalry && i % 2 === 0;
        rawItems.push({
          minute: m,
          priority: 9,
          eventType: 'ATMOSPHERE',
          teamId: team.id,
          badge: useDerbyFlavor ? 'TENSI DERBI' : m >= 80 ? 'DETIK AKHIR' : 'TRIBUN',
          headline: useDerbyFlavor
            ? `Suhu ${rivalry.rivalryName} di Tribun`
            : m >= 80
              ? `Ketegangan 10 Menit Terakhir di ${stadium}`
              : `Suasana ${stadium}`,
          baseCommentary: useDerbyFlavor
            ? `Nyanyian rivalitas ${rivalry.rivalryName} terdengar berlapis dari kedua tribun ${stadium}; setiap perebutan bola di garis tengah disambut reaksi instan penonton.`
            : pickUniqueIconicCommentary({
                category: 'SUPPORTER_PULSE',
                vars: {
                  team: team.name,
                  opponent: opp.name,
                  stadium,
                  minute: m,
                },
                usedKeys: usedCommentaryKeys,
              }),
          isHighlight: false,
        });
      } else {
        weatherShownCount += 1;
        const weatherLine = pickFresh(
          `wx_${pitchAndWeather.weather}`,
          weatherSpecificPool[pitchAndWeather.weather]
        );
        const lateCrampNote =
          m >= 76 && pitchAndWeather.weather === 'HUMID_WARM'
            ? ` Tim medis tampak bersiap di sisi lapangan mengantisipasi kram otot di menit akhir.`
            : '';
        rawItems.push({
          minute: m,
          priority: 9,
          eventType: 'ATMOSPHERE',
          teamId: team.id,
          badge: 'KONDISI LAPANGAN',
          headline: `${pitchAndWeather.weatherLabel} · ${pitchAndWeather.pitchConditionLabel}`,
          baseCommentary: `${weatherLine}${lateCrampNote}`,
          isHighlight: false,
        });
      }
    }
  }

  if (params.tacticalShifts && params.tacticalShifts.length > 0) {
    for (const shift of params.tacticalShifts) {
      const shiftSide = shift.side ?? (shift.teamId === home.id ? 'HOME' : 'AWAY');
      const shiftTeam = shiftSide === 'HOME' ? home : away;
      rawItems.push({
        minute: shift.minute,
        priority: 4,
        eventType: 'TACTICAL_SHIFT',
        teamId: shift.teamId ?? shiftTeam.id,
        badge: shift.detailBadge ?? 'PERUBAHAN TAKTIK',
        headline:
          shift.headline ??
          `Perubahan Skema ${shiftTeam.name}: ${shift.newFormation ?? shiftTeam.formation.id}`,
        baseCommentary:
          shift.narrative ??
          `Staf pelatih ${shiftTeam.name} mengubah susunan menjadi ${shift.newFormation ?? shiftTeam.formation.id} dengan gaya ${shift.newPhilosophy ?? shiftTeam.strategy.name}.`,
        isHighlight: true,
        newFormation: shift.newFormation,
        newPhilosophy: shift.newPhilosophy,
        animationCue: shift.animationCue ?? {
          pattern: 'TACTICAL_REORG',
          zone: 'MIDFIELD_CIRCLE',
          isLoftedBall: false,
        },
      });
    }
  }

  rawItems.sort((a, b) => {
    if (a.minute !== b.minute) return a.minute - b.minute;
    return a.priority - b.priority;
  });

  const continuityState: CommentaryContinuityState = {
    activeHomeIds: new Set<string>(homeEvaluatedXI.map((s) => s.player.id)),
    activeAwayIds: new Set<string>(awayEvaluatedXI.map((s) => s.player.id)),
    subbedInRecord: {},
    yellowCardedPlayers: {},
    lastMajorThread: null,
  };
  const subbedInFollowUpDone = new Set<string>();
  const threadFollowUpDoneMinutes = new Set<number>();

  const liveEntries: LiveCommentaryEntry[] = [];
  let runningHome = 0;
  let runningAway = 0;
  let lastRoughMinute = -99;
  const sentOffTeamIds = new Set<string>();
  const sentOffPlayerNames = new Set<string>();
  const missedCountByTeam: Record<string, number> = {
    [home.id]: 0,
    [away.id]: 0,
  };

  const userSideForMomentum: 'HOME' | 'AWAY' = away.isGamer && !home.isGamer ? 'AWAY' : 'HOME';
  const momentumTeamName = userSideForMomentum === 'HOME' ? home.name : away.name;
  const momentumOpponentName = userSideForMomentum === 'HOME' ? away.name : home.name;
  const userSupporterMoodForMomentum =
    userSideForMomentum === 'HOME' ? home.supporterMood : away.supporterMood;
  const activeBroadcastRivalryMod = home.rivalryModifiers?.hasRivalry
    ? home.rivalryModifiers
    : away.rivalryModifiers?.hasRivalry
      ? away.rivalryModifiers
      : undefined;
  const initialMomentumState = createInitialMatchMomentumState(
    userSupporterMoodForMomentum ??
      supporterImpact.effectiveMatchdayAtmosphere ??
      70
  );
  if (activeBroadcastRivalryMod && activeBroadcastRivalryMod.stadiumEnergyBoost > 0) {
    initialMomentumState.stadiumEnergy = clamp(
      initialMomentumState.stadiumEnergy + activeBroadcastRivalryMod.stadiumEnergyBoost,
      0,
      100
    );
  }
  let liveMomentumState = initialMomentumState;
  let matchDisciplineState = createInitialInMatchDisciplineState();
  const forceInjurySubMinutes: number[] = [];
  let hadVarControversyInMatch = false;
  const varIncidentMinutes: number[] = [];
  const coolingBreaks: CoolingBreakRecord[] = [];
  const needsCoolingBreak =
    params.pitchAndWeather?.weather === 'HUMID_WARM' ||
    (events.filter((e) => e.type === 'YELLOW_CARD').length >= 4 &&
      Boolean(rivalry.isRivalry));
  if (needsCoolingBreak) {
    const breakReason =
      params.pitchAndWeather?.weather === 'HUMID_WARM'
        ? 'Suhu panas & kelembapan tinggi (Protokol FIFA Cooling Break)'
        : 'Intensitas laga tinggi & suhu lapangan meningkat';
    coolingBreaks.push(
      {
        minute: 30,
        reason: breakReason,
        staminaRecoveryPct: 4,
        addedStoppageSeconds: 60,
      },
      {
        minute: 75,
        reason: breakReason,
        staminaRecoveryPct: 4,
        addedStoppageSeconds: 60,
      }
    );
  }

  const toDisciplinePlayerStub = (
    pid: string | undefined,
    pname: string | undefined,
    side: 'HOME' | 'AWAY' | 'NEUTRAL'
  ): DynastyPlayerEntity => {
    const pool = side === 'AWAY' ? awayEvaluatedXI : homeEvaluatedXI;
    const slot = pool.find((s) => s.player.id === pid);
    const p = slot?.player;
    return {
      id: p?.id ?? pid ?? `unk_${pname ?? 'player'}`,
      name: p?.name ?? pname ?? 'Pemain',
      age: p?.age ?? 25,
      shirtNumber: 10,
      primaryPosition: (p?.primaryPos ?? 'CM') as TacticalPosition,
      secondaryPositions: [],
      attributes: {
        pace: 72,
        shooting: 70,
        passing: 72,
        dribbling: 72,
        defending: 68,
        physical: 74,
        vision: 70,
        heading: 68,
        goalkeeping: 15,
      },
      overall: p?.baseOvr ?? 75,
      potential: p?.baseOvr ?? 78,
      stamina: p?.stamina ?? 68,
      injuryMatchesRemaining: p?.injuryMatchesRemaining ?? 0,
      yellowCardsAccumulated: p?.yellowCardsAccumulated ?? 0,
      yellowCardsSeason: p?.yellowCardsAccumulated ?? 0,
      redCardsSeason: 0,
      suspendedMatchesRemaining: p?.suspendedMatchesRemaining ?? 0,
      suspensionMatchesRemaining: p?.suspendedMatchesRemaining ?? 0,
      seasonStats: {
        appearances: 0,
        goals: 0,
        assists: 0,
        cleanSheets: 0,
        averageRating: 6.5,
      },
      contract: {} as PlayerContract,
    };
  };

  const kickoffGen = generateLiveCommentaryEvent({
    minute: 1,
    eventType: 'KICKOFF_HALFTIME_FULLTIME',
    isUserTeamAction: true,
    teamName: momentumTeamName,
    opponentName: momentumOpponentName,
    primaryPlayerName:
      (userSideForMomentum === 'HOME'
        ? homeEvaluatedXI[0]?.player.name
        : awayEvaluatedXI[0]?.player.name) ?? momentumTeamName,
    scoreText: '0-0',
    momentumState: liveMomentumState,
    preferredTemplateIds: ['CMT_091', 'CMT_092'],
  });
  liveMomentumState = kickoffGen.nextMomentumState;

  // Kickoff
  liveEntries.push({
    id: 'evt_1_0_KICKOFF',
    minute: 1,
    periodLabel: 'BABAK PERTAMA',
    eventType: 'KICKOFF',
    badge: 'KICKOFF',
    headline: auditAndVerifyDisplayCopy({
      text: `Peluit Pertama di ${stadium}!`,
      userGoals: 0,
      opponentGoals: 0,
    }),
    commentary: auditAndVerifyDisplayCopy({
      text: `${
        rivalryImpact.isHighCardWarzone
          ? `${rivalry.rivalryName} resmi dimulai di ${stadium} dengan tensi tinggi sejak detik pertama di bawah pengawasan ketat wasit.`
          : rivalry.isRivalry
            ? `${rivalry.rivalryName} resmi dimulai di ${stadium}! Kedua kubu langsung berusaha mengendalikan ritme awal pertandingan.`
            : `Pertandingan resmi bergulir di ${stadium} antara ${home.name} dan ${away.name}.`
      } Kondisi cuaca malam ini: ${pitchAndWeather.weatherLabel} dengan ${pitchAndWeather.pitchConditionLabel.toLowerCase()}.`,
      userGoals: 0,
      opponentGoals: 0,
    }),
    runningHomeGoals: 0,
    runningAwayGoals: 0,
    isHighlight: false,
    voiceEmotion: 'CALM_FLOW',
    voiceCueEn: auditAndVerifyDisplayCopy({ text: kickoffGen.line.text }),
    expressiveCommentaryEn: auditAndVerifyDisplayCopy({
      text: kickoffGen.line.text,
    }),
    consequenceNote: kickoffGen.line.consequenceNote,
    commentaryTemplateId: kickoffGen.line.templateId,
    commentaryIntensity: kickoffGen.line.intensity,
    momentumDelta: kickoffGen.line.effect.momentumDelta,
    liveMomentumSnapshot: {
      userMomentum: liveMomentumState.userMomentum,
      stadiumEnergy: liveMomentumState.stadiumEnergy,
      opponentComposure: liveMomentumState.opponentComposure,
    },
  });

  const firstHalfItems = rawItems.filter((it) => it.minute <= 45);
  const secondHalfItems = rawItems.filter((it) => it.minute > 45);

  const pushRawItem = (it: RawBroadcastItem) => {
    const contextAddons: string[] = [];
    const itSide: 'HOME' | 'AWAY' = it.teamId === away.id ? 'AWAY' : 'HOME';
    const activeSet =
      itSide === 'HOME'
        ? continuityState.activeHomeIds
        : continuityState.activeAwayIds;

    // 1. Validasi & update status aktif pemain saat pergantian
    if (it.eventType === 'SUBSTITUTION' && it.teamId) {
      if (it.subOutPlayerId) {
        activeSet.delete(it.subOutPlayerId);
      }
      if (it.playerId) {
        activeSet.add(it.playerId);
        continuityState.subbedInRecord[it.playerId] = {
          minute: it.minute,
          replacedName: it.subOutPlayerName ?? 'rekan setimnya',
          reason: it.subReason ?? 'TACTICAL',
          side: itSide,
        };
      }
    }

    // 2. Kontinuitas tindak lanjut pemain pengganti (3-7 menit setelah masuk)
    if (
      it.eventType === 'TACTICAL_NOTE' ||
      it.eventType === 'ATMOSPHERE' ||
      it.eventType === 'INTERCEPT' ||
      it.eventType === 'CLEARANCE'
    ) {
      for (const [subId, info] of Object.entries(continuityState.subbedInRecord)) {
        if (subbedInFollowUpDone.has(subId)) continue;
        const delta = it.minute - info.minute;
        if (delta >= 3 && delta <= 7) {
          const teamSet =
            info.side === 'HOME'
              ? continuityState.activeHomeIds
              : continuityState.activeAwayIds;
          if (!teamSet.has(subId)) continue;
          const teamObj = info.side === 'HOME' ? home : away;
          const subName =
            (info.side === 'HOME' ? homeParticipants : awayParticipants)?.find(
              (p) => p.player.id === subId
            )?.player.name ??
            substitutions.find((s) => s.playerInId === subId)?.playerInName ??
            'pemain pengganti';
          subbedInFollowUpDone.add(subId);
          contextAddons.push(
            `Baru ${delta} menit masuk menggantikan ${info.replacedName}, ${subName} langsung memberi energi baru dalam pergerakan ${teamObj.name}.`
          );
          break;
        }
      }
    }

    // 3. Benang merah antar-momen (lastMajorThread)
    const thread = continuityState.lastMajorThread;
    if (
      thread &&
      !threadFollowUpDoneMinutes.has(thread.minute) &&
      it.eventType !== 'GOAL' &&
      it.eventType !== 'PITCH_BRAWL' &&
      it.eventType !== 'CARD'
    ) {
      const gap = it.minute - thread.minute;
      const threadTeam = thread.side === 'HOME' ? home : away;
      const threadOpp = thread.side === 'HOME' ? away : home;
      if (
        (thread.type === 'BIG_CHANCE_MISSED' || thread.type === 'WOODWORK') &&
        gap >= 1 &&
        gap <= 4
      ) {
        threadFollowUpDoneMinutes.add(thread.minute);
        contextAddons.push(
          thread.type === 'WOODWORK'
            ? `Lolos dari ancaman setelah bola membentur tiang tadi, ${threadOpp.name} kini merapatkan barisan belakang mereka.`
            : `Kegagalan peluang emas ${thread.playerName ?? 'penyerang'} tadi tampaknya membuat tempo ${threadTeam.name} sedikit terburu-buru.`
        );
      } else if (thread.type === 'GOAL' && gap >= 2 && gap <= 4) {
        threadFollowUpDoneMinutes.add(thread.minute);
        contextAddons.push(
          `Di pinggir lapangan, ${threadOpp.coach.name} langsung memberi isyarat penyesuaian posisi kepada anak asuhnya menyusul gol ${threadTeam.name} baru-baru ini.`
        );
      } else if (thread.type === 'BLUNDER' && gap >= 1 && gap <= 6) {
        if (!thread.playerName || !sentOffPlayerNames.has(thread.playerName)) {
          threadFollowUpDoneMinutes.add(thread.minute);
          contextAddons.push(
            `Sorotan kamera sempat kembali tertuju pada ${thread.playerName ?? 'pemain tersebut'} untuk melihat ketenangan mentalnya usai blunder sebelumnya.`
          );
        }
      }
    }

    const preEventUserGoals =
      userSideForMomentum === 'HOME' ? runningHome : runningAway;
    const preEventOpponentGoals =
      userSideForMomentum === 'HOME' ? runningAway : runningHome;

    if (it.eventType === 'GOAL' && it.scoringTeamId) {
      if (it.scoringTeamId === home.id) {
        runningHome += 1;
      } else {
        runningAway += 1;
      }
      contextAddons.push(
        `Papan skor di menit ke-${it.minute} kini menunjukkan ${home.name} ${runningHome}-${runningAway} ${away.name}!`
      );
      if (sentOffTeamIds.size > 0) {
        const disadvantagedId =
          it.scoringTeamId === home.id ? away.id : home.id;
        if (sentOffTeamIds.has(disadvantagedId)) {
          contextAddons.push(
            'Keunggulan jumlah pemain benar-benar dimanfaatkan untuk membongkar celah yang terbuka!'
          );
        } else {
          contextAddons.push(
            'Meski bermain dengan sepuluh pemain, mereka tetap sanggup memaksimalkan celah untuk mencetak gol!'
          );
        }
      }
    }

    // Track consecutive rough fouls/cards
    if (
      it.eventType === 'HARD_TACKLE' ||
      it.eventType === 'CARD' ||
      it.eventType === 'PITCH_BRAWL'
    ) {
      if (it.minute - lastRoughMinute <= 11 && lastRoughMinute >= 0) {
        contextAddons.push(
          'Tensi duel fisik meningkat — pelanggaran keras terjadi beruntun dalam beberapa menit terakhir.'
        );
      }
      lastRoughMinute = it.minute;
    }

    // 4. Kontinuitas kartu kuning (yellowCardedPlayers)
    if (
      it.playerId &&
      (it.eventType === 'HARD_TACKLE' || it.eventType === 'CARD') &&
      continuityState.yellowCardedPlayers[it.playerId]
    ) {
      const bookedInfo = continuityState.yellowCardedPlayers[it.playerId];
      if (it.eventType === 'HARD_TACKLE') {
        contextAddons.push(
          `${bookedInfo.name} wajib ekstra hati-hati karena ia sudah bermain dalam bayang-bayang kartu kuning sejak menit ke-${bookedInfo.minute}!`
        );
      }
    }

    if (it.isCardType === 'YELLOW' && it.playerId) {
      continuityState.yellowCardedPlayers[it.playerId] = {
        minute: it.minute,
        name: it.playerName ?? 'pemain tersebut',
      };
    }
    if (
      (it.isCardType === 'RED' || it.isCardType === 'SECOND_YELLOW') &&
      it.teamId
    ) {
      sentOffTeamIds.add(it.teamId);
      if (it.playerName) {
        sentOffPlayerNames.add(it.playerName);
      }
      if (it.playerId) {
        activeSet.delete(it.playerId);
      }
      contextAddons.push(
        'Tempo pertandingan berubah total mulai momen ini dengan ruang yang makin terbuka lebar.'
      );
    }

    // Track wasted dominance frustration
    if (it.eventType === 'BIG_CHANCE_MISSED' && it.teamId) {
      missedCountByTeam[it.teamId] = (missedCountByTeam[it.teamId] ?? 0) + 1;
      const isHomeTeam = it.teamId === home.id;
      const teamPoss = isHomeTeam
        ? matchStats.home.possession
        : matchStats.away.possession;
      const isLeading = isHomeTeam
        ? runningHome > runningAway
        : runningAway > runningHome;
      if (teamPoss > 58 && missedCountByTeam[it.teamId] >= 2 && !isLeading) {
        contextAddons.push(
          `Rasa frustrasi mulai terasa! Meski menguasai ${teamPoss}% bola, peluang yang terbuang membuat skor masih ${runningHome}-${runningAway}.`
        );
      }
    }

    // Tempo shift awareness for post-red-card big chances/saves
    if (
      sentOffTeamIds.size > 0 &&
      (it.eventType === 'GREAT_SAVE' || it.eventType === 'WOODWORK') &&
      it.teamId
    ) {
      const oppId = it.teamId === home.id ? away.id : home.id;
      if (it.eventType === 'GREAT_SAVE' && sentOffTeamIds.has(it.teamId)) {
        contextAddons.push(
          'Bermain dengan sepuluh orang memaksa penjaga gawang bekerja ekstra keras menahan gempuran.'
        );
      } else if (it.eventType === 'WOODWORK' && sentOffTeamIds.has(oppId)) {
        contextAddons.push(
          'Gelombang tekanan terhadap sepuluh pemain lawan makin intens.'
        );
      }
    }

    // Update lastMajorThread for continuity in subsequent entries
    if (
      it.eventType === 'GOAL' ||
      it.eventType === 'BIG_CHANCE_MISSED' ||
      it.eventType === 'WOODWORK' ||
      it.eventType === 'BLUNDER'
    ) {
      continuityState.lastMajorThread = {
        minute: it.minute,
        type: it.eventType,
        side: itSide,
        playerName: it.playerName,
        keeperName: itSide === 'HOME' ? awayKeeperName : homeKeeperName,
      };
    }

    const fullCommentary =
      contextAddons.length > 0
        ? `${it.baseCommentary} ${contextAddons.join(' ')}`
        : it.baseCommentary;

    const resolvedTeamSide: 'HOME' | 'AWAY' | 'NEUTRAL' = it.teamId
      ? it.teamId === home.id
        ? 'HOME'
        : it.teamId === away.id
          ? 'AWAY'
          : 'NEUTRAL'
      : 'NEUTRAL';

    // Generate dramatic English voice cue while keeping on-screen text 100% Indonesian
    let voiceCueEn: string | undefined;
    let voiceEmotion: CommentaryVoiceEmotion | undefined;
    const isSaveEvent = it.eventType === 'GREAT_SAVE';
    const defendingClub = isSaveEvent
      ? resolvedTeamSide === 'AWAY'
        ? away
        : home
      : resolvedTeamSide === 'AWAY'
        ? home
        : away;
    const attackingClub = isSaveEvent
      ? resolvedTeamSide === 'AWAY'
        ? home
        : away
      : resolvedTeamSide === 'AWAY'
        ? away
        : home;
    const teamNameForVoice =
      resolvedTeamSide === 'HOME'
        ? home.name
        : resolvedTeamSide === 'AWAY'
          ? away.name
          : home.name;
    const textLowerForVoice = `${it.headline} ${it.baseCommentary}`.toLowerCase();
    const isSetPieceCue =
      Boolean(it.isPenalty) ||
      it.goalType === 'FREE_KICK_DIRECT' ||
      textLowerForVoice.includes('pojok') ||
      textLowerForVoice.includes('sudut') ||
      textLowerForVoice.includes('corner') ||
      textLowerForVoice.includes('tendangan bebas') ||
      textLowerForVoice.includes('bola mati') ||
      textLowerForVoice.includes('penalti');
    const activePhilForCue = attackingClub.strategy.name;
    const sideForActiveRoster: 'HOME' | 'AWAY' =
      attackingClub.id === away.id ? 'AWAY' : 'HOME';
    const activeRosterAtMin = getActiveRosterAtMinute(
      sideForActiveRoster,
      it.minute
    );
    const activeActorsForCue: RichActorRef[] =
      activeRosterAtMin.length > 0
        ? activeRosterAtMin.map((s) => ({
            id: s.player.id,
            name: s.player.name,
            primaryPos: s.assignedPos ?? s.player.primaryPos,
            secondaryPos: s.player.secondaryPos,
            baseOvr: s.player.baseOvr,
            age: s.player.age,
          }))
        : sideForActiveRoster === 'AWAY'
          ? awayActiveActors
          : homeActiveActors;
    const defendingSideForRoster: 'HOME' | 'AWAY' =
      defendingClub.id === away.id ? 'AWAY' : 'HOME';
    const defendingRosterAtMin = getActiveRosterAtMinute(
      defendingSideForRoster,
      it.minute
    );
    const resolveActor = (
      id?: string,
      name?: string,
      preferSide?: 'HOME' | 'AWAY'
    ): RichActorRef | undefined => {
      if (id) {
        const pool =
          preferSide === 'AWAY'
            ? getActiveRosterAtMinute('AWAY', it.minute)
            : preferSide === 'HOME'
              ? getActiveRosterAtMinute('HOME', it.minute)
              : [...activeRosterAtMin, ...defendingRosterAtMin];
        const liveSlot = pool.find((s) => s.player.id === id);
        if (liveSlot) {
          return {
            id: liveSlot.player.id,
            name: liveSlot.player.name,
            primaryPos: liveSlot.assignedPos ?? liveSlot.player.primaryPos,
            secondaryPos: liveSlot.player.secondaryPos,
            baseOvr: liveSlot.player.baseOvr,
            age: liveSlot.player.age,
          };
        }
        if (richActorById.has(id)) return richActorById.get(id);
      }
      if (name) return { id, name };
      return undefined;
    };

    let richCommentaryOverride: string | undefined;
    let animationCue: MatchAnimationCue | undefined = it.animationCue;

    if (it.eventType === 'KICKOFF') {
      voiceEmotion = 'CALM_FLOW';
      voiceCueEn = `And we are underway! ${home.name} against ${away.name} kicks off!`;
    } else if (it.eventType === 'GOAL') {
      voiceEmotion = 'EXCITED_GOAL';
      const scorerSide: 'HOME' | 'AWAY' = it.isOwnGoal
        ? defendingSideForRoster
        : sideForActiveRoster;
      const scorer = it.playerName ?? 'the striker';
      const scorerRef = resolveActor(it.playerId, it.playerName, scorerSide) ?? {
        name: scorer,
      };
      const assisterRef = resolveActor(
        it.secondaryPlayerId,
        it.secondaryPlayerName,
        sideForActiveRoster
      );
      if (!it.isOwnGoal) {
        const rich = buildRichGoalAndActionCommentary({
          kind: isSetPieceCue ? 'GOAL_SET_PIECE' : 'GOAL_OPEN_PLAY',
          scorer: scorerRef,
          assister: assisterRef,
          philosophy: activePhilForCue,
          goalType: it.goalType,
          activeTeamPlayers: activeActorsForCue,
        });
        animationCue = rich.animationCue;
        richCommentaryOverride = rich.commentaryText;
      } else {
        animationCue = {
          pattern: 'MIDFIELD_BUILDUP',
          actorPlayerId: scorerRef.id,
          actorPlayerName: scorerRef.name,
          ...(scorerRef.primaryPos ? { actorPosition: scorerRef.primaryPos } : {}),
          zone: 'CENTER_BOX',
          isLoftedBall: false,
        };
      }
      const isEqualizerNow = runningHome === runningAway;
      const isLeadFlipNow =
        (resolvedTeamSide === 'HOME' && runningHome - runningAway === 1) ||
        (resolvedTeamSide === 'AWAY' && runningAway - runningHome === 1);
      const isLateOrDerbyGoal =
        it.minute >= 80 ||
        isEqualizerNow ||
        isLeadFlipNow ||
        Boolean(rivalry.isRivalry);
      const assisterName = assisterRef?.name;

      if (isLateOrDerbyGoal && !isSetPieceCue) {
        const dramaticLateCries = [
          `Into the dying embers of this contest... space opens up for ${scorer}— || GOOOAAALLL!! UNBELIEVABLE DRAMA!! || ${scorer} has erupted the stadium for ${attackingClub.name}!`,
          `A moment of pure magic when it matters most... ${scorer} pulls the trigger— || IT IS IN THE NET!! PANDEMONIUM!! || Composure of ice from ${scorer} for ${attackingClub.name}!`,
        ];
        voiceCueEn = dramaticLateCries[liveEntries.length % dramaticLateCries.length];
      } else if (isSetPieceCue || animationCue?.pattern === 'WING_CROSS_HEADER') {
        voiceCueEn = `Whipped into the danger zone... ${scorer} rises above everyone— || GOOOAAALLL!! POWERFUL HEADER!! || Towering dominance in the air for ${attackingClub.name}!`;
      } else {
        const openPlayCries = [
          `${assisterName ? `${assisterName} threads the needle... ` : ''}${scorer} bursts clear— || GOOOAAALLL!! WHAT A SENSATIONAL FINISH!! || Unstoppable strike for ${attackingClub.name}!`,
          `${scorer} dances past the challenge... lining up the shot— || OH, BRILLIANT!! IT'S IN!! || Clinical, ruthless, and utterly sublime from ${scorer}!`,
        ];
        voiceCueEn = openPlayCries[liveEntries.length % openPlayCries.length];
      }
    } else if (it.eventType === 'GREAT_SAVE') {
      voiceEmotion = 'DRAMATIC_SAVE';
      const defendingGkSlot =
        defendingRosterAtMin.find((s) => s.assignedPos === 'GK') ??
        (defendingClub.id === home.id ? homeKeeperSlot : awayKeeperSlot);
      const gkName = it.playerName ?? defendingGkSlot?.player.name ?? (defendingClub.id === home.id ? homeKeeperName : awayKeeperName);
      const gkId = it.playerId ?? defendingGkSlot?.player.id;
      const shooterFallback =
        selectActorByRole(
          activeRosterAtMin,
          ['ST', 'CF', 'LW', 'RW', 'CAM', 'CM']
        ) ?? undefined;
      const shooter =
        it.secondaryPlayerName ?? shooterFallback?.player.name ?? 'the attacker';
      const shooterId = it.secondaryPlayerId ?? shooterFallback?.player.id;
      const rich = buildRichGoalAndActionCommentary({
        kind: 'BIG_CHANCE_SAVED',
        shooter: resolveActor(shooterId, shooter, sideForActiveRoster) ?? {
          name: shooter,
        },
        opponentGk: resolveActor(gkId, gkName, defendingSideForRoster) ?? {
          id: gkId,
          name: gkName,
          primaryPos: 'GK',
        },
      });
      animationCue = rich.animationCue;
      voiceCueEn = `${shooter} unleashes a thunderbolt toward the top corner— || OH, WHAT A SAVE!! INCREDIBLE REFLEXES!! || ${gkName} flies across his line to keep ${defendingClub.name} alive!`;
    } else if (it.eventType === 'CARD') {
      voiceEmotion = 'URGENT_CARD';
      const offender = it.playerName ?? 'the player';
      const isSecondYellow = it.isCardType === 'SECOND_YELLOW';
      const isRed = it.isCardType === 'RED' || isSecondYellow;
      const offenderSide: 'HOME' | 'AWAY' =
        it.teamId === away.id ? 'AWAY' : 'HOME';
      const victimSide: 'HOME' | 'AWAY' = offenderSide === 'HOME' ? 'AWAY' : 'HOME';
      const rich = buildRichGoalAndActionCommentary({
        kind: isRed ? 'RED_CARD' : 'YELLOW_CARD',
        offender: resolveActor(it.playerId, offender, offenderSide) ?? {
          name: offender,
        },
        victim: resolveActor(
          it.secondaryPlayerId,
          it.secondaryPlayerName,
          victimSide
        ),
      });
      animationCue = rich.animationCue;
      if (isSecondYellow) {
        voiceCueEn = `Another mistimed challenge from ${offender}... || SECOND YELLOW — AND IT'S RED!! || ${offender} is sent off and ${teamNameForVoice} are down a man!`;
      } else if (isRed) {
        voiceCueEn = `Oh, that's a reckless, lunging challenge from ${offender}... || HOLD EVERYTHING — IT'S A STRAIGHT RED CARD!! || ${offender} is marching off! A massive turning point in this match!`;
      } else {
        voiceCueEn = `Late challenge in midfield... || Yellow card shown to ${offender}. || He will have to walk a tightrope for the rest of this match.`;
      }
    } else if (it.eventType === 'TACTICAL_SHIFT') {
      voiceEmotion = 'ANALYTICAL_TACTICS';
      const newForm = it.newFormation
        ? formatFormationDisplay(it.newFormation)
        : 'new';
      animationCue =
        animationCue ??
        buildRichGoalAndActionCommentary({ kind: 'TACTICAL_SHIFT' }).animationCue;
      voiceCueEn = `Big decision from the touchline now... || ${teamNameForVoice} are switching to a ${newForm} shape. || Let's see if this tactical gamble shifts the momentum.`;
    } else if (it.eventType === 'SUBSTITUTION') {
      voiceEmotion = 'ANALYTICAL_TACTICS';
      const inPlayer = it.playerName ?? 'a fresh pair of legs';
      const outPlayer = it.subOutPlayerName ?? 'his teammate';
      const subSide: 'HOME' | 'AWAY' = it.teamId === away.id ? 'AWAY' : 'HOME';
      const rich = buildRichGoalAndActionCommentary({
        kind: it.subReason === 'INJURY' ? 'INJURY_SUB' : 'TACTICAL_SUB',
        outPlayer: resolveActor(it.subOutPlayerId, outPlayer) ?? {
          id: it.subOutPlayerId,
          name: outPlayer,
        },
        inPlayer: resolveActor(it.playerId, inPlayer, subSide) ?? {
          id: it.playerId,
          name: inPlayer,
        },
      });
      animationCue = rich.animationCue;
      voiceCueEn = `Substitution for ${teamNameForVoice}. ${inPlayer} comes on to replace ${outPlayer}.`;
    } else if (it.eventType === 'HALFTIME') {
      voiceEmotion = 'CALM_FLOW';
      voiceCueEn = `Half-time whistle blows. Score is ${runningHome} to ${runningAway}.`;
    } else if (it.eventType === 'FULLTIME') {
      voiceEmotion = 'EXCITED_GOAL';
      voiceCueEn = `Seconds remaining... the referee looks at his watch— || FULL-TIME!! IT IS ALL OVER!! || Final score: ${home.name} ${runningHome}, ${away.name} ${runningAway}!`;
    } else {
      if (!animationCue) {
        animationCue = buildRichGoalAndActionCommentary({
          kind: 'FLOW',
          philosophy: activePhilForCue,
          activeTeamPlayers: activeActorsForCue,
        }).animationCue;
      }
      voiceEmotion = 'CALM_FLOW';
      const flowCues = [
        `${teamNameForVoice} probing patiently around the box... looking for that killer pass...`,
        `End-to-end intensity now! Neither side willing to back down!`,
        `Sharp midfield battle right here... tempo rising with every touch...`,
        `${teamNameForVoice} shifting the ball quickly across the pitch, searching for an opening...`,
      ];
      voiceCueEn = flowCues[liveEntries.length % flowCues.length];
    }

    const finalCommentaryText = richCommentaryOverride
      ? contextAddons.length > 0
        ? `${richCommentaryOverride} ${contextAddons.join(' ')}`
        : richCommentaryOverride
      : fullCommentary;

    let cmtEventType: MatchCommentaryEventType = 'MIDFIELD_CONTROL';
    let cmtPreferred: string[] | undefined;
    let cmtIsUserAction = resolvedTeamSide === userSideForMomentum;
    const cmtActor =
      it.playerName ??
      (resolvedTeamSide === 'AWAY' ? away.name : home.name);
    const cmtSecondary = it.secondaryPlayerName;

    if (it.eventType === 'GOAL') {
      cmtEventType = isSetPieceCue ? 'GOAL_SET_PIECE' : 'GOAL_OPEN_PLAY';
      if (it.isOwnGoal) {
        cmtIsUserAction = resolvedTeamSide !== userSideForMomentum;
      }
    } else if (it.eventType === 'GREAT_SAVE' || it.eventType === 'GK_SWEEPER_RUSH') {
      cmtEventType = 'KEEPER_SAVE';
      if (it.eventType === 'GREAT_SAVE') {
        cmtIsUserAction = resolvedTeamSide !== userSideForMomentum;
      }
    } else if (it.eventType === 'BIG_CHANCE_MISSED' || it.eventType === 'WOODWORK') {
      cmtEventType = 'BIG_CHANCE_MISSED';
      if (it.eventType === 'WOODWORK') {
        cmtPreferred = ['CMT_022', 'CMT_026'];
      }
    } else if (it.eventType === 'CARD' || it.eventType === 'PITCH_BRAWL') {
      cmtEventType = 'FOUL_CARD_VAR';
      if (it.eventType === 'CARD' && (it.isCardType === 'RED' || it.isCardType === 'SECOND_YELLOW')) {
        cmtPreferred = ['CMT_084'];
      }
    } else if (it.eventType === 'BLUNDER') {
      cmtEventType = 'PRESSING_TURNOVER';
      cmtPreferred = ['CMT_079'];
    } else if (
      it.eventType === 'INTERCEPT' ||
      it.eventType === 'CLEARANCE' ||
      it.eventType === 'SHOT_BLOCKED' ||
      it.eventType === 'INJURY'
    ) {
      cmtEventType = 'DEFENSIVE_INTERVENTION';
    } else if (it.eventType === 'HARD_TACKLE') {
      cmtEventType = 'PRESSING_TURNOVER';
    } else if (it.eventType === 'SUBSTITUTION') {
      cmtEventType = 'PRESSING_TURNOVER';
      cmtPreferred = ['CMT_078'];
    } else if (it.eventType === 'TACTICAL_SHIFT') {
      cmtEventType = 'KICKOFF_HALFTIME_FULLTIME';
      cmtPreferred = ['CMT_095'];
    } else if (it.eventType === 'TACTICAL_NOTE' || it.eventType === 'ATMOSPHERE') {
      const tagUp = `${it.badge} ${it.headline}`.toUpperCase();
      if (tagUp.includes('SAYAP') || tagUp.includes('DRIBEL')) {
        cmtEventType = 'DRIBBLE_WING_PLAY';
      } else if (tagUp.includes('PRESS') || tagUp.includes('INTENS')) {
        cmtEventType = 'PRESSING_TURNOVER';
      } else {
        cmtEventType = 'MIDFIELD_CONTROL';
      }
    }

    // Sisipkan tinjauan VAR dramatis untuk gol tipis, gol dianulir (offside/foul/handball), & kartu merah serius
    const shouldCheckGoalVar =
      it.eventType === 'GOAL' &&
      !it.isOwnGoal &&
      it.minute >= 14 &&
      (it.minute + liveEntries.length) % 7 === 0;
    const shouldCheckDisallowedGoalVar =
      !hadVarControversyInMatch &&
      (it.eventType === 'BIG_CHANCE_MISSED' || it.eventType === 'WOODWORK') &&
      it.minute >= 18 &&
      it.minute <= 88 &&
      (it.minute + liveEntries.length) % 5 === 0;
    const shouldCheckSeriousFoulVar =
      it.eventType === 'CARD' && it.isCardType === 'RED';

    let generatedLineText = '';
    let generatedTemplateId: string | undefined;
    let generatedIntensity: CommentaryIntensity | undefined;
    let preBuiltVarCheckTicker: string | null = null;
    let preBuiltVarVerdictTicker: string | null = null;
    let preBuiltVarHeadline: string | null = null;

    if (it.eventType === 'GOAL') {
      const varGoalRes = resolveGoalAttemptWithVarSync({
        minute: it.minute,
        isUserTeamGoal: cmtIsUserAction,
        goalEventType: isSetPieceCue ? 'GOAL_SET_PIECE' : 'GOAL_OPEN_PLAY',
        userTeamName: momentumTeamName,
        opponentTeamName: momentumOpponentName,
        scorerName: cmtActor,
        assisterName: cmtSecondary,
        currentUserGoals: preEventUserGoals,
        currentOpponentGoals: preEventOpponentGoals,
        momentumState: liveMomentumState,
        triggerVarCheck: shouldCheckGoalVar,
        varRandomRoll: shouldCheckGoalVar ? 0.85 : 1,
      });
      liveMomentumState = varGoalRes.finalMomentumState;
      generatedLineText = varGoalRes.tickerLines[0] ?? '';
      if (shouldCheckGoalVar && varGoalRes.hadVarCheck) {
        hadVarControversyInMatch = true;
        varIncidentMinutes.push(it.minute);
        preBuiltVarCheckTicker = varGoalRes.tickerLines[1] ?? '';
        preBuiltVarVerdictTicker = varGoalRes.tickerLines[2] ?? '';
        preBuiltVarHeadline = 'VAR / SAOT: Gol Sah & Disahkan Wasit';
      }
    } else if (shouldCheckDisallowedGoalVar) {
      hadVarControversyInMatch = true;
      varIncidentMinutes.push(it.minute);
      const disallowedRoll =
        ((it.minute * 17 + liveEntries.length * 13) % 68) / 100;
      const varDisallowedRes = resolveGoalAttemptWithVarSync({
        minute: it.minute,
        isUserTeamGoal: cmtIsUserAction,
        goalEventType: isSetPieceCue ? 'GOAL_SET_PIECE' : 'GOAL_OPEN_PLAY',
        userTeamName: momentumTeamName,
        opponentTeamName: momentumOpponentName,
        scorerName: cmtActor,
        assisterName: cmtSecondary,
        currentUserGoals: preEventUserGoals,
        currentOpponentGoals: preEventOpponentGoals,
        momentumState: liveMomentumState,
        triggerVarCheck: true,
        varRandomRoll: disallowedRoll,
      });
      liveMomentumState = varDisallowedRes.finalMomentumState;
      generatedLineText = varDisallowedRes.tickerLines[0] ?? '';
      preBuiltVarCheckTicker = varDisallowedRes.tickerLines[1] ?? '';
      preBuiltVarVerdictTicker = varDisallowedRes.tickerLines[2] ?? '';
      preBuiltVarHeadline =
        disallowedRoll < 0.34
          ? 'VAR / SAOT: Gol Dianulir (Offside)'
          : disallowedRoll < 0.56
            ? 'VAR: Gol Dianulir karena Pelanggaran'
            : 'VAR: Gol Dianulir karena Handball';
    } else {
      const gen = generateLiveCommentaryEvent({
        minute: it.minute,
        eventType: cmtEventType,
        isUserTeamAction: cmtIsUserAction,
        teamName: momentumTeamName,
        opponentName: momentumOpponentName,
        primaryPlayerName: cmtActor,
        secondaryPlayerName: cmtSecondary,
        scoreText: `${runningHome}-${runningAway}`,
        momentumState: liveMomentumState,
        preferredTemplateIds: cmtPreferred,
      });
      liveMomentumState = gen.nextMomentumState;
      generatedLineText = gen.line.text;
      generatedTemplateId = gen.line.templateId;
      generatedIntensity = gen.line.intensity;
    }

    const finalVoiceCueEn = auditAndVerifyDisplayCopy({
      text: sanitizeAndVerifyDisplayText(generatedLineText || voiceCueEn || ''),
      userGoals: runningHome,
      opponentGoals: runningAway,
    });

    const isUserSideEvent = resolvedTeamSide === userSideForMomentum;
    let entryForceImmediateSub = false;
    let disciplineTickerOverrideEn: string | undefined;

    if (it.eventType === 'INJURY') {
      const playerStub = toDisciplinePlayerStub(
        it.playerId,
        cmtActor,
        resolvedTeamSide
      );
      const injSeed =
        ((it.minute * 13 + liveEntries.length * 7 + playerStub.id.length) % 100) /
        10000;
      const injEval = evaluateInMatchInjuryIncident({
        minute: it.minute,
        player: playerStub,
        pressingIntensity: isUserSideEvent ? 76 : 68,
        isHardTackleContext: false,
        randomSeed: injSeed,
      });
      if (injEval.injured && injEval.injuryRecord) {
        if (isUserSideEvent) {
          matchDisciplineState = {
            ...matchDisciplineState,
            newInjuriesInMatch: [
              ...matchDisciplineState.newInjuriesInMatch,
              injEval.injuryRecord,
            ],
          };
          if (injEval.forceImmediateSub) {
            entryForceImmediateSub = true;
            forceInjurySubMinutes.push(it.minute);
          }
        }
        disciplineTickerOverrideEn = injEval.tickerText;
      }
    }

    if (it.eventType === 'CARD') {
      const playerStub = toDisciplinePlayerStub(
        it.playerId,
        cmtActor,
        resolvedTeamSide
      );
      const cardSeverity =
        it.isCardType === 'RED'
          ? 'SERIOUS_FOUL_PLAY'
          : it.isCardType === 'SECOND_YELLOW'
            ? 'RECKLESS'
            : 'TACTICAL';
      const cardEval = evaluateMatchCardIncident({
        minute: it.minute,
        player: playerStub,
        isUserTeam: isUserSideEvent,
        foulSeverity: cardSeverity,
        state: matchDisciplineState,
      });
      matchDisciplineState = cardEval.nextState;
      disciplineTickerOverrideEn = cardEval.tickerText;
    }

    if (preBuiltVarCheckTicker && preBuiltVarVerdictTicker && preBuiltVarHeadline) {
      liveEntries.push({
        id: `var_check_${it.minute}_${liveEntries.length}`,
        minute: it.minute,
        periodLabel: getPeriodLabel(it.minute),
        eventType: 'TACTICAL_NOTE',
        badge: 'TINJAUAN VAR',
        headline: auditAndVerifyDisplayCopy({
          text: `VAR Memeriksa Gol ${cmtActor}`,
          userGoals: runningHome,
          opponentGoals: runningAway,
        }),
        commentary: auditAndVerifyDisplayCopy({
          text: preBuiltVarCheckTicker,
          userGoals: runningHome,
          opponentGoals: runningAway,
        }),
        runningHomeGoals: runningHome,
        runningAwayGoals: runningAway,
        isHighlight: true,
        isVarEvent: true,
        teamSide: resolvedTeamSide,
        expressiveCommentaryEn: auditAndVerifyDisplayCopy({
          text: preBuiltVarCheckTicker,
          userGoals: runningHome,
          opponentGoals: runningAway,
        }),
      });
      liveEntries.push({
        id: `var_verdict_${it.minute}_${liveEntries.length}`,
        minute: it.minute,
        periodLabel: getPeriodLabel(it.minute),
        eventType: 'TACTICAL_NOTE',
        badge: 'KEPUTUSAN VAR',
        headline: auditAndVerifyDisplayCopy({
          text: preBuiltVarHeadline,
          userGoals: runningHome,
          opponentGoals: runningAway,
        }),
        commentary: auditAndVerifyDisplayCopy({
          text: preBuiltVarVerdictTicker,
          userGoals: runningHome,
          opponentGoals: runningAway,
        }),
        runningHomeGoals: runningHome,
        runningAwayGoals: runningAway,
        isHighlight: true,
        isVarEvent: true,
        isSaotOffside: preBuiltVarHeadline.includes('SAOT'),
        teamSide: resolvedTeamSide,
        expressiveCommentaryEn: auditAndVerifyDisplayCopy({
          text: preBuiltVarVerdictTicker,
          userGoals: runningHome,
          opponentGoals: runningAway,
        }),
      });
    } else if (shouldCheckSeriousFoulVar) {
      hadVarControversyInMatch = true;
      varIncidentMinutes.push(it.minute);
      const varRes = evaluateVarReviewIncident({
        minute: it.minute,
        incidentContext: 'SERIOUS_FOUL_CHECK',
        attackingTeamName:
          resolvedTeamSide === 'AWAY' ? away.name : home.name,
        scorerOrPlayerName: cmtActor,
        currentScoreText: `${runningHome}-${runningAway}`,
        randomRoll: 0.5,
      });
      const varHeadline = varRes.redCardIssued
        ? 'VAR: Kartu Ditingkatkan Menjadi Merah'
        : 'VAR: Pelanggaran Keras Terkonfirmasi';
      liveEntries.push({
        id: `var_check_${it.minute}_${liveEntries.length}`,
        minute: it.minute,
        periodLabel: getPeriodLabel(it.minute),
        eventType: 'TACTICAL_NOTE',
        badge: 'TINJAUAN VAR',
        headline: auditAndVerifyDisplayCopy({
          text: 'VAR Meninjau Pelanggaran Keras',
          userGoals: runningHome,
          opponentGoals: runningAway,
        }),
        commentary: auditAndVerifyDisplayCopy({
          text: varRes.checkTickerText,
          userGoals: runningHome,
          opponentGoals: runningAway,
        }),
        runningHomeGoals: runningHome,
        runningAwayGoals: runningAway,
        isHighlight: true,
        isVarEvent: true,
        teamSide: resolvedTeamSide,
        expressiveCommentaryEn: auditAndVerifyDisplayCopy({
          text: varRes.checkTickerText,
          userGoals: runningHome,
          opponentGoals: runningAway,
        }),
      });
      liveEntries.push({
        id: `var_verdict_${it.minute}_${liveEntries.length}`,
        minute: it.minute,
        periodLabel: getPeriodLabel(it.minute),
        eventType: 'TACTICAL_NOTE',
        badge: 'KEPUTUSAN VAR',
        headline: auditAndVerifyDisplayCopy({
          text: varHeadline,
          userGoals: runningHome,
          opponentGoals: runningAway,
        }),
        commentary: auditAndVerifyDisplayCopy({
          text: varRes.verdictTickerText,
          userGoals: runningHome,
          opponentGoals: runningAway,
        }),
        runningHomeGoals: runningHome,
        runningAwayGoals: runningAway,
        isHighlight: true,
        isVarEvent: true,
        teamSide: resolvedTeamSide,
        expressiveCommentaryEn: auditAndVerifyDisplayCopy({
          text: varRes.verdictTickerText,
          userGoals: runningHome,
          opponentGoals: runningAway,
        }),
      });
    }

    const sanitizedCommentary = auditAndVerifyDisplayCopy({
      text: sanitizeAndVerifyDisplayText(finalCommentaryText),
      userGoals: runningHome,
      opponentGoals: runningAway,
    });
    const sanitizedHeadline = auditAndVerifyDisplayCopy({
      text: sanitizeAndVerifyDisplayText(it.headline),
      userGoals: runningHome,
      opponentGoals: runningAway,
    });
    const expressiveLine = auditAndVerifyDisplayCopy({
      text: sanitizeAndVerifyDisplayText(
        disciplineTickerOverrideEn || generatedLineText || ''
      ),
      userGoals: runningHome,
      opponentGoals: runningAway,
    });

    liveEntries.push({
      id: `evt_${it.minute}_${liveEntries.length}_${it.eventType}`,
      minute: it.minute,
      periodLabel: getPeriodLabel(it.minute),
      eventType: it.eventType,
      badge: it.badge,
      headline: sanitizedHeadline,
      commentary: sanitizedCommentary,
      runningHomeGoals: runningHome,
      runningAwayGoals: runningAway,
      isHighlight: it.isHighlight,
      ...(it.teamId ? { teamSide: resolvedTeamSide } : {}),
      ...(it.newFormation ? { newFormation: it.newFormation } : {}),
      ...(it.newPhilosophy ? { newPhilosophy: it.newPhilosophy } : {}),
      ...(finalVoiceCueEn ? { voiceCueEn: finalVoiceCueEn } : {}),
      ...(voiceEmotion ? { voiceEmotion } : {}),
      expressiveCommentaryEn: expressiveLine,
      ...(generatedTemplateId ? { commentaryTemplateId: generatedTemplateId } : {}),
      ...(generatedIntensity ? { commentaryIntensity: generatedIntensity } : {}),
      liveMomentumSnapshot: {
        userMomentum: liveMomentumState.userMomentum,
        stadiumEnergy: liveMomentumState.stadiumEnergy,
        opponentComposure: liveMomentumState.opponentComposure,
      },
      ...(entryForceImmediateSub ? { forceImmediateSub: true } : {}),
      ...(animationCue ? { animationCue } : {}),
    });
  };

  let emittedCooling30 = false;
  let emittedCooling75 = false;
  const emitCoolingBreakEntry = (cb: CoolingBreakRecord) => {
    liveEntries.push({
      id: `cooling_break_${cb.minute}_${liveEntries.length}`,
      minute: cb.minute,
      displayMinuteLabel: `${cb.minute}'`,
      periodLabel: cb.minute === 30 ? 'BABAK PERTAMA' : 'BABAK KEDUA',
      eventType: 'TACTICAL_NOTE',
      badge: 'COOLING BREAK',
      headline: `Cooling Break Menit ${cb.minute}' (+4% Pemulihan Stamina)`,
      commentary: `Wasit menghentikan laga sejenak pada menit ${cb.minute}' untuk Cooling Break resmi FIFA (${cb.reason}). Seluruh pemain aktif mendapat hidrasi & pemulihan stamina +4% (+60 detik waktu tambahan).`,
      runningHomeGoals: runningHome,
      runningAwayGoals: runningAway,
      isHighlight: false,
      teamSide: 'NEUTRAL',
      isCoolingBreak: true,
    });
  };

  for (const it of firstHalfItems) {
    if (!emittedCooling30 && coolingBreaks.some((c) => c.minute === 30) && it.minute >= 30) {
      emittedCooling30 = true;
      emitCoolingBreakEntry(coolingBreaks.find((c) => c.minute === 30)!);
    }
    pushRawItem(it);
  }
  if (!emittedCooling30 && coolingBreaks.some((c) => c.minute === 30)) {
    emittedCooling30 = true;
    emitCoolingBreakEntry(coolingBreaks.find((c) => c.minute === 30)!);
  }

  // Perhitungan FIFA Precision Injury Time (Babak 1 & Babak 2)
  const firstHalfSubWindows = new Set(
    substitutions.filter((s) => s.minute < 45).map((s) => s.minute)
  ).size;
  const secondHalfSubWindows = new Set(
    substitutions.filter((s) => s.minute > 45 && s.minute <= 90).map((s) => s.minute)
  ).size;
  const fhDetails = {
    goalsSec: goals.filter((g) => g.minute <= 45).length * 45,
    subsSec: firstHalfSubWindows * 30,
    injuriesSec: events.filter((e) => e.type === 'INJURY' && e.minute <= 45).length * 75,
    yellowsSec: events.filter((e) => e.type === 'YELLOW_CARD' && e.minute <= 45).length * 30,
    redsSec: events.filter((e) => e.type === 'RED_CARD' && e.minute <= 45).length * 60,
    varSaotSec: varIncidentMinutes.filter((m) => m <= 45).length * 75,
    coolingBreakSec: coolingBreaks.filter((c) => c.minute === 30).length * 60,
  };
  const fhTotalSec =
    fhDetails.goalsSec +
    fhDetails.subsSec +
    fhDetails.injuriesSec +
    fhDetails.yellowsSec +
    fhDetails.redsSec +
    fhDetails.varSaotSec +
    fhDetails.coolingBreakSec;
  const stoppageTimeFirstHalf = Math.max(1, Math.min(8, Math.ceil(fhTotalSec / 60) || 1));

  // Peluang & urgensi masa tambahan waktu Babak 1 (45+1'..45+X')
  const trailingSideHT: 'HOME' | 'AWAY' | null =
    runningHome < runningAway ? 'HOME' : runningAway < runningHome ? 'AWAY' : null;
  if (stoppageTimeFirstHalf >= 1) {
    const extra1 = Math.min(stoppageTimeFirstHalf, 1);
    const label1 = `45+${extra1}'`;
    const attClubHT =
      trailingSideHT === 'AWAY' ? away : trailingSideHT === 'HOME' ? home : home;
    liveEntries.push({
      id: `stoppage_fh_board_${liveEntries.length}`,
      minute: 45,
      stoppageExtraMinute: extra1,
      displayMinuteLabel: label1,
      periodLabel: 'MASA INJURY TIME',
      eventType: 'TACTICAL_NOTE',
      badge: `TAMBAHAN +${stoppageTimeFirstHalf}'`,
      headline: `Ofisial Keempat Angkat Papan +${stoppageTimeFirstHalf}' Menit Babak Pertama`,
      commentary: `Kalkulasi resmi FIFA menambah +${stoppageTimeFirstHalf} menit (${fhTotalSec} detik insiden laga)${trailingSideHT ? `. ${attClubHT.name} meningkatkan intensitas serangan demi menyamakan kedudukan sebelum turun minum!` : '.'}`,
      runningHomeGoals: runningHome,
      runningAwayGoals: runningAway,
      isHighlight: stoppageTimeFirstHalf >= 4,
      isAddedTimeChance: true,
      teamSide: trailingSideHT ?? 'NEUTRAL',
    });
  }

  // Transisi Turun Minum (45')
  const htGoalsCount = firstHalfItems.filter((i) => i.eventType === 'GOAL').length;
  const htChancesCount = firstHalfItems.filter(
    (i) =>
      i.eventType === 'BIG_CHANCE_MISSED' ||
      i.eventType === 'WOODWORK' ||
      i.eventType === 'GREAT_SAVE'
  ).length;
  const htCardsCount = firstHalfItems.filter((i) => i.eventType === 'CARD').length;
  const htSubsCount = firstHalfItems.filter(
    (i) => i.eventType === 'SUBSTITUTION'
  ).length;

  const htHeadline =
    htGoalsCount === 0
      ? `Turun Minum: Skor Masih Kacamata 0-0`
      : runningHome === runningAway
        ? `Turun Minum: Duel Sengit Berakhir Imbang ${runningHome}-${runningAway}`
        : runningHome > runningAway
          ? `Turun Minum: ${home.name} Unggul Sementara ${runningHome}-${runningAway}`
          : `Turun Minum: ${away.name} Memimpin Kejutan ${runningHome}-${runningAway}`;

  const htCommentary =
    htGoalsCount === 0
      ? `Babak pertama tuntas tanpa gol di ${stadium}. Meski papan skor masih 0-0, kedua tim sudah menciptakan ${htChancesCount} momen berbahaya${htCardsCount > 0 ? ` dan duel panas yang membuahkan ${htCardsCount} kartu` : ''}${htSubsCount > 0 ? ` serta ${htSubsCount} pergantian cepat di babak pertama` : ''}.${sentOffTeamIds.size > 0 ? ' Bermain dengan ketimpangan jumlah pemain dipastikan membuat babak kedua berlangsung jauh lebih terbuka.' : ''}`
      : `Paruh pertama yang penuh drama resmi berakhir dengan kedudukan ${home.name} ${runningHome}-${runningAway} ${away.name}. Tercatat ${htGoalsCount} gol tercipta disertai ${htChancesCount} peluang atau aksi kiper krusial${htCardsCount > 0 ? ` dan ${htCardsCount} kartu dari wasit` : ''}. Babak kedua dipastikan makin membara!`;

  const htGen = generateLiveCommentaryEvent({
    minute: 45,
    eventType: 'KICKOFF_HALFTIME_FULLTIME',
    isUserTeamAction:
      userSideForMomentum === 'HOME'
        ? runningHome >= runningAway
        : runningAway >= runningHome,
    teamName: momentumTeamName,
    opponentName: momentumOpponentName,
    primaryPlayerName: momentumTeamName,
    scoreText: `${runningHome}-${runningAway}`,
    momentumState: liveMomentumState,
    preferredTemplateIds: ['CMT_093', 'CMT_094'],
  });
  liveMomentumState = htGen.nextMomentumState;

  liveEntries.push({
    id: `evt_45_${liveEntries.length}_HALFTIME`,
    minute: 45,
    periodLabel: 'TURUN MINUM',
    eventType: 'HALFTIME',
    badge: 'TURUN MINUM',
    headline: auditAndVerifyDisplayCopy({
      text: htHeadline,
      userGoals: runningHome,
      opponentGoals: runningAway,
    }),
    commentary: auditAndVerifyDisplayCopy({
      text: htCommentary,
      userGoals: runningHome,
      opponentGoals: runningAway,
    }),
    runningHomeGoals: runningHome,
    runningAwayGoals: runningAway,
    isHighlight: false,
    voiceEmotion: 'CALM_FLOW',
    voiceCueEn: auditAndVerifyDisplayCopy({ text: htGen.line.text }),
    expressiveCommentaryEn: auditAndVerifyDisplayCopy({ text: htGen.line.text }),
    consequenceNote: htGen.line.consequenceNote,
    commentaryTemplateId: htGen.line.templateId,
    commentaryIntensity: htGen.line.intensity,
    momentumDelta: htGen.line.effect.momentumDelta,
    liveMomentumSnapshot: {
      userMomentum: liveMomentumState.userMomentum,
      stadiumEnergy: liveMomentumState.stadiumEnergy,
      opponentComposure: liveMomentumState.opponentComposure,
    },
  });

  for (const it of secondHalfItems) {
    if (!emittedCooling75 && coolingBreaks.some((c) => c.minute === 75) && it.minute >= 75) {
      emittedCooling75 = true;
      emitCoolingBreakEntry(coolingBreaks.find((c) => c.minute === 75)!);
    }
    pushRawItem(it);
  }
  if (!emittedCooling75 && coolingBreaks.some((c) => c.minute === 75)) {
    emittedCooling75 = true;
    emitCoolingBreakEntry(coolingBreaks.find((c) => c.minute === 75)!);
  }

  // Kalkulasi presisi Injury Time Babak 2 (memperhitungkan time-wasting tim unggul >75')
  const isCloseLeadLate =
    homeGoals !== awayGoals && Math.abs(homeGoals - awayGoals) <= 1;
  const lateTimeWastingSec = isCloseLeadLate
    ? 60 + (((homeGoals * 31 + awayGoals * 17 + events.length * 13) % 61))
    : 0;
  const shDetails = {
    goalsSec: goals.filter((g) => g.minute > 45).length * 45,
    subsSec: secondHalfSubWindows * 30,
    injuriesSec: events.filter((e) => e.type === 'INJURY' && e.minute > 45).length * 75,
    yellowsSec: events.filter((e) => e.type === 'YELLOW_CARD' && e.minute > 45).length * 30,
    redsSec: events.filter((e) => e.type === 'RED_CARD' && e.minute > 45).length * 60,
    varSaotSec: varIncidentMinutes.filter((m) => m > 45).length * 75,
    timeWastingSec: lateTimeWastingSec,
    coolingBreakSec: coolingBreaks.filter((c) => c.minute === 75).length * 60,
  };
  const shTotalSec =
    shDetails.goalsSec +
    shDetails.subsSec +
    shDetails.injuriesSec +
    shDetails.yellowsSec +
    shDetails.redsSec +
    shDetails.varSaotSec +
    shDetails.timeWastingSec +
    shDetails.coolingBreakSec;
  const stoppageTimeSecondHalf = Math.max(2, Math.min(12, Math.ceil(shTotalSec / 60) || 2));
  const stoppageTimeBreakdown: StoppageTimeBreakdown = {
    firstHalfSeconds: fhTotalSec,
    secondHalfSeconds: shTotalSec,
    firstHalfMinutes: stoppageTimeFirstHalf,
    secondHalfMinutes: stoppageTimeSecondHalf,
    firstHalfDetails: fhDetails,
    secondHalfDetails: shDetails,
  };

  // Urgensi & peluang masa tambahan waktu Babak 2 (90+1'..90+Y')
  const trailingSideFT: 'HOME' | 'AWAY' | null =
    homeGoals < awayGoals ? 'HOME' : awayGoals < homeGoals ? 'AWAY' : null;
  const urgencyTeam =
    trailingSideFT === 'AWAY' ? away : trailingSideFT === 'HOME' ? home : home;
  const addedBoardLabel = `90+1'`;
  liveEntries.push({
    id: `stoppage_sh_board_${liveEntries.length}`,
    minute: 90,
    stoppageExtraMinute: 1,
    displayMinuteLabel: addedBoardLabel,
    periodLabel: 'MASA INJURY TIME',
    eventType: 'TACTICAL_NOTE',
    badge: `TAMBAHAN +${stoppageTimeSecondHalf}'`,
    headline: `Papan Waktu Tambahan: +${stoppageTimeSecondHalf}' Menit Babak Kedua!`,
    commentary: `Kalkulasi resmi FIFA memberikan +${stoppageTimeSecondHalf} menit (${shTotalSec} detik insiden${lateTimeWastingSec > 0 ? ', termasuk +'+lateTimeWastingSec+'d kompensasi ulur waktu' : ''}). ${trailingSideFT ? `${urgencyTeam.name} mengerahkan seluruh lini depan mencari gol penyeimbang dramatis!` : 'Kedua tim memburu gol penentu di penghujung laga.'}`,
    runningHomeGoals: runningHome,
    runningAwayGoals: runningAway,
    isHighlight: stoppageTimeSecondHalf >= 5,
    isAddedTimeChance: true,
    teamSide: trailingSideFT ?? 'NEUTRAL',
  });
  if (stoppageTimeSecondHalf >= 3 && trailingSideFT) {
    const chanceExtra = Math.max(2, stoppageTimeSecondHalf - 1);
    liveEntries.push({
      id: `stoppage_sh_chance_${liveEntries.length}`,
      minute: 90 + chanceExtra,
      stoppageExtraMinute: chanceExtra,
      displayMinuteLabel: `90+${chanceExtra}'`,
      periodLabel: 'MASA INJURY TIME',
      eventType: 'BIG_CHANCE_MISSED',
      badge: 'TEKANAN AKHIR',
      headline: `90+${chanceExtra}' Serbuan Terakhir ${urgencyTeam.name}!`,
      commentary: `Menit 90+${chanceExtra}' — ${urgencyTeam.name} melancarkan umpan silang berbahaya di masa injury time! Pertahanan lawan bertahan mati-matian mengamankan keunggulan.`,
      runningHomeGoals: runningHome,
      runningAwayGoals: runningAway,
      isHighlight: true,
      isAddedTimeChance: true,
      teamSide: trailingSideFT,
    });
  }

  // Peluit panjang (Fulltime) — selalu cocok dengan skor akhir simulasi atau Walkover 3-0
  const walkoverResult = params.walkoverResult ?? null;
  const lastEventMin = rawItems.length > 0 ? rawItems[rawItems.length - 1].minute : 90;
  const fullTimeMinute = walkoverResult?.triggered
    ? walkoverResult.minute
    : Math.max(90 + stoppageTimeSecondHalf, lastEventMin);
  const fullTimeHeadline = walkoverResult?.triggered
    ? `WALKOVER 3-0! ${walkoverResult.beneficiaryClubName} Menang Otomatis (${walkoverResult.awardedScore})`
    : outcome === 'DRAW'
      ? `Peluit Panjang! Skor Akhir Imbang ${home.name} ${homeGoals}-${awayGoals} ${away.name}`
      : `Peluit Panjang! ${winner?.name} Menang ${homeGoals}-${awayGoals} Atas ${loser?.name}`;

  const isRevengeCompletedFt =
    (headToHead.angle === 'HUMILIATION_REVENGE' ||
      headToHead.angle === 'CLOSE_REVENGE') &&
    ((headToHead.revengeSeekerSide === 'HOME' && outcome === 'HOME_WIN') ||
      (headToHead.revengeSeekerSide === 'AWAY' && outcome === 'AWAY_WIN'));
  const winnerAvgOvr =
    outcome === 'HOME_WIN' ? homeAvgOvr : outcome === 'AWAY_WIN' ? awayAvgOvr : 0;
  const loserAvgOvr =
    outcome === 'HOME_WIN' ? awayAvgOvr : outcome === 'AWAY_WIN' ? homeAvgOvr : 0;
  const isUnderdogWinFt =
    outcome !== 'DRAW' && loserAvgOvr - winnerAvgOvr >= 3.0;
  const ftIdx =
    outcome === 'DRAW'
      ? 5
      : isRevengeCompletedFt
        ? 2
        : headToHead.allTimeMilestoneBroken
          ? 3
          : isUnderdogWinFt
            ? 1
            : outcome === 'AWAY_WIN' && homeGoals === 0
              ? 4
              : Math.abs(homeGoals - awayGoals) === 1 &&
                  sortedGoalsForCommentary.some((g) => g.minute >= 80)
                ? 6
                : 0;
  usedCommentaryKeys.add(`FULLTIME:${ftIdx}`);
  const fullTimeCommentary = renderIconicCommentaryTemplate(
    ICONIC_COMMENTARY_BANK.FULLTIME[ftIdx],
    {
      team: winner?.name ?? home.name,
      opponent: loser?.name ?? away.name,
      minute: fullTimeMinute,
      score: `${homeGoals}-${awayGoals}`,
    },
    true
  );

  const ftGen = generateLiveCommentaryEvent({
    minute: fullTimeMinute,
    eventType: 'KICKOFF_HALFTIME_FULLTIME',
    isUserTeamAction:
      userSideForMomentum === 'HOME'
        ? homeGoals >= awayGoals
        : awayGoals >= homeGoals,
    teamName: momentumTeamName,
    opponentName: momentumOpponentName,
    primaryPlayerName: winner?.name ?? momentumTeamName,
    scoreText: `${homeGoals}-${awayGoals}`,
    momentumState: liveMomentumState,
    preferredTemplateIds: ['CMT_098', 'CMT_099', 'CMT_100'],
  });
  liveMomentumState = ftGen.nextMomentumState;

  liveEntries.push({
    id: `evt_${fullTimeMinute}_${liveEntries.length}_FULLTIME`,
    minute: fullTimeMinute,
    displayMinuteLabel: walkoverResult?.triggered
      ? `${fullTimeMinute}' WO`
      : `90+${stoppageTimeSecondHalf}'`,
    periodLabel: 'MASA INJURY TIME',
    eventType: 'FULLTIME',
    badge: walkoverResult?.triggered ? 'WALKOVER 3-0' : 'PELUIT PANJANG',
    headline: auditAndVerifyDisplayCopy({
      text: fullTimeHeadline,
      userGoals: homeGoals,
      opponentGoals: awayGoals,
    }),
    commentary: auditAndVerifyDisplayCopy({
      text: fullTimeCommentary,
      userGoals: homeGoals,
      opponentGoals: awayGoals,
    }),
    runningHomeGoals: homeGoals,
    runningAwayGoals: awayGoals,
    isHighlight: false,
    voiceEmotion: 'EXCITED_GOAL',
    voiceCueEn: auditAndVerifyDisplayCopy({ text: ftGen.line.text }),
    expressiveCommentaryEn: auditAndVerifyDisplayCopy({ text: ftGen.line.text }),
    consequenceNote: ftGen.line.consequenceNote,
    commentaryTemplateId: ftGen.line.templateId,
    commentaryIntensity: ftGen.line.intensity,
    momentumDelta: ftGen.line.effect.momentumDelta,
    liveMomentumSnapshot: {
      userMomentum: liveMomentumState.userMomentum,
      stadiumEnergy: liveMomentumState.stadiumEnergy,
      opponentComposure: liveMomentumState.opponentComposure,
    },
  });

  // =========================================================================
  // FASE 3: PASCA-PERTANDINGAN (DISETIR OLEH 2 SPOTLIGHT HOOK TERATAS)
  // =========================================================================
  // Unique Media Spotlight prioritization (Brawl -> Fatal Blunder -> Def Wall/Sweeper -> All-Time Record -> Boring 0-0 -> Standard)
  const blunder = params.blunder ?? null;
  const pitchBrawl = params.pitchBrawl ?? null;
  const totalDefActions =
    (matchStats.home.interceptions ?? 0) +
    (matchStats.home.clearances ?? 0) +
    (matchStats.home.shotsBlocked ?? 0) +
    (matchStats.away.interceptions ?? 0) +
    (matchStats.away.clearances ?? 0) +
    (matchStats.away.shotsBlocked ?? 0);
  const totalSweeperRushes =
    (matchStats.home.sweeperRushes ?? 0) + (matchStats.away.sweeperRushes ?? 0);

  let uniqueAngleBadge = topHook?.headlineTag ?? 'LAPORAN UTAMA LIGA';
  const mediaHeadlines: string[] = [];

  if (pitchBrawl) {
    uniqueAngleBadge = 'KEKACAUAN DERBI';
    mediaHeadlines.push(
      `Kekacauan di ${rivalry.rivalryName}! Keributan Antar Pemain Picu Kartu Merah dalam Laga ${home.name} ${homeGoals}-${awayGoals} ${away.name}`
    );
    mediaHeadlines.push(
      pitchBrawl.doubleRed
        ? `Kartu Merah Ganda Warnai Insiden Panas Menit ${pitchBrawl.minute}' antara Kedua Kubu`
        : `${pitchBrawl.provokerPlayerName} Diusir Wasit Usai Memicu Ketegangan Besar di Tengah Lapangan`
    );
  } else if (blunder && blunder.resultedInGoal) {
    uniqueAngleBadge = 'BLUNDER FATAL';
    mediaHeadlines.push(
      `Mimpi Buruk ${blunder.playerName}! Blunder Fatal di Menit ${blunder.minute}' Tentukan Hasil ${home.name} vs ${away.name}`
    );
    mediaHeadlines.push(
      `Tekanan & Kesalahan Sendiri Jadi Pembeda Tajam di ${stadium}`
    );
  } else if (headToHead.allTimeMilestoneBroken && headToHead.allTimeMilestoneNote) {
    uniqueAngleBadge = 'SEJARAH BARU';
    mediaHeadlines.push(headToHead.allTimeMilestoneNote);
    mediaHeadlines.push(
      `Rekor Lintas Musim Resmi Berubah Usai Skor ${home.name} ${homeGoals}-${awayGoals} ${away.name}`
    );
  } else if (totalDefActions >= 5 || totalSweeperRushes >= 2) {
    uniqueAngleBadge = 'TEMBOK PERTAHANAN';
    const defLeaderClub =
      (matchStats.home.interceptions ?? 0) +
        (matchStats.home.clearances ?? 0) +
        (matchStats.home.shotsBlocked ?? 0) >=
      (matchStats.away.interceptions ?? 0) +
        (matchStats.away.clearances ?? 0) +
        (matchStats.away.shotsBlocked ?? 0)
        ? home
        : away;
    mediaHeadlines.push(
      `Tembok Baja ${defLeaderClub.name}! Blok, Sapuan & Intersep Outfield Kunci Hasil ${homeGoals}-${awayGoals}`
    );
    mediaHeadlines.push(
      totalSweeperRushes > 0
        ? `Aksi Berani Sweeper Keeper & Kedisiplinan Lini Belakang Gagalkan Serangan Berbahaya`
        : `Kerja Keras Bek dan Gelandang Bertahan Menyelamatkan Kiper dari Hujan Tembakan`
    );
  } else if (isBoringStalemate) {
    uniqueAngleBadge = 'SOROTAN KRITIK MEDIA';
    mediaHeadlines.push(
      `Malam Sepi Gol di ${stadium}: Duel ${home.name} vs ${away.name} Miskin Kreativitas dan Tumpul`
    );
    mediaHeadlines.push(
      `Skor Kacamata 0-0 Menuai Kritik Tajam Usai Hanya ${totalShotsCombined} Tembakan Tercipta Sepanjang Laga`
    );
  }

  // Ensure exactly 1 main headline + 2 unique sub-headlines
  const defaultHeadline = topHook
    ? topHook.headline
    : totalGoals === 0
      ? `Buntu di ${stadium}: ${home.name} dan ${away.name} Berbagi Angka Tanpa Gol`
      : outcome === 'HOME_WIN'
        ? `${home.name} Berjaya di ${stadium}, Tundukkan ${away.name} ${homeGoals}-${awayGoals}`
        : outcome === 'AWAY_WIN'
          ? `Kejutan Tandang! ${away.name} Bungkam ${stadium} dengan Kemenangan ${homeGoals}-${awayGoals}`
          : `Berbagi Poin Sengit: ${home.name} Tahan Imbang ${away.name} ${homeGoals}-${awayGoals}`;

  const candidateSubHeadlines = [
    secondHook?.headline,
    topHook && topHook.headline !== defaultHeadline ? topHook.headline : undefined,
    `Bintang Laga: ${motmName} (${motmRating.toFixed(1)}) Pimpin Duel ${home.name} ${homeGoals}-${awayGoals} ${away.name}`,
    `Catatan Statistik: ${matchStats.home.possession}%-${matchStats.away.possession}% Penguasaan · ${matchStats.home.fouls + matchStats.away.fouls} Pelanggaran · ${matchStats.home.yellowCards + matchStats.away.yellowCards} Kartu Kuning`,
  ].filter((s): s is string => Boolean(s));

  if (mediaHeadlines.length === 0) mediaHeadlines.push(defaultHeadline);
  for (const cand of candidateSubHeadlines) {
    if (mediaHeadlines.length >= 3) break;
    if (!mediaHeadlines.includes(cand)) mediaHeadlines.push(cand);
  }

  const newspaperKicker = `${rivalry.isRivalry ? `${rivalry.rivalryName.toUpperCase()} · ` : ''}${uniqueAngleBadge}`;
  const newspaperHeadline = mediaHeadlines[0];

  const subHeadline = secondHook
    ? `${secondHook.summary} (${home.name} ${homeGoals}-${awayGoals} ${away.name} · Penguasaan ${matchStats.home.possession}%–${matchStats.away.possession}% · Bintang Laga: ${motmName} ${motmRating.toFixed(1)})`
    : `${home.name} ${homeGoals}-${awayGoals} ${away.name} di ${stadium} · Penguasaan ${matchStats.home.possession}%–${matchStats.away.possession}%, Tembakan ${matchStats.home.shots}–${matchStats.away.shots}, Penyelamatan ${matchStats.home.saves}–${matchStats.away.saves} · Bintang Laga: ${motmName} (${motmRating.toFixed(1)}).`;

  const leadParagraph = topHook
    ? `${topHook.summary} ${editorial.opening}`
    : editorial.opening;

  const hookBodyParagraph = secondHook
    ? `Tak hanya itu, cerita lain yang turut menentukan jalannya pertandingan datang dari babak ${secondHook.headlineTag.toLowerCase()}: ${secondHook.summary}${spotlightHooks[2] ? ` Sementara itu, catatan penting ketiga datang dari sorotan ${spotlightHooks[2].headlineTag.toLowerCase()} — ${spotlightHooks[2].summary}` : ''}`
    : editorial.turningPoint;

  const statsBodyParagraph = `Di atas kertas statistik, ${home.name} mencatat ${matchStats.home.possession}% penguasaan bola dengan ${matchStats.home.shots} tembakan (${matchStats.home.shotsOnTarget} tepat sasaran) dan ${matchStats.home.saves} penyelamatan kiper, sementara ${away.name} membalas lewat ${matchStats.away.shots} percobaan (${matchStats.away.shotsOnTarget} mengarah ke gawang) serta ${matchStats.away.saves} tepisan. Intensitas fisik laga turut tercermin dari ${matchStats.home.fouls}–${matchStats.away.fouls} pelanggaran, ${matchStats.home.yellowCards + matchStats.away.yellowCards} kartu kuning, ${matchStats.home.redCards + matchStats.away.redCards} kartu merah, dan ${substitutions.length} pergantian pemain.`;

  const bodyParagraphs: string[] = [
    hookBodyParagraph,
    statsBodyParagraph,
    editorial.closing,
  ];

  const supporterReaction = supporterAtmosphere.postMatch;

  const tacticalVerdict =
    homePhilosophy.tier === 'BENTURAN_FILOSOFI' && outcome !== 'HOME_WIN'
      ? `Benturan gaya antara ${home.strategy.name} dan identitas ${homePhilosophy.profile.philosophyName} membuat ${home.name} kehilangan keseimbangan saat ditekan oleh ${away.strategy.name} milik ${away.coach.name}.`
      : awayPhilosophy.tier === 'BENTURAN_FILOSOFI' && outcome !== 'AWAY_WIN'
        ? `Rencana ${away.strategy.name} tampak kurang menyatu dengan akar permainan ${awayPhilosophy.profile.philosophyName}, memberi ruang nyaman bagi ${home.name} menjalankan instruksi ${home.coach.name}.`
        : rivalryImpact.isHighCardWarzone
          ? `Dalam derbi berintensitas tinggi dengan ${matchStats.home.fouls + matchStats.away.fouls} pelanggaran dan ${matchStats.home.yellowCards + matchStats.away.yellowCards + matchStats.home.redCards + matchStats.away.redCards} kartu, ketenangan emosi terbukti sama pentingnya dengan skema ${home.strategy.name} kontra ${away.strategy.name}.`
          : rivalryImpact.isGrittyDeadlock
            ? `Kedua pelatih saling mengunci celah dalam duel ketat yang membatasi ruang tembak; detail kecil dan efektivitas penyelesaian akhir menjadi pembeda utama di antara ${home.strategy.name} dan ${away.strategy.name}.`
            : outcome === 'HOME_WIN'
              ? `Skema ${home.formation.name} dengan pendekatan ${home.strategy.name} terbukti lebih efektif meredam manuver ${away.strategy.name} sepanjang sembilan puluh menit.`
              : outcome === 'AWAY_WIN'
                ? `Keberanian taktis ${away.coach.name} lewat ${away.formation.name} (${away.strategy.name}) berhasil mematahkan ritme tuan rumah ${home.name}.`
                : `Kedua pelatih saling mengunci celah lewat adu ${home.strategy.name} kontra ${away.strategy.name}, sehingga skor imbang menjadi cerminan adil pertarungan taktis pekan ini.`;

  const motmSlot = [...homeEvaluatedXI, ...awayEvaluatedXI].find(
    (s) =>
      (motmPlayerId && s.player.id === motmPlayerId) ||
      s.player.name === motmName
  );
  const motmTeamName = motmSlot
    ? homeEvaluatedXI.some((s) => s.player.id === motmSlot.player.id)
      ? home.name
      : away.name
    : '';
  const motmGoals = goals.filter(
    (g) =>
      !g.isOwnGoal &&
      ((motmPlayerId && g.scorerId === motmPlayerId) ||
        g.scorerName === motmName)
  ).length;
  const motmAssists = goals.filter(
    (g) =>
      (motmPlayerId && g.assistId === motmPlayerId) ||
      g.assistName === motmName
  ).length;
  const motmContribParts: string[] = [];
  if (motmGoals > 0) motmContribParts.push(`${motmGoals} gol`);
  if (motmAssists > 0) motmContribParts.push(`${motmAssists} assist`);
  if (motmSlot?.assignedPos === 'GK') {
    const isHomeGk = homeEvaluatedXI.some(
      (s) => s.player.id === motmSlot.player.id
    );
    const gkSaves = isHomeGk ? matchStats.home.saves : matchStats.away.saves;
    if (gkSaves > 0) motmContribParts.push(`${gkSaves} penyelamatan`);
  }
  const motmContribText =
    motmContribParts.length > 0
      ? ` lewat kontribusi ${motmContribParts.join(' dan ')}`
      : ' berkat konsistensi duel dan pengaruhnya di setiap fase permainan';

  const motmSummary = `⭐ ${motmName}${motmTeamName ? ` (${motmTeamName})` : ''} dinobatkan sebagai Man of the Match dengan rating ${motmRating.toFixed(1)}${motmContribText}.`;

  return {
    phase1PreMatch: {
      kicker: phase1Kicker,
      headline: phase1Headline,
      stadiumAtmosphere,
      rivalryStory,
      headToHeadBadge: headToHead.angleBadge,
      headToHeadStory: headToHead.preMatchNarrative,
      tacticalAndPhilosophyPreview,
      keyPlayersSpotlight,
    },
    phase2LiveMatch: {
      broadcastTitle,
      entries: liveEntries,
      initialMomentumState,
      finalMomentumState: liveMomentumState,
      matchDisciplineState,
      forceInjurySubMinutes,
      hadVarControversyInMatch,
      stoppageTimeFirstHalf,
      stoppageTimeSecondHalf,
      stoppageTimeBreakdown,
      coolingBreaks,
      walkoverResult,
    },
    phase3PostMatch: {
      newspaperKicker,
      newspaperHeadline: auditAndVerifyDisplayCopy({
        text: newspaperHeadline,
        userGoals: homeGoals,
        opponentGoals: awayGoals,
      }),
      subHeadline: auditAndVerifyDisplayCopy({
        text: subHeadline,
        userGoals: homeGoals,
        opponentGoals: awayGoals,
      }),
      uniqueAngleBadge,
      mediaHeadlines: mediaHeadlines.map((hl) =>
        auditAndVerifyDisplayCopy({
          text: hl,
          userGoals: homeGoals,
          opponentGoals: awayGoals,
        })
      ),
      leadParagraph: auditAndVerifyDisplayCopy({
        text: leadParagraph,
        userGoals: homeGoals,
        opponentGoals: awayGoals,
      }),
      bodyParagraphs: bodyParagraphs.map((bp) =>
        auditAndVerifyDisplayCopy({
          text: bp,
          userGoals: homeGoals,
          opponentGoals: awayGoals,
        })
      ),
      supporterReaction: auditAndVerifyDisplayCopy({
        text: supporterReaction,
        userGoals: homeGoals,
        opponentGoals: awayGoals,
      }),
      tacticalVerdict: auditAndVerifyDisplayCopy({
        text: tacticalVerdict,
        userGoals: homeGoals,
        opponentGoals: awayGoals,
      }),
      motmSummary: auditAndVerifyDisplayCopy({
        text: motmSummary,
        userGoals: homeGoals,
        opponentGoals: awayGoals,
      }),
    },
  };
}

function generateVariedMatchNarrative(
  home: ClubSetup,
  away: ClubSetup,
  homeGoals: number,
  awayGoals: number,
  outcome: 'HOME_WIN' | 'DRAW' | 'AWAY_WIN',
  interferenceCosine: number,
  zoneDuels: ZoneDuelSummary[],
  goals: GoalEvent[],
  events: DisciplineInjuryEvent[],
  substitutions: MatchSubstitutionEvent[],
  matchEvents: MatchEvent[],
  motmName: string,
  motmRating: number,
  matchStats: { home: TeamMatchStatistics; away: TeamMatchStatistics },
  supporterImpact: MatchSupporterImpact,
  supporterAtmosphere: SupporterAtmosphereNarrative,
  rivalry: ClubRivalryInfo,
  homePhilosophy?: ClubPhilosophyEvaluation,
  awayPhilosophy?: ClubPhilosophyEvaluation
): MatchNarrative {
  const goalDiff = Math.abs(homeGoals - awayGoals);
  const winner = outcome === 'HOME_WIN' ? home : outcome === 'AWAY_WIN' ? away : null;
  const loser = outcome === 'HOME_WIN' ? away : outcome === 'AWAY_WIN' ? home : null;

  let headline = '';
  if (rivalry.intensity === 'HISTORIC_DERBY') {
    headline =
      outcome === 'DRAW'
        ? `${rivalry.rivalryName} Memanas! ${home.name} dan ${away.name} Imbang ${homeGoals}-${awayGoals}`
        : `${rivalry.rivalryName} Milik ${winner?.name}! ${home.name} ${homeGoals}-${awayGoals} ${away.name}`;
  } else if (outcome === 'DRAW') {
    if (homeGoals === 0) {
      headline = pickRandom([
        `Pertahanan Baja! ${home.name} dan ${away.name} Berbagi Angka Tanpa Gol`,
        `Buntu di Depan Gawang, Duel ${home.name} vs ${away.name} Berakhir Kacamata`,
        `Disiplin Lini Belakang Redam Semua Peluang ${home.name} dan ${away.name}`,
      ]);
    } else if (homeGoals >= 3) {
      headline = pickRandom([
        `Hujan Gol! Drama ${homeGoals}-${awayGoals} Warnai Duel Sengit ${home.name} Kontra ${away.name}`,
        `Adu Serang Terbuka Tanpa Henti, ${home.name} dan ${away.name} Imbang ${homeGoals}-${awayGoals}`,
      ]);
    } else {
      headline = pickRandom([
        `Sama Kuat! ${home.name} dan ${away.name} Harus Puas Bermain Imbang ${homeGoals}-${awayGoals}`,
        `Duel Berimbang di Lapangan Tengah Berakhir ${homeGoals}-${awayGoals}`,
        `Poin Terbagi Adil Usai Pertarungan Ketat ${home.name} Melawan ${away.name}`,
      ]);
    }
  } else if (winner && loser) {
    const winnerPoss =
      outcome === 'HOME_WIN' ? matchStats.home.possession : matchStats.away.possession;

    if (winnerPoss <= 41) {
      headline = pickRandom([
        `Serangan Balik Mematikan! ${winner.name} Tumbangkan ${loser.name} ${homeGoals}-${awayGoals} Meski Kalah Penguasaan Bola`,
        `Efisiensi Tingkat Tinggi: ${winner.name} Curi Kemenangan ${homeGoals}-${awayGoals} dengan ${winnerPoss}% Penguasaan Bola`,
      ]);
    } else if (goalDiff >= 3) {
      headline = pickRandom([
        `Pesta Gol! ${winner.name} Tampil Digdaya Tumbangkan ${loser.name} ${homeGoals}-${awayGoals}`,
        `Dominasi Total ${winner.name} Tak Terbendung Saat Melibas ${loser.name}`,
      ]);
    } else if (outcome === 'AWAY_WIN') {
      headline = pickRandom([
        `Mencuri Poin Penuh! ${away.name} Bungkam Tuan Rumah ${home.name} ${homeGoals}-${awayGoals}`,
        `Tampil Efektif di Kandang Lawan, ${away.name} Pulang dengan Kemenangan Penting`,
      ]);
    } else if (supporterImpact.effectiveMatchdayAtmosphere >= 92) {
      headline = pickRandom([
        `Gemuruh ${supporterImpact.homeProfile.stadiumName}! ${home.name} Tumbangkan ${away.name} ${homeGoals}-${awayGoals}`,
        `Didorong Fanatisme ${supporterImpact.homeProfile.ultrasGroup}, ${home.name} Taklukkan ${away.name} ${homeGoals}-${awayGoals}`,
      ]);
    } else {
      headline = pickRandom([
        `${home.name} Amankan Tiga Poin Berharga Usai Tekuk ${away.name} ${homeGoals}-${awayGoals}`,
        `Kemenangan Tipis Nan Krusial Diraih ${home.name} Atas ${away.name}`,
      ]);
    }
  }

  const sortedZones = [...zoneDuels].sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta));
  const topZone = sortedZones[0];
  const zoneLabelMap: Record<ZoneDuelSummary['zoneName'], string> = {
    MIDFIELD: 'lini tengah',
    LEFT_FLANK: 'sektor sayap kiri',
    RIGHT_FLANK: 'sektor sayap kanan',
    PENALTY_BOX: 'area kotak penalti',
  };
  const dominantTeamName = topZone.delta >= 0 ? home.name : away.name;
  const zoneDesc = zoneLabelMap[topZone.zoneName];

  const summary = `${supporterAtmosphere.preMatch} ${home.name} mencatatkan ${matchStats.home.possession}% penguasaan bola dengan ${matchStats.home.shots} tembakan (${matchStats.home.shotsOnTarget} tepat sasaran), sementara ${away.name} membalas lewat ${matchStats.away.shots} tembakan (${matchStats.away.shotsOnTarget} tepat sasaran) di laga yang dikuasai ${dominantTeamName} pada ${zoneDesc}. ${supporterAtmosphere.postMatch} ⭐ Man of the Match: ${motmName} (${motmRating.toFixed(1)}).`;

  let tacticalNote = '';
  if (interferenceCosine > 0.25) {
    tacticalNote = `Pendekatan ${home.strategy.name} milik ${home.name} (penguasaan taktik ${Math.round(matchStats.home.coachTacticMastery)}%) terbukti jitu meredam pola ${away.strategy.name} yang diterapkan ${away.name}.`;
  } else if (interferenceCosine < -0.25) {
    tacticalNote = `Skema ${away.strategy.name} dari ${away.name} (penguasaan taktik ${Math.round(matchStats.away.coachTacticMastery)}%) berhasil mengunci pergerakan dan mematahkan alur serangan ${home.strategy.name} tuan rumah.`;
  } else {
    tacticalNote = `Adu taktik antara ${home.strategy.name} dan ${away.strategy.name} berjalan seimbang sehingga efektivitas penyelesaian akhir serta ketangguhan kiper menjadi pembeda.`;
  }

  const clashNotes: string[] = [];
  if (homePhilosophy?.tier === 'BENTURAN_FILOSOFI') {
    clashNotes.push(
      `Benturan filosofi melanda ${home.name}: skema ${home.strategy.name} (${home.formation.name}) berlawanan dengan DNA ${homePhilosophy.profile.clubDnaLabel} sehingga merusak kohesi tim di lapangan.`
    );
  }
  if (awayPhilosophy?.tier === 'BENTURAN_FILOSOFI') {
    clashNotes.push(
      `Benturan filosofi melanda ${away.name}: skema ${away.strategy.name} (${away.formation.name}) berlawanan dengan DNA ${awayPhilosophy.profile.clubDnaLabel} sehingga merusak kohesi tim di lapangan.`
    );
  }
  if (clashNotes.length > 0) {
    tacticalNote = `${tacticalNote} ⚠️ ${clashNotes.join(' ')}`;
  }

  const editorial = generateDynamicPostMatchEditorial({
    home,
    away,
    homeGoals,
    awayGoals,
    outcome,
    matchStats,
    goals,
    events,
    matchEvents,
    supporterImpact,
    rivalry,
    homePhilosophy,
    awayPhilosophy,
    motmName,
  });

  const chronologicalHighlights = buildChronologicalMatchHighlights({
    home,
    away,
    goals,
    substitutions,
    events,
    matchEvents,
  });

  const highlights = chronologicalHighlights.map(
    (item) => `${item.icon} ${item.narrative}`
  );

  return {
    headline,
    summary,
    tacticalNote,
    highlights,
    chronologicalHighlights,
    editorial,
  };
}

// ============================================================================
// MESIN ADAPTASI TAKTIK PELATIH DI TENGAH PERTANDINGAN
// ============================================================================

export interface EnginePlayerInput {
  id?: string;
  name?: string;
  primaryPos: PositionCode;
  secondaryPos?: PositionCode | null;
  baseOvr: number;
  stamina?: number;
  assignedPos?: PositionCode;
}

export interface EngineClubMatchInput {
  id: string;
  name: string;
  shortName?: string;
  isHome?: boolean;
  coach: {
    name: string;
    tacticalRating: number;
    preferredPhilosophy: PlayingPhilosophyId;
    preferredFormations: FormationId[];
  };
}

export interface SectorAvailabilityCount {
  GK: number;
  DEF: number;
  CDM: number;
  MID: number;
  WING: number;
  FWD: number;
  totalOutfield: number;
}

export interface CoachMidMatchAdaptationResult {
  shouldShift: boolean;
  newFormation: FormationId;
  newPhilosophy: PlayingPhilosophyId;
  newStrategyId: string;
  executionMultiplier: number;
  minute: number;
  detailBadge: 'PERUBAHAN TAKTIK';
  headline: string;
  narrative: string;
  reasonKey:
    | 'NONE'
    | 'RED_CARD_EMERGENCY'
    | 'TRAILING_RESPONSE'
    | 'PROTECT_NARROW_LEAD'
    | 'TACTICAL_STALEMATE';
}

const CORE_FORMATION_MATCHUPS: Record<string, Record<string, number>> = {
  '4-3-3': {
    '4-4-2': 0.03,
    '4-2-3-1': -0.02,
    '3-5-2': -0.03,
    '3-4-3': 0.01,
    '3-4-1-2': 0.02,
    '3-4-2-1': 0.0,
    '5-3-2': -0.02,
    '5-4-1': -0.01,
    '4-1-4-1': 0.02,
    '4-5-1': 0.03,
    '4-3-2-1': 0.01,
    '4-2-2-2': 0.02,
    '4-3-3': 0.0,
  },
  '4-4-2': {
    '4-3-3': -0.03,
    '4-2-3-1': -0.03,
    '3-5-2': 0.02,
    '3-4-3': -0.04,
    '3-4-1-2': -0.03,
    '3-4-2-1': -0.02,
    '5-3-2': 0.01,
    '5-4-1': 0.02,
    '4-1-4-1': -0.02,
    '4-5-1': 0.01,
    '4-3-2-1': -0.02,
    '4-2-2-2': 0.0,
    '4-4-2': 0.0,
  },
  '4-2-3-1': {
    '4-3-3': 0.02,
    '4-4-2': 0.03,
    '3-5-2': -0.01,
    '3-4-3': -0.02,
    '3-4-1-2': 0.01,
    '3-4-2-1': 0.0,
    '5-3-2': 0.02,
    '5-4-1': 0.01,
    '4-1-4-1': -0.01,
    '4-5-1': 0.02,
    '4-3-2-1': 0.01,
    '4-2-2-2': 0.03,
    '4-2-3-1': 0.0,
  },
  '3-5-2': {
    '4-3-3': 0.03,
    '4-4-2': -0.02,
    '4-2-3-1': 0.01,
    '3-4-3': -0.03,
    '3-4-1-2': 0.0,
    '3-4-2-1': -0.01,
    '5-3-2': 0.02,
    '5-4-1': 0.03,
    '4-1-4-1': 0.01,
    '4-5-1': 0.02,
    '4-3-2-1': -0.01,
    '4-2-2-2': 0.02,
    '3-5-2': 0.0,
  },
  '3-4-3': {
    '4-3-3': -0.01,
    '4-4-2': 0.04,
    '4-2-3-1': 0.02,
    '3-5-2': 0.03,
    '3-4-1-2': 0.01,
    '3-4-2-1': 0.01,
    '5-3-2': -0.03,
    '5-4-1': -0.02,
    '4-1-4-1': 0.03,
    '4-5-1': 0.04,
    '4-3-2-1': 0.02,
    '4-2-2-2': 0.03,
    '3-4-3': 0.0,
  },
  '3-4-1-2': {
    '4-3-3': -0.02,
    '4-4-2': 0.03,
    '4-2-3-1': -0.01,
    '3-5-2': 0.0,
    '3-4-3': -0.01,
    '3-4-2-1': 0.01,
    '5-3-2': 0.02,
    '5-4-1': 0.03,
    '4-1-4-1': 0.02,
    '4-5-1': 0.03,
    '4-3-2-1': 0.0,
    '4-2-2-2': 0.01,
    '3-4-1-2': 0.0,
  },
  '3-4-2-1': {
    '4-3-3': 0.0,
    '4-4-2': 0.02,
    '4-2-3-1': 0.0,
    '3-5-2': 0.01,
    '3-4-3': -0.01,
    '3-4-1-2': -0.01,
    '5-3-2': 0.02,
    '5-4-1': 0.02,
    '4-1-4-1': 0.02,
    '4-5-1': 0.03,
    '4-3-2-1': 0.01,
    '4-2-2-2': 0.02,
    '3-4-2-1': 0.0,
  },
  '5-3-2': {
    '4-3-3': 0.02,
    '4-4-2': -0.01,
    '4-2-3-1': -0.02,
    '3-5-2': -0.02,
    '3-4-3': 0.03,
    '3-4-1-2': -0.02,
    '3-4-2-1': -0.02,
    '5-4-1': 0.01,
    '4-1-4-1': -0.01,
    '4-5-1': 0.0,
    '4-3-2-1': 0.01,
    '4-2-2-2': 0.02,
    '5-3-2': 0.0,
  },
  '5-4-1': {
    '4-3-3': 0.01,
    '4-4-2': -0.02,
    '4-2-3-1': -0.01,
    '3-5-2': -0.03,
    '3-4-3': 0.02,
    '3-4-1-2': -0.03,
    '3-4-2-1': -0.02,
    '5-3-2': -0.01,
    '4-1-4-1': 0.01,
    '4-5-1': 0.01,
    '4-3-2-1': 0.02,
    '4-2-2-2': 0.01,
    '5-4-1': 0.0,
  },
  '4-1-4-1': {
    '4-3-3': -0.02,
    '4-4-2': 0.02,
    '4-2-3-1': 0.01,
    '3-5-2': -0.01,
    '3-4-3': -0.03,
    '3-4-1-2': -0.02,
    '3-4-2-1': -0.02,
    '5-3-2': 0.01,
    '5-4-1': -0.01,
    '4-5-1': 0.02,
    '4-3-2-1': 0.01,
    '4-2-2-2': 0.02,
    '4-1-4-1': 0.0,
  },
  '4-5-1': {
    '4-3-3': -0.03,
    '4-4-2': -0.01,
    '4-2-3-1': -0.02,
    '3-5-2': -0.02,
    '3-4-3': -0.04,
    '3-4-1-2': -0.03,
    '3-4-2-1': -0.03,
    '5-3-2': 0.0,
    '5-4-1': -0.01,
    '4-1-4-1': -0.02,
    '4-3-2-1': 0.01,
    '4-2-2-2': 0.01,
    '4-5-1': 0.0,
  },
  '4-3-2-1': {
    '4-3-3': -0.01,
    '4-4-2': 0.02,
    '4-2-3-1': -0.01,
    '3-5-2': 0.01,
    '3-4-3': -0.02,
    '3-4-1-2': 0.0,
    '3-4-2-1': -0.01,
    '5-3-2': -0.01,
    '5-4-1': -0.02,
    '4-1-4-1': -0.01,
    '4-5-1': -0.01,
    '4-2-2-2': 0.01,
    '4-3-2-1': 0.0,
  },
  '4-2-2-2': {
    '4-3-3': -0.02,
    '4-4-2': 0.0,
    '4-2-3-1': -0.03,
    '3-5-2': -0.02,
    '3-4-3': -0.03,
    '3-4-1-2': -0.01,
    '3-4-2-1': -0.02,
    '5-3-2': -0.02,
    '5-4-1': -0.01,
    '4-1-4-1': -0.02,
    '4-5-1': -0.01,
    '4-3-2-1': -0.01,
    '4-2-2-2': 0.0,
  },
};

function normalizeFormationKey(formationId: FormationId): string {
  const f = (formationId ?? '').toLowerCase();
  if (f.startsWith('4-3-3')) return '4-3-3';
  if (f.startsWith('4-4-2')) return '4-4-2';
  if (CORE_FORMATION_MATCHUPS[f]) return f;
  return '4-3-3';
}

export const FORMATION_MATRIX: Record<string, Record<string, number>> = (() => {
  const aliases: Record<string, string> = {
    '4-3-3-attack': '4-3-3',
    '4-3-3-holding': '4-3-3',
    '4-4-2-flat': '4-4-2',
    '4-4-2-diamond': '4-4-2',
  };
  const allKeys = [...Object.keys(CORE_FORMATION_MATCHUPS), ...Object.keys(aliases)];
  const matrix: Record<string, Record<string, number>> = {};
  for (const rowKey of allKeys) {
    const rNorm = aliases[rowKey] ?? rowKey;
    matrix[rowKey] = {};
    for (const colKey of allKeys) {
      const cNorm = aliases[colKey] ?? colKey;
      matrix[rowKey][colKey] = CORE_FORMATION_MATCHUPS[rNorm]?.[cNorm] ?? 0;
    }
  }
  return matrix;
})();

const STRATEGY_ID_TO_PHILOSOPHY: Record<string, PlayingPhilosophyId> = {
  gegenpressing: 'Gegenpressing',
  tiki_taka: 'Tiki-Taka',
  counter_attack: 'Counter-Attack',
  wing_play: 'Wing Play',
  park_the_bus: 'Park the Bus',
  total_football: 'Total Football',
  long_ball: 'Direct Long Ball',
  catenaccio: 'Catenaccio',
  overload_midfield: 'Overload Midfield',
  high_line_offside: 'High Line & Offside Trap',
};

const PHILOSOPHY_TO_STRATEGY_ID: Record<string, string> = Object.fromEntries(
  Object.entries(STRATEGY_ID_TO_PHILOSOPHY).map(([id, label]) => [
    label.toLowerCase(),
    id,
  ])
);

function philosophyToStrategyId(philosophy: PlayingPhilosophyId): string {
  const key = (philosophy ?? '').trim().toLowerCase();
  return (
    PHILOSOPHY_TO_STRATEGY_ID[key] ??
    (STRATEGY_ID_TO_PHILOSOPHY[key] ? key : 'counter_attack')
  );
}

function formatFormationDisplay(formationId: FormationId): string {
  return normalizeFormationKey(formationId);
}

export function countAvailableSectors(
  activePlayers: EnginePlayerInput[]
): SectorAvailabilityCount {
  let GK = 0;
  let DEF = 0;
  let CDM = 0;
  let MID = 0;
  let WING = 0;
  let FWD = 0;
  for (const p of activePlayers) {
    const pos = p.assignedPos ?? p.primaryPos;
    if (pos === 'GK') {
      GK++;
    } else if (pos === 'CB' || pos === 'LB' || pos === 'RB') {
      DEF++;
    } else if (pos === 'CDM') {
      CDM++;
      MID++;
    } else if (pos === 'CM' || pos === 'CAM') {
      MID++;
    } else if (pos === 'LW' || pos === 'RW') {
      WING++;
      FWD++;
    } else if (pos === 'ST') {
      FWD++;
    }
  }
  return {
    GK,
    DEF,
    CDM,
    MID,
    WING,
    FWD,
    totalOutfield: Math.max(0, activePlayers.length - GK),
  };
}

function isFormationValidForSectors(
  formationId: FormationId,
  sectors: SectorAvailabilityCount
): boolean {
  const norm = normalizeFormationKey(formationId);
  if (norm === '5-3-2' || norm === '5-4-1') {
    return sectors.DEF + sectors.CDM >= 4;
  }
  if (norm === '3-4-3' || norm === '4-3-3') {
    return sectors.FWD >= 2;
  }
  return true;
}

function pickBestOffensivePhilosophy(
  sectors: SectorAvailabilityCount,
  preferredPhilosophy: PlayingPhilosophyId,
  rng: () => number
): PlayingPhilosophyId {
  const candidates: Array<{ phil: PlayingPhilosophyId; score: number }> = [
    {
      phil: 'Gegenpressing',
      score: sectors.MID * 1.1 + sectors.FWD * 0.9,
    },
    {
      phil: 'Total Football',
      score: sectors.MID * 1.2 + sectors.WING * 0.8 + sectors.DEF * 0.5,
    },
    {
      phil: 'Wing Play',
      score: sectors.WING * 2.2 + sectors.FWD * 1.1,
    },
    {
      phil: 'Overload Midfield',
      score: sectors.MID * 1.7 + sectors.CDM * 0.7,
    },
  ];
  candidates.sort((a, b) => {
    const prefBonusA =
      a.phil.toLowerCase() === preferredPhilosophy.toLowerCase() ? 0.65 : 0;
    const prefBonusB =
      b.phil.toLowerCase() === preferredPhilosophy.toLowerCase() ? 0.65 : 0;
    return b.score + prefBonusB - (a.score + prefBonusA);
  });
  return rng() < 0.78 ? candidates[0].phil : candidates[1].phil;
}

export function evaluateCoachMidMatchAdaptation(params: {
  club: EngineClubMatchInput;
  activePlayers: EnginePlayerInput[];
  remainingBench: EnginePlayerInput[];
  currentFormation: FormationId;
  currentPhilosophy: PlayingPhilosophyId;
  opponentFormation: FormationId;
  opponentPhilosophy: PlayingPhilosophyId;
  goalDiff: number;
  redCardsCount: number;
  interval: '46-70' | '71-90+';
  rng: () => number;
}): CoachMidMatchAdaptationResult {
  const {
    club,
    activePlayers,
    remainingBench,
    currentFormation,
    currentPhilosophy,
    opponentFormation,
    opponentPhilosophy,
    goalDiff,
    redCardsCount,
    interval,
    rng,
  } = params;

  const tacticalRating = club.coach.tacticalRating;
  const preferredPhil = club.coach.preferredPhilosophy;
  const sectors = countAvailableSectors(activePlayers);
  const currentEdge =
    FORMATION_MATRIX[currentFormation]?.[opponentFormation] ?? 0;

  const noChange: CoachMidMatchAdaptationResult = {
    shouldShift: false,
    newFormation: currentFormation,
    newPhilosophy: currentPhilosophy,
    newStrategyId: philosophyToStrategyId(currentPhilosophy),
    executionMultiplier: 1,
    minute: interval === '46-70' ? 46 : 69,
    detailBadge: 'PERUBAHAN TAKTIK',
    headline: '',
    narrative: '',
    reasonKey: 'NONE',
  };

  let reasonKey: CoachMidMatchAdaptationResult['reasonKey'] = 'NONE';
  let candidateFormations: FormationId[] = [];
  let chosenPhilosophy: PlayingPhilosophyId = currentPhilosophy;

  const oppStratId = philosophyToStrategyId(opponentPhilosophy);
  const oppIsHighAttack =
    oppStratId === 'total_football' ||
    oppStratId === 'gegenpressing' ||
    oppStratId === 'high_line_offside' ||
    oppStratId === 'wing_play';

  // Prioritas 1: Situasi darurat kartu merah (bermain dengan 10 orang)
  if (redCardsCount > 0) {
    const alreadyCompact =
      ['5-3-2', '4-5-1', '4-1-4-1', '5-4-1'].includes(
        normalizeFormationKey(currentFormation)
      ) &&
      (philosophyToStrategyId(currentPhilosophy) === 'counter_attack' ||
        philosophyToStrategyId(currentPhilosophy) === 'catenaccio');
    if (!alreadyCompact && (tacticalRating >= 68 || rng() < 0.78)) {
      reasonKey = 'RED_CARD_EMERGENCY';
      candidateFormations = ['4-5-1', '5-3-2', '4-1-4-1'];
      chosenPhilosophy = rng() < 0.55 ? 'Counter-Attack' : 'Catenaccio';
    }
  }

  // Prioritas 2: Tertinggal skor
  if (reasonKey === 'NONE' && goalDiff < 0) {
    const respondNow =
      interval === '46-70'
        ? tacticalRating >= 80
          ? rng() < 0.85
          : rng() < 0.25
        : rng() < (tacticalRating >= 75 ? 0.82 : 0.58);
    if (respondNow) {
      reasonKey = 'TRAILING_RESPONSE';
      candidateFormations = [
        '3-4-3',
        '3-4-1-2',
        '4-2-3-1',
        '4-3-3',
        '3-4-2-1',
        '3-5-2',
      ];
      chosenPhilosophy = pickBestOffensivePhilosophy(
        sectors,
        preferredPhil,
        rng
      );
    }
  }

  // Prioritas 3: Mengamankan keunggulan tipis di fase akhir (71-90+)
  if (
    reasonKey === 'NONE' &&
    goalDiff === 1 &&
    interval === '71-90+' &&
    (oppIsHighAttack || !club.isHome)
  ) {
    const alreadySolid = ['5-4-1', '5-3-2', '4-1-4-1'].includes(
      normalizeFormationKey(currentFormation)
    );
    if (!alreadySolid && rng() < (tacticalRating >= 78 ? 0.72 : 0.45)) {
      reasonKey = 'PROTECT_NARROW_LEAD';
      candidateFormations = ['5-4-1', '5-3-2', '4-1-4-1'];
      chosenPhilosophy = rng() < 0.55 ? 'Catenaccio' : 'Counter-Attack';
    }
  }

  // Prioritas 4: Kebuntuan taktis (imbang & kalah skema formasi >= 0.03)
  if (
    reasonKey === 'NONE' &&
    goalDiff === 0 &&
    currentEdge <= -0.03 &&
    tacticalRating >= 78 &&
    rng() < (interval === '46-70' ? 0.75 : 0.65)
  ) {
    reasonKey = 'TACTICAL_STALEMATE';
    candidateFormations = [
      '4-2-3-1',
      '3-4-3',
      '3-5-2',
      '4-3-3',
      '3-4-1-2',
      '4-1-4-1',
    ];
    chosenPhilosophy =
      currentPhilosophy === preferredPhil
        ? pickBestOffensivePhilosophy(sectors, preferredPhil, rng)
        : preferredPhil;
  }

  if (reasonKey === 'NONE' || candidateFormations.length === 0) {
    return noChange;
  }

  // Audit ketersediaan sektor pemain untuk validitas formasi
  const validCandidates = candidateFormations.filter((fid) =>
    isFormationValidForSectors(fid, sectors)
  );
  if (validCandidates.length === 0) {
    return noChange;
  }

  // Pilih formasi valid terbaik berdasarkan FORMATION_MATRIX terhadap lawan (+ bonus preferensi pelatih)
  const ranked = validCandidates
    .map((fid) => {
      const edge = FORMATION_MATRIX[fid]?.[opponentFormation] ?? 0;
      const isFav = club.coach.preferredFormations.some(
        (pf) => normalizeFormationKey(pf) === normalizeFormationKey(fid)
      );
      const isCurrent =
        normalizeFormationKey(fid) === normalizeFormationKey(currentFormation);
      return {
        fid,
        score: edge + (isFav ? 0.015 : 0) - (isCurrent ? 0.04 : 0),
      };
    })
    .sort((a, b) => b.score - a.score);

  const chosenFormation = ranked[0].fid;
  const formChanged =
    normalizeFormationKey(chosenFormation) !==
    normalizeFormationKey(currentFormation);
  const philChanged =
    philosophyToStrategyId(chosenPhilosophy) !==
    philosophyToStrategyId(currentPhilosophy);

  if (!formChanged && !philChanged) {
    return noChange;
  }

  // Langkah 3: Dampak tacticalRating pelatih terhadap kualitas eksekusi
  const differsFromPreferred =
    philosophyToStrategyId(chosenPhilosophy) !==
    philosophyToStrategyId(preferredPhil);
  let executionMultiplier: number;
  if (tacticalRating >= 85) {
    executionMultiplier = Number((1.04 + rng() * 0.03).toFixed(3)); // 1.04 - 1.07
  } else if (tacticalRating >= 73) {
    executionMultiplier = Number((1.01 + rng() * 0.02).toFixed(3)); // 1.01 - 1.03
  } else if (differsFromPreferred) {
    executionMultiplier = Number((0.96 + rng() * 0.03).toFixed(3)); // 0.96 - 0.99
  } else {
    executionMultiplier = Number((0.99 + rng() * 0.02).toFixed(3)); // 0.99 - 1.01
  }

  const minute =
    interval === '46-70' ? 46 : 64 + Math.floor(rng() * 11); // 64 - 74'

  const teamShort = club.name;
  const formLabel = formatFormationDisplay(chosenFormation);
  const prevFormLabel = formatFormationDisplay(currentFormation);
  const coachName = club.coach.name;
  const benchNote =
    remainingBench.length === 0
      ? ' dengan opsi cadangan yang sudah habis'
      : '';

  const reasonSentence =
    reasonKey === 'RED_CARD_EMERGENCY'
      ? `Kehilangan satu pemain akibat kartu merah memaksa ${coachName} segera merapatkan barisan ${teamShort}`
      : reasonKey === 'TRAILING_RESPONSE'
        ? `Tertinggal ${Math.abs(goalDiff)} gol membuat ${coachName} berani mengubah pendekatan menyerang ${teamShort}${benchNote}`
        : reasonKey === 'PROTECT_NARROW_LEAD'
          ? `Memimpin tipis satu gol di fase krusial, ${coachName} menginstruksikan ${teamShort} bermain lebih pragmatis demi mengamankan tiga poin`
          : `Melihat alur serangan ${teamShort} buntu dan kalah skema melawan ${formatFormationDisplay(opponentFormation)} lawan, ${coachName} langsung menggeser struktur tim`;

  const executionSentence =
    executionMultiplier >= 1.04
      ? `Para pemain tampak langsung nyetel dan menjalankan instruksi baru dengan transisi yang sangat rapi!`
      : executionMultiplier >= 1.01
        ? `Skuad merespons perubahan ini dengan cukup solid dan mulai menemukan keseimbangan baru di lapangan.`
        : `Namun sejumlah pemain masih terlihat meraba-raba posisi barunya setelah perubahan mendadak dari pinggir lapangan.`;

  const shiftClause = formChanged
    ? `dari ${prevFormLabel} menuju ${formLabel} dengan gaya ${chosenPhilosophy}`
    : `dengan mengalihkan pendekatan permainan ke gaya ${chosenPhilosophy} (${formLabel})`;

  const headline =
    reasonKey === 'RED_CARD_EMERGENCY'
      ? `Penyesuaian 10 Pemain ${teamShort}: ${formLabel}`
      : reasonKey === 'PROTECT_NARROW_LEAD'
        ? `${coachName} Gembok Laga: ${teamShort} ke ${formLabel}`
        : `${coachName} Ubah Skema ${teamShort}: ${formLabel} (${chosenPhilosophy})`;

  return {
    shouldShift: true,
    newFormation: chosenFormation,
    newPhilosophy: chosenPhilosophy,
    newStrategyId: philosophyToStrategyId(chosenPhilosophy),
    executionMultiplier,
    minute,
    detailBadge: 'PERUBAHAN TAKTIK',
    headline,
    narrative: `${reasonSentence} ${shiftClause}. ${executionSentence}`,
    reasonKey,
  };
}

// ============================================================================
// SIMULASI PERTANDINGAN UTAMA
// ============================================================================

export function simulateQuantumMatch(
  home: ClubSetup,
  away: ClubSetup,
  quantumMatrix: QuantumMatrix,
  seasonMeetings: SeasonHeadToHeadMeeting[] = [],
  allTimeRecord?: AllTimeHeadToHeadRecord,
  playerSeasonContexts?: Record<string, PlayerSeasonContext>,
  assignedReferee?: MatchRefereeProfile
): MatchSimulationResult {
  const pitchAndWeather = rollRealisticMatchWeather();

  // Derive fallback season contexts from players' live season stats if caller didn't pass one
  const resolvedPlayerSeasonContexts: Record<string, PlayerSeasonContext> =
    playerSeasonContexts ?? {};
  if (!playerSeasonContexts) {
    const hydrateSide = (club: ClubSetup) => {
      const all = [...club.startingXI, ...(club.bench ?? [])];
      let topRating = -1;
      let topId: string | null = null;
      for (const p of all) {
        const apps = p.seasonApps ?? 0;
        const avg = apps > 0 ? (p.seasonRatingSum ?? apps * 6.5) / apps : 6.5;
        if (apps >= 2 && avg > topRating) {
          topRating = avg;
          topId = p.id;
        }
      }
      for (const p of all) {
        const apps = p.seasonApps ?? 0;
        const avg = apps > 0 ? Number(((p.seasonRatingSum ?? apps * 6.5) / apps).toFixed(2)) : 6.5;
        resolvedPlayerSeasonContexts[p.id] = {
          playerId: p.id,
          seasonAppearances: apps,
          seasonGoals: p.seasonGoals ?? 0,
          seasonAssists: p.seasonAssists ?? 0,
          seasonAvgRating: avg,
          isTopClubPerformer: p.id === topId,
          isInGoalOrAssistStreak: (p.seasonGoals ?? 0) + (p.seasonAssists ?? 0) >= Math.max(3, Math.ceil(apps * 0.7)),
          isInFormSlump: apps >= 3 && avg < 6.35,
        };
      }
    };
    hydrateSide(home);
    hydrateSide(away);
  }

  const supporterImpact = computeMatchSupporterImpact({
    homeClubId: home.id,
    homeClubName: home.name,
    awayClubId: away.id,
    awayClubName: away.name,
  });

  const homeCatalogEffects = aggregateCatalogEffectsForIds(
    collectClubActiveCatalogTraitIds({
      clubId: home.id,
      clubName: home.name,
      supporterFanaticism:
        home.supporterFanaticism ?? supporterImpact.homeProfile.fanaticismIndex,
      marketTier: home.marketTier,
      presidentTraitIds: (home.presidentTraits ?? []).map((t) => t.id),
      coachTraitIds: (home.coach.traits ?? []).map((t) => t.id),
      startingElevenTraitIds: home.startingXI.flatMap((p) =>
        (p.traits ?? []).map((t) => t.id)
      ),
    })
  );
  const awayCatalogEffects = aggregateCatalogEffectsForIds(
    collectClubActiveCatalogTraitIds({
      clubId: away.id,
      clubName: away.name,
      supporterFanaticism:
        away.supporterFanaticism ?? supporterImpact.awayProfile.fanaticismIndex,
      marketTier: away.marketTier,
      presidentTraitIds: (away.presidentTraits ?? []).map((t) => t.id),
      coachTraitIds: (away.coach.traits ?? []).map((t) => t.id),
      startingElevenTraitIds: away.startingXI.flatMap((p) =>
        (p.traits ?? []).map((t) => t.id)
      ),
    })
  );

  // Gabungkan kontribusi seluruh trait berjenjang (BIASA & LANGKA) tanpa batas jumlah
  const mergeUnlimitedTraitsIntoCatalog = (
    base: LogicalTraitModifiers,
    clubSetup: ClubSetup
  ): LogicalTraitModifiers => {
    const unlimited = aggregateUnlimitedEntityTraits({
      club: {
        id: clubSetup.id,
        name: clubSetup.name,
        shortName: clubSetup.name.slice(0, 3).toUpperCase(),
        presidentName: '',
        presidentTraits: clubSetup.presidentTraits,
        stadiumName: '',
        stadiumCapacity: 40000,
        marketTier: (clubSetup.marketTier as 'ELITE' | 'CONTENDER' | 'MID_TABLE' | 'CHALLENGER') ?? 'MID_TABLE',
        clubDNA: '',
        preferredFormations: [],
        supporterFanaticism: clubSetup.supporterFanaticism ?? 70,
        coach: {
          id: clubSetup.coach.id,
          name: clubSetup.coach.name,
          age: clubSetup.coach.age,
          tacticalRating: clubSetup.coach.tacticalRating ?? clubSetup.coach.rating,
          playerDevelopment: clubSetup.coach.playerDevelopment ?? 75,
          preferredPhilosophy: clubSetup.coach.preferredPhilosophy ?? '',
          preferredFormation: '',
          contractYearsRemaining: 2,
          annualSalary: 2,
          traits: clubSetup.coach.traits,
        },
        roster: [],
        finances: {
          treasuryCash: 0,
          deadCapPenalty: 0,
          mleRemaining: 0,
          draftPicks: [],
        },
        atmosphere: {
          squadMorale: 70,
          boardConfidence: 70,
          supporterMood: clubSetup.supporterMood ?? 70,
          suspendedPlayerIds: [],
          recentFormStreak: [],
        },
      },
      startingEleven: clubSetup.startingXI.map(
        (p) =>
          ({
            id: p.id,
            name: p.name,
            age: p.age,
            shirtNumber: 10,
            primaryPosition: (p.primaryPos ?? 'CM') as TacticalPosition,
            secondaryPositions: [],
            attributes: {
              pace: 70,
              shooting: 70,
              passing: 70,
              dribbling: 70,
              defending: 70,
              physical: 70,
              vision: 70,
              heading: 70,
              goalkeeping: 15,
            },
            overall: p.baseOvr,
            potential: p.baseOvr,
            stamina: p.stamina,
            injuryMatchesRemaining: p.injuryMatchesRemaining ?? 0,
            yellowCardsAccumulated: p.yellowCardsAccumulated ?? 0,
            suspendedMatchesRemaining: p.suspendedMatchesRemaining ?? 0,
            seasonStats: {
              appearances: 0,
              goals: 0,
              assists: 0,
              cleanSheets: 0,
              averageRating: 6.5,
            },
            contract: {} as PlayerContract,
            traits: p.traits,
          }) as DynastyPlayerEntity
      ),
    });

    return {
      ...base,
      xgAttackDelta: clamp(
        (base.xgAttackDelta ?? 0) + unlimited.attackRatingDelta * 0.008,
        -0.04,
        0.045
      ),
      xgDefenseDelta: clamp(
        (base.xgDefenseDelta ?? 0) - unlimited.defenseRatingDelta * 0.008,
        -0.045,
        0.04
      ),
      passAccuracyDelta: clamp(
        (base.passAccuracyDelta ?? 0) + unlimited.midfieldControlDelta * 0.004,
        -4,
        4.5
      ),
      setPieceBonus: clamp(
        (base.setPieceBonus ?? 0) + unlimited.setPieceDelta * 0.008,
        -3,
        4.5
      ),
      staminaDrainMultiplier: clamp(
        (base.staminaDrainMultiplier ?? 1) * unlimited.staminaDrainMultiplier,
        0.84,
        1.22
      ),
      injuryRiskMultiplier: clamp(
        (base.injuryRiskMultiplier ?? 1) * unlimited.injuryRiskMultiplier,
        0.75,
        1.35
      ),
      cardRiskMultiplier: clamp(
        (base.cardRiskMultiplier ?? 1) * unlimited.cardRiskMultiplier,
        0.75,
        1.38
      ),
    };
  };

  const homeCatalogMerged = mergeUnlimitedTraitsIntoCatalog(
    homeCatalogEffects,
    home
  );
  const awayCatalogMerged = mergeUnlimitedTraitsIntoCatalog(
    awayCatalogEffects,
    away
  );
  Object.assign(homeCatalogEffects, homeCatalogMerged);
  Object.assign(awayCatalogEffects, awayCatalogMerged);
  const homeInfraEffects = aggregateCatalogEffectsForIds(
    collectClubActiveCatalogTraitIds({
      clubId: home.id,
      clubName: home.name,
      supporterFanaticism:
        home.supporterFanaticism ?? supporterImpact.homeProfile.fanaticismIndex,
      marketTier: home.marketTier,
      presidentTraitIds: (home.presidentTraits ?? []).map((t) => t.id),
    })
  );
  const awayInfraEffects = aggregateCatalogEffectsForIds(
    collectClubActiveCatalogTraitIds({
      clubId: away.id,
      clubName: away.name,
      supporterFanaticism:
        away.supporterFanaticism ?? supporterImpact.awayProfile.fanaticismIndex,
      marketTier: away.marketTier,
      presidentTraitIds: (away.presidentTraits ?? []).map((t) => t.id),
    })
  );

  const rivalry = evaluateClubRivalry(
    { id: home.id, name: home.name },
    { id: away.id, name: away.name }
  );

  const headToHead = evaluateSeasonHeadToHead(
    home.id,
    home.name,
    away.id,
    away.name,
    seasonMeetings,
    allTimeRecord
  );

  const homePhilosophy = evaluateClubPhilosophyAlignment({
    clubId: home.id,
    clubName: home.name,
    formation: home.formation,
    strategy: home.strategy,
    coach: home.coach,
  });
  const awayPhilosophy = evaluateClubPhilosophyAlignment({
    clubId: away.id,
    clubName: away.name,
    formation: away.formation,
    strategy: away.strategy,
    coach: away.coach,
  });

  const homeLeadership = resolveClubLeadership(
    home.startingXI,
    home.captainId,
    home.viceCaptainId
  );
  const awayLeadership = resolveClubLeadership(
    away.startingXI,
    away.captainId,
    away.viceCaptainId
  );

  const isDerbyObserverPressure =
    rivalry.intensity === 'HISTORIC_DERBY' ||
    rivalry.intensity === 'FIERCE_RIVALRY';
  const isTopTableDuel =
    Boolean(home.isTopTableDuel || away.isTopTableDuel) ||
    ((home.leagueRank ?? 99) <= 4 && (away.leagueRank ?? 99) <= 4);
  const isHighPressureObserverMatch =
    isDerbyObserverPressure || isTopTableDuel;

  const homeEvaluatedXI = evaluateStartingXI(
    home.startingXI,
    home.formation,
    home.coach,
    home.strategy,
    home.consecutiveStrategyWeeks ?? 2,
    home.captainId,
    home.viceCaptainId,
    {
      isHome: true,
      homeCrowdOvrBoost: supporterImpact.homeCrowdOvrBoost,
      visitorIntimidationOvrPenalty: 0,
    },
    homePhilosophy,
    {
      isDerbyOrRivalry: isDerbyObserverPressure,
      isTopTableDuel,
      previousStarterIds: home.previousStarterIds,
      tacticChangedThisWeek:
        home.tacticChangedThisWeek ??
        Boolean(home.lastStrategyId && home.lastStrategyId !== home.strategy.id),
      isGamer: home.isGamer,
      nextMatchHarmonyBonus: home.nextMatchHarmonyBonus,
      nextMatchOvrTempBonus: home.nextMatchOvrTempBonus,
    }
  );
  const awayEvaluatedXI = evaluateStartingXI(
    away.startingXI,
    away.formation,
    away.coach,
    away.strategy,
    away.consecutiveStrategyWeeks ?? 2,
    away.captainId,
    away.viceCaptainId,
    {
      isHome: false,
      homeCrowdOvrBoost: 0,
      visitorIntimidationOvrPenalty: supporterImpact.visitorIntimidationOvrPenalty,
    },
    awayPhilosophy,
    {
      isDerbyOrRivalry: isDerbyObserverPressure,
      isTopTableDuel,
      previousStarterIds: away.previousStarterIds,
      tacticChangedThisWeek:
        away.tacticChangedThisWeek ??
        Boolean(away.lastStrategyId && away.lastStrategyId !== away.strategy.id),
      isGamer: away.isGamer,
      nextMatchHarmonyBonus: away.nextMatchHarmonyBonus,
      nextMatchOvrTempBonus: away.nextMatchOvrTempBonus,
    }
  );

  // Pada laga derbi/rivalitas panas, pemain berjiwa pemimpin mendapat dorongan fokus ekstra
  if (rivalry.isRivalry && rivalry.leadershipFocusBonus > 0) {
    for (const s of homeEvaluatedXI) {
      if (s.isCaptain || s.isViceCaptain) {
        s.effectiveOvr += rivalry.leadershipFocusBonus;
      }
    }
    for (const s of awayEvaluatedXI) {
      if (s.isCaptain || s.isViceCaptain) {
        s.effectiveOvr += rivalry.leadershipFocusBonus;
      }
    }
  }

  const rawHomeTacticEval = evaluateTacticalTriangle(
    home.coach,
    home.formation,
    home.strategy,
    quantumMatrix,
    homePhilosophy,
    pitchAndWeather,
    home.startingXI,
    isHighPressureObserverMatch,
    true
  );
  const homeTacticEval = {
    ...rawHomeTacticEval,
    coachMultiplier: clamp(
      rawHomeTacticEval.coachMultiplier + clamp(home.campTacticalBonus ?? 0, 0, 0.04),
      0.75,
      1.16
    ),
  };
  const rawAwayTacticEval = evaluateTacticalTriangle(
    away.coach,
    away.formation,
    away.strategy,
    quantumMatrix,
    awayPhilosophy,
    pitchAndWeather,
    away.startingXI,
    isHighPressureObserverMatch,
    false
  );
  const awayTacticEval = {
    ...rawAwayTacticEval,
    coachMultiplier: clamp(
      rawAwayTacticEval.coachMultiplier + clamp(away.campTacticalBonus ?? 0, 0, 0.04),
      0.75,
      1.16
    ),
  };

  const baseHomeAggression = computeClubAggressionProfile(
    home.coach,
    home.strategy,
    homeEvaluatedXI
  );
  const baseAwayAggression = computeClubAggressionProfile(
    away.coach,
    away.strategy,
    awayEvaluatedXI
  );
  const activeDynamicRivalryMod = home.rivalryModifiers?.hasRivalry
    ? home.rivalryModifiers
    : away.rivalryModifiers?.hasRivalry
      ? away.rivalryModifiers
      : undefined;
  const dynamicRivalryCardMult = activeDynamicRivalryMod
    ? activeDynamicRivalryMod.cardRiskMultiplier
    : 1.0;
  const dynamicRivalryXgMult = activeDynamicRivalryMod
    ? activeDynamicRivalryMod.intensityXgBoost
    : 1.0;
  const dynamicRivalryEnergyBoost = activeDynamicRivalryMod
    ? activeDynamicRivalryMod.stadiumEnergyBoost
    : 0;

  const aggressionTensionBoost =
    (rivalry.isRivalry ? rivalry.aggressionBoost : 0) +
    (headToHead.revengeSeekerSide !== 'NONE' ? 2 : 0) +
    Math.round(dynamicRivalryEnergyBoost * 0.35);
  const homeAggression: ClubAggressionProfile =
    aggressionTensionBoost > 0
      ? {
          ...baseHomeAggression,
          overallAggression: clamp(
            baseHomeAggression.overallAggression + aggressionTensionBoost,
            20,
            99
          ),
        }
      : baseHomeAggression;
  const awayAggression: ClubAggressionProfile =
    aggressionTensionBoost > 0
      ? {
          ...baseAwayAggression,
          overallAggression: clamp(
            baseAwayAggression.overallAggression + aggressionTensionBoost,
            20,
            99
          ),
        }
      : baseAwayAggression;

  const effectiveHomeAdvantage = clamp(
    supporterImpact.homeAdvantageMultiplier +
      homeInfraEffects.homeCrowdAdvantageBonus * 0.4 +
      (home.rivalryModifiers?.hasRivalry
        ? home.rivalryModifiers.stadiumEnergyBoost * 0.0018
        : 0),
    0.96,
    1.12
  );

  const h2h = computeFourZoneDuels(
    homeEvaluatedXI,
    awayEvaluatedXI,
    home.formation,
    away.formation,
    home.strategy,
    away.strategy,
    homeTacticEval.coachMultiplier,
    awayTacticEval.coachMultiplier,
    effectiveHomeAdvantage
  );

  const decoherenceFactor = computeTacticalDecoherence(
    home.consecutiveStrategyWeeks ?? 0,
    away.consecutiveStrategyWeeks ?? 0,
    homeLeadership.decoherenceResistance,
    awayLeadership.decoherenceResistance
  );

  const baseMatrixPhase =
    quantumMatrix.phaseDiffMatrix[home.strategy.id]?.[away.strategy.id] ?? 1.5708;
  const revengePhaseShift =
    headToHead.revengeSeekerSide === 'HOME'
      ? headToHead.revengePhaseBonus
      : headToHead.revengeSeekerSide === 'AWAY'
        ? -headToHead.revengePhaseBonus
        : 0;
  const effectivePhaseRad = clamp(
    baseMatrixPhase +
      (homeTacticEval.phaseShiftRad - awayTacticEval.phaseShiftRad) +
      revengePhaseShift,
    0.1,
    Math.PI - 0.1
  );

  const preMatchQuantum = computePreMatchQuantumProbabilities(
    h2h.homeWeightedRating,
    h2h.awayWeightedRating,
    effectivePhaseRad,
    decoherenceFactor
  );

  const preGoalHomeAvgOvr = average(homeEvaluatedXI.map((s) => s.player.baseOvr));
  const preGoalAwayAvgOvr = average(awayEvaluatedXI.map((s) => s.player.baseOvr));
  let rivalryImpact = evaluateRivalryMatchImpact({
    rivalry,
    homeAvgOvr: preGoalHomeAvgOvr,
    awayAvgOvr: preGoalAwayAvgOvr,
    homeAvgAggression: homeAggression.overallAggression,
    awayAvgAggression: awayAggression.overallAggression,
    homeStrategyId: home.strategy.id,
    awayStrategyId: away.strategy.id,
    tightScoreAt60: false,
    revengeSeekerSide: headToHead.revengeSeekerSide,
  });

  const homeEvents = evaluateQuantumDisciplineAndInjuries(
    homeEvaluatedXI,
    home.id,
    home.strategy,
    homeLeadership,
    homeAggression,
    away.id,
    awayAggression,
    {
      yellowCardMultiplier:
        rivalryImpact.yellowCardMultiplier * dynamicRivalryCardMult,
      isHighCardWarzone:
        rivalryImpact.isHighCardWarzone || dynamicRivalryCardMult >= 1.25,
      secondYellowChanceBonus: rivalryImpact.secondYellowChanceBonus,
    },
    pitchAndWeather,
    rivalry.isRivalry || Boolean(activeDynamicRivalryMod),
    home.coach.traits ?? [],
    home.campInjuryReduction ?? 0,
    homeInfraEffects.injuryRiskMultiplier,
    homeInfraEffects.cardRiskMultiplier
  );
  const awayEvents = evaluateQuantumDisciplineAndInjuries(
    awayEvaluatedXI,
    away.id,
    away.strategy,
    awayLeadership,
    awayAggression,
    home.id,
    homeAggression,
    {
      yellowCardMultiplier:
        rivalryImpact.yellowCardMultiplier * dynamicRivalryCardMult,
      isHighCardWarzone:
        rivalryImpact.isHighCardWarzone || dynamicRivalryCardMult >= 1.25,
      secondYellowChanceBonus: rivalryImpact.secondYellowChanceBonus,
    },
    pitchAndWeather,
    rivalry.isRivalry || Boolean(activeDynamicRivalryMod),
    away.coach.traits ?? [],
    away.campInjuryReduction ?? 0,
    awayInfraEffects.injuryRiskMultiplier,
    awayInfraEffects.cardRiskMultiplier
  );
  const events: DisciplineInjuryEvent[] = [...homeEvents, ...awayEvents].sort(
    (a, b) => a.minute - b.minute
  );

  const homeSubFlow = executeInMatchAutomaticSubstitutions({
    club: home,
    evaluatedXI: homeEvaluatedXI,
    teamEvents: homeEvents,
    captainId: home.captainId,
    viceCaptainId: home.viceCaptainId,
  });
  const awaySubFlow = executeInMatchAutomaticSubstitutions({
    club: away,
    evaluatedXI: awayEvaluatedXI,
    teamEvents: awayEvents,
    captainId: away.captainId,
    viceCaptainId: away.viceCaptainId,
  });
  const substitutions: MatchSubstitutionEvent[] = [
    ...homeSubFlow.substitutions,
    ...awaySubFlow.substitutions,
  ].sort((a, b) => a.minute - b.minute);

  // --- INISIALISASI 90-MINUTE ACTIVE SQUAD TRACKER & SINKRONISASI KIPER DARURAT ---
  const homeTeamCtx = buildMatchTeamContextFromEvaluated(home, homeEvaluatedXI);
  const awayTeamCtx = buildMatchTeamContextFromEvaluated(away, awayEvaluatedXI);

  const applyCardOnTeamContext = (params: {
    club: ClubSetup;
    ctx: MatchTeamContext;
    allParticipants: EvaluatedPlayerSlot[];
    ev: DisciplineInjuryEvent;
  }) => {
    const { club, ctx, allParticipants, ev } = params;
    const benchDynasty = (club.bench ?? []).map((p) =>
      toDynastyPlayerEntityFromEnginePlayer(p)
    );
    const cardRes = recordCardOnActivePlayer({
      context: ctx,
      minute: ev.minute,
      playerId: ev.playerId,
      cardType:
        ev.type === 'RED_CARD'
          ? ev.isSecondYellow
            ? 'SECOND_YELLOW'
            : 'RED'
          : 'YELLOW',
      benchCandidates: benchDynasty,
    });

    if (cardRes.isSentOff && ev.type === 'YELLOW_CARD') {
      ev.type = 'RED_CARD';
      ev.isSecondYellow = true;
      ev.suspendedNextWeek = true;
      const slot = allParticipants.find((s) => s.player.id === ev.playerId);
      if (slot) slot.exitedMinute = Math.min(slot.exitedMinute, ev.minute);
    }

    if (cardRes.emergencyGkSub) {
      const { outOutfieldId, outOutfieldName, gkInId, gkInName } =
        cardRes.emergencyGkSub;
      const outSlot = allParticipants.find((s) => s.player.id === outOutfieldId);
      const gkPlayer = (club.bench ?? []).find((p) => p.id === gkInId);
      if (outSlot && gkPlayer) {
        outSlot.exitedMinute = ev.minute;
        const gkTargetSlot: EvaluatedPlayerSlot = {
          ...outSlot,
          assignedPos: 'GK',
          zone: 'GK',
          slotIndex: 0,
        };
        const emergencySlot = createSubEvaluatedSlot({
          club,
          starterSlot: gkTargetSlot,
          replacement: gkPlayer,
          enteredMinute: ev.minute,
          captainId: club.captainId,
          viceCaptainId: club.viceCaptainId,
        });
        allParticipants.push(emergencySlot);
        const newSub: MatchSubstitutionEvent = {
          minute: ev.minute,
          teamId: club.id,
          playerOutId: outOutfieldId,
          playerOutName: outOutfieldName,
          playerOutPos: outSlot.assignedPos,
          playerInId: gkInId,
          playerInName: gkInName,
          playerInPos: 'GK',
          reason: 'TACTICAL',
        };
        substitutions.push(newSub);
        substitutions.sort((a, b) => a.minute - b.minute);
      }
    } else if (cardRes.actingGoalkeeper && cardRes.isSentOff) {
      const promotedSlot = allParticipants.find(
        (s) => s.player.id === cardRes.actingGoalkeeper?.player.id
      );
      if (promotedSlot) {
        promotedSlot.assignedPos = 'GK';
        promotedSlot.zone = 'GK';
      }
    }
  };

  const syncContextTimelineChronologically = (
    club: ClubSetup,
    ctx: MatchTeamContext,
    allParticipants: EvaluatedPlayerSlot[],
    teamSubs: MatchSubstitutionEvent[],
    teamEvents: DisciplineInjuryEvent[]
  ) => {
    const timelineOps: Array<
      | { minute: number; kind: 'SUB'; sub: MatchSubstitutionEvent }
      | { minute: number; kind: 'CARD_OR_INJURY'; ev: DisciplineInjuryEvent }
    > = [
      ...teamSubs.map((sub) => ({ minute: sub.minute, kind: 'SUB' as const, sub })),
      ...teamEvents
        .filter(
          (e) =>
            e.type === 'YELLOW_CARD' ||
            e.type === 'RED_CARD' ||
            e.type === 'INJURY'
        )
        .map((ev) => ({ minute: ev.minute, kind: 'CARD_OR_INJURY' as const, ev })),
    ].sort((a, b) => a.minute - b.minute);

    const benchDynasty = (club.bench ?? []).map((p) =>
      toDynastyPlayerEntityFromEnginePlayer(p)
    );
    const orphanedEvents = new Set<DisciplineInjuryEvent>();

    for (const op of timelineOps) {
      if (op.kind === 'SUB') {
        const subSlot = allParticipants.find((p) => p.player.id === op.sub.playerInId);
        const inEntity = subSlot
          ? toDynastyPlayerEntityFromEnginePlayer(subSlot.player)
          : benchDynasty.find((b) => b.id === op.sub.playerInId);
        if (inEntity) {
          executeControlledSubstitution({
            context: ctx,
            minute: op.sub.minute,
            outPlayerId: op.sub.playerOutId,
            inPlayer: inEntity,
            assignedPositionOverride: op.sub.playerInPos as TacticalPosition,
          });
        }
      } else {
        const activeAtMin = getActivePitchPlayersAtMinute(ctx, op.ev.minute);
        const activeIds = new Set(activeAtMin.map((p) => p.player.id));
        if (!activeIds.has(op.ev.playerId)) {
          const fallbackCandidates = activeAtMin.filter(
            (p) => !p.isActingGoalkeeper && p.assignedPosition !== 'GK'
          );
          const fallbackPool =
            fallbackCandidates.length > 0 ? fallbackCandidates : activeAtMin;
          const replacementTarget =
            fallbackPool[Math.floor(Math.random() * Math.max(1, fallbackPool.length))];
          if (!replacementTarget) {
            orphanedEvents.add(op.ev);
            continue;
          }
          op.ev.playerId = replacementTarget.player.id;
          op.ev.playerName = replacementTarget.player.name;
          if (op.ev.type === 'RED_CARD') {
            const slot = allParticipants.find(
              (s) => s.player.id === replacementTarget.player.id
            );
            if (slot) slot.exitedMinute = Math.min(slot.exitedMinute, op.ev.minute);
          }
        }

        if (op.ev.type === 'YELLOW_CARD' || op.ev.type === 'RED_CARD') {
          applyCardOnTeamContext({
            club,
            ctx,
            allParticipants,
            ev: op.ev,
          });
        }
      }
    }

    if (orphanedEvents.size > 0) {
      for (let i = teamEvents.length - 1; i >= 0; i--) {
        if (orphanedEvents.has(teamEvents[i])) teamEvents.splice(i, 1);
      }
      for (let i = events.length - 1; i >= 0; i--) {
        if (orphanedEvents.has(events[i])) events.splice(i, 1);
      }
    }
  };

  syncContextTimelineChronologically(
    home,
    homeTeamCtx,
    homeSubFlow.allParticipants,
    homeSubFlow.substitutions,
    homeEvents
  );
  syncContextTimelineChronologically(
    away,
    awayTeamCtx,
    awaySubFlow.allParticipants,
    awaySubFlow.substitutions,
    awayEvents
  );

  const causalFlow = computeCausalMatchFlow({
    home,
    away,
    homeEvaluatedXI,
    awayEvaluatedXI,
    homeCoachMultiplier: homeTacticEval.coachMultiplier,
    awayCoachMultiplier: awayTacticEval.coachMultiplier,
    homeAggression,
    awayAggression,
    interferenceCosine: preMatchQuantum.interferenceCosine,
    h2h,
    events,
    rivalryImpact,
    pitchAndWeather,
    isHighPressureObserverMatch,
    homeCatalogEffects,
    awayCatalogEffects,
    homeInfraEffects,
    awayInfraEffects,
  });

  const homeOutfieldAttAvg = average(
    homeEvaluatedXI
      .filter(
        (s) =>
          s.assignedPos !== 'GK' &&
          (s.zone.startsWith('ATT') || s.zone === 'MID_CENTER')
      )
      .map((s) => s.effectiveOvr)
  );
  const awayOutfieldAttAvg = average(
    awayEvaluatedXI
      .filter(
        (s) =>
          s.assignedPos !== 'GK' &&
          (s.zone.startsWith('ATT') || s.zone === 'MID_CENTER')
      )
      .map((s) => s.effectiveOvr)
  );

  const homeAvgStam = average(
    homeEvaluatedXI.filter((s) => s.assignedPos !== 'GK').map((s) => s.player.stamina)
  );
  const awayAvgStam = average(
    awayEvaluatedXI.filter((s) => s.assignedPos !== 'GK').map((s) => s.player.stamina)
  );

  let homeTunnelGoals = 0;
  let awayTunnelGoals = 0;
  if (
    causalFlow.home.shotsOnTarget > 0 &&
    checkQuantumTunnelingGoal(
      homeOutfieldAttAvg,
      causalFlow.away.gkEffectiveOvr,
      homeAvgStam,
      home.strategy.quantumParams.tunnelKappa
    )
  ) {
    homeTunnelGoals = 1;
  }
  if (
    causalFlow.away.shotsOnTarget > 0 &&
    checkQuantumTunnelingGoal(
      awayOutfieldAttAvg,
      causalFlow.home.gkEffectiveOvr,
      awayAvgStam,
      away.strategy.quantumParams.tunnelKappa
    )
  ) {
    awayTunnelGoals = 1;
  }

  // 3. Terowongan Kuantum Penembus Parkir Bus / Catenaccio (7%-12% peluang tembakan terblokir menembus barikade)
  if (
    homeTunnelGoals === 0 &&
    (causalFlow.home.tunnelBreakthroughProb ?? 0) > 0 &&
    causalFlow.home.shots >= 3
  ) {
    const blockedShotEstimate = Math.max(
      1,
      Math.round((causalFlow.home.shots - causalFlow.home.shotsOnTarget) * 0.42)
    );
    for (let b = 0; b < blockedShotEstimate; b++) {
      if (Math.random() < (causalFlow.home.tunnelBreakthroughProb ?? 0)) {
        homeTunnelGoals = 1;
        if (causalFlow.home.shotsOnTarget < causalFlow.home.shots) {
          causalFlow.home.shotsOnTarget += 1;
        }
        break;
      }
    }
  }
  if (
    awayTunnelGoals === 0 &&
    (causalFlow.away.tunnelBreakthroughProb ?? 0) > 0 &&
    causalFlow.away.shots >= 3
  ) {
    const blockedShotEstimate = Math.max(
      1,
      Math.round((causalFlow.away.shots - causalFlow.away.shotsOnTarget) * 0.42)
    );
    for (let b = 0; b < blockedShotEstimate; b++) {
      if (Math.random() < (causalFlow.away.tunnelBreakthroughProb ?? 0)) {
        awayTunnelGoals = 1;
        if (causalFlow.away.shotsOnTarget < causalFlow.away.shots) {
          causalFlow.away.shotsOnTarget += 1;
        }
        break;
      }
    }
  }

  const homeStratGoalProf = STRATEGY_GOAL_PROFILE[home.strategy.id] ?? {
    attackFactor: 1.0,
    defenseLeakFactor: 1.0,
  };
  const awayStratGoalProf = STRATEGY_GOAL_PROFILE[away.strategy.id] ?? {
    attackFactor: 1.0,
    defenseLeakFactor: 1.0,
  };

  const homeTraitFactor = clamp(
    (1 + homeInfraEffects.xgAttackDelta * 0.5) *
      (1 + awayInfraEffects.xgDefenseDelta * 0.5) +
      homeCatalogEffects.setPieceBonus * 0.001,
    0.96,
    1.045
  );
  const awayTraitFactor = clamp(
    (1 + awayInfraEffects.xgAttackDelta * 0.5) *
      (1 + homeInfraEffects.xgDefenseDelta * 0.5) +
      awayCatalogEffects.setPieceBonus * 0.001,
    0.96,
    1.045
  );
  const homeTraitShotEdge = clamp(
    homeTraitFactor * dynamicRivalryXgMult,
    0.88,
    1.18
  );
  const awayTraitShotEdge = clamp(
    awayTraitFactor * dynamicRivalryXgMult,
    0.88,
    1.18
  );

  const pHomeShotBeatsGk = clamp(
    (0.215 *
      homeStratGoalProf.attackFactor *
      awayStratGoalProf.defenseLeakFactor +
      h2h.homeAttackVsAwayDefDelta * 0.0055 +
      (causalFlow.home.avgHarmony - 65) * 0.0014 +
      (causalFlow.home.avgMorale - 68) * 0.001 +
      preMatchQuantum.interferenceCosine * 0.018 -
      (causalFlow.away.gkEffectiveOvr - 76) * 0.0075) *
      causalFlow.home.longShotDangerMultiplier *
      homeTraitShotEdge,
    0.09,
    0.45
  );

  const pAwayShotBeatsGk = clamp(
    (0.215 *
      awayStratGoalProf.attackFactor *
      homeStratGoalProf.defenseLeakFactor +
      h2h.awayAttackVsHomeDefDelta * 0.0055 +
      (causalFlow.away.avgHarmony - 65) * 0.0014 +
      (causalFlow.away.avgMorale - 68) * 0.001 -
      preMatchQuantum.interferenceCosine * 0.018 -
      (causalFlow.home.gkEffectiveOvr - 76) * 0.0075) *
      causalFlow.away.longShotDangerMultiplier *
      awayTraitShotEdge,
    0.09,
    0.45
  );

  // ========================================================================
  // SIMULASI 3 INTERVAL (1-45', 46-70', 71-90+') & ADAPTASI TAKTIK PELATIH
  // ========================================================================
  const splitIntoThreeIntervals = (total: number): [number, number, number] => {
    if (total <= 0) return [0, 0, 0];
    const i1 = Math.round(total * 0.44);
    const i2 = Math.round(total * 0.30);
    const i3 = Math.max(0, total - i1 - i2);
    return [i1, i2, i3];
  };

  const toEnginePlayers = (slots: EvaluatedPlayerSlot[]): EnginePlayerInput[] =>
    slots.map((s) => ({
      id: s.player.id,
      name: s.player.name,
      primaryPos: s.player.primaryPos,
      secondaryPos: s.player.secondaryPos,
      baseOvr: s.player.baseOvr,
      stamina: s.player.stamina,
      assignedPos: s.assignedPos,
    }));

  const buildRemainingBench = (
    club: ClubSetup,
    teamSubs: MatchSubstitutionEvent[],
    atMinute: number
  ): EnginePlayerInput[] => {
    const usedIds = new Set(
      teamSubs.filter((sub) => sub.minute <= atMinute).map((sub) => sub.playerInId)
    );
    return (club.bench ?? [])
      .filter((p) => !usedIds.has(p.id))
      .map((p) => ({
        id: p.id,
        name: p.name,
        primaryPos: p.primaryPos,
        secondaryPos: p.secondaryPos,
        baseOvr: p.baseOvr,
        stamina: p.stamina,
      }));
  };

  const countTeamRedsUpTo = (teamId: string, atMinute: number): number =>
    events.filter(
      (e) => e.teamId === teamId && e.type === 'RED_CARD' && e.minute <= atMinute
    ).length;

  let currentHomeFormation: FormationId = home.formation.id;
  let currentAwayFormation: FormationId = away.formation.id;
  let currentHomeStrategyId: string = home.strategy.id;
  let currentAwayStrategyId: string = away.strategy.id;
  let currentHomePhilosophy: PlayingPhilosophyId =
    STRATEGY_ID_TO_PHILOSOPHY[home.strategy.id] ?? home.strategy.name;
  let currentAwayPhilosophy: PlayingPhilosophyId =
    STRATEGY_ID_TO_PHILOSOPHY[away.strategy.id] ?? away.strategy.name;

  let homeExecMult = 1;
  let awayExecMult = 1;

  const computeIntervalEffectiveStrength = (
    baseRating: number,
    ownForm: FormationId,
    oppForm: FormationId,
    ownStratId: string,
    execMult: number,
    activeRedCards = 0
  ): number => {
    const formEdge = FORMATION_MATRIX[ownForm]?.[oppForm] ?? 0;
    const stratAttack = STRATEGY_GOAL_PROFILE[ownStratId]?.attackFactor ?? 1;
    const redPenalty = Math.pow(0.86, Math.max(0, activeRedCards));
    return Number(
      (baseRating * (1 + formEdge) * (0.94 + stratAttack * 0.06) * execMult * redPenalty).toFixed(2)
    );
  };

  const computeIntervalShotProb = (
    isHome: boolean,
    ownForm: FormationId,
    oppForm: FormationId,
    ownStratId: string,
    oppStratId: string,
    execMult: number,
    activeRedCards = 0
  ): number => {
    const ownProf = STRATEGY_GOAL_PROFILE[ownStratId] ?? {
      attackFactor: 1.0,
      defenseLeakFactor: 1.0,
    };
    const oppProf = STRATEGY_GOAL_PROFILE[oppStratId] ?? {
      attackFactor: 1.0,
      defenseLeakFactor: 1.0,
    };
    const formEdge = FORMATION_MATRIX[ownForm]?.[oppForm] ?? 0;
    const redPenalty = Math.pow(0.86, Math.max(0, activeRedCards));
    const baseProb = isHome
      ? (0.215 * ownProf.attackFactor * oppProf.defenseLeakFactor +
          h2h.homeAttackVsAwayDefDelta * 0.0055 +
          (causalFlow.home.avgHarmony - 65) * 0.0014 +
          (causalFlow.home.avgMorale - 68) * 0.001 +
          preMatchQuantum.interferenceCosine * 0.018 -
          (causalFlow.away.gkEffectiveOvr - 76) * 0.0075) *
        causalFlow.home.longShotDangerMultiplier
      : (0.215 * ownProf.attackFactor * oppProf.defenseLeakFactor +
          h2h.awayAttackVsHomeDefDelta * 0.0055 +
          (causalFlow.away.avgHarmony - 65) * 0.0014 +
          (causalFlow.away.avgMorale - 68) * 0.001 -
          preMatchQuantum.interferenceCosine * 0.018 -
          (causalFlow.home.gkEffectiveOvr - 76) * 0.0075) *
        causalFlow.away.longShotDangerMultiplier;
    return clamp(
      baseProb *
        (1 + formEdge) *
        execMult *
        redPenalty *
        (isHome ? homeTraitShotEdge : awayTraitShotEdge),
      0.07,
      0.48
    );
  };

  const [homeSotI1, homeSotI2, homeSotI3] = splitIntoThreeIntervals(
    causalFlow.home.shotsOnTarget
  );
  const [awaySotI1, awaySotI2, awaySotI3] = splitIntoThreeIntervals(
    causalFlow.away.shotsOnTarget
  );

  const tacticalShifts: MatchTimelineEvent[] = [];
  const intervalTraces: IntervalSimulationTrace[] = [];

  const homeCoachInput: EngineClubMatchInput = {
    id: home.id,
    name: home.name,
    shortName: home.shortName,
    isHome: true,
    coach: {
      name: home.coach.name,
      tacticalRating: home.coach.rating,
      preferredPhilosophy:
        STRATEGY_ID_TO_PHILOSOPHY[home.coach.preferredTactic] ?? home.strategy.name,
      preferredFormations: home.coach.preferredFormations,
    },
  };
  const awayCoachInput: EngineClubMatchInput = {
    id: away.id,
    name: away.name,
    shortName: away.shortName,
    isHome: false,
    coach: {
      name: away.coach.name,
      tacticalRating: away.coach.rating,
      preferredPhilosophy:
        STRATEGY_ID_TO_PHILOSOPHY[away.coach.preferredTactic] ?? away.strategy.name,
      preferredFormations: away.coach.preferredFormations,
    },
  };

  // --- Interval 1 (1-45') ---
  let homeGoalsI1 = 0;
  for (let i = 0; i < homeSotI1; i++) {
    if (Math.random() < pHomeShotBeatsGk) homeGoalsI1++;
  }
  let awayGoalsI1 = 0;
  for (let i = 0; i < awaySotI1; i++) {
    if (Math.random() < pAwayShotBeatsGk) awayGoalsI1++;
  }

  intervalTraces.push({
    interval: '1-45',
    homeActiveFormation: currentHomeFormation,
    awayActiveFormation: currentAwayFormation,
    homeActivePhilosophy: currentHomePhilosophy,
    awayActivePhilosophy: currentAwayPhilosophy,
    homeGoals: homeGoalsI1,
    awayGoals: awayGoalsI1,
    homeEffectiveStrength: computeIntervalEffectiveStrength(
      h2h.homeWeightedRating,
      currentHomeFormation,
      currentAwayFormation,
      currentHomeStrategyId,
      homeExecMult,
      countTeamRedsUpTo(home.id, 45)
    ),
    awayEffectiveStrength: computeIntervalEffectiveStrength(
      h2h.awayWeightedRating,
      currentAwayFormation,
      currentHomeFormation,
      currentAwayStrategyId,
      awayExecMult,
      countTeamRedsUpTo(away.id, 45)
    ),
    events: [],
  });

  // --- Evaluasi Turun Minum → Interval 2 (46-70') ---
  const i2Events: MatchTimelineEvent[] = [];
  const homeActiveAt45 = getActiveSlotsAtMinute(homeSubFlow.allParticipants, 45);
  const awayActiveAt45 = getActiveSlotsAtMinute(awaySubFlow.allParticipants, 45);
  const homeHalftimeAdapt = evaluateCoachMidMatchAdaptation({
    club: homeCoachInput,
    activePlayers: toEnginePlayers(homeActiveAt45),
    remainingBench: buildRemainingBench(home, homeSubFlow.substitutions, 45),
    currentFormation: currentHomeFormation,
    currentPhilosophy: currentHomePhilosophy,
    opponentFormation: currentAwayFormation,
    opponentPhilosophy: currentAwayPhilosophy,
    goalDiff: homeGoalsI1 - awayGoalsI1,
    redCardsCount: countTeamRedsUpTo(home.id, 45),
    interval: '46-70',
    rng: Math.random,
  });
  const awayHalftimeAdapt = evaluateCoachMidMatchAdaptation({
    club: awayCoachInput,
    activePlayers: toEnginePlayers(awayActiveAt45),
    remainingBench: buildRemainingBench(away, awaySubFlow.substitutions, 45),
    currentFormation: currentAwayFormation,
    currentPhilosophy: currentAwayPhilosophy,
    opponentFormation: currentHomeFormation,
    opponentPhilosophy: currentHomePhilosophy,
    goalDiff: awayGoalsI1 - homeGoalsI1,
    redCardsCount: countTeamRedsUpTo(away.id, 45),
    interval: '46-70',
    rng: Math.random,
  });

  if (homeHalftimeAdapt.shouldShift) {
    currentHomeFormation = homeHalftimeAdapt.newFormation;
    currentHomePhilosophy = homeHalftimeAdapt.newPhilosophy;
    currentHomeStrategyId = homeHalftimeAdapt.newStrategyId;
    homeExecMult = homeHalftimeAdapt.executionMultiplier;
    const shiftEv: MatchTimelineEvent = {
      minute: homeHalftimeAdapt.minute,
      type: 'TACTICAL_SHIFT',
      teamId: home.id,
      side: 'HOME',
      detailBadge: homeHalftimeAdapt.detailBadge,
      headline: homeHalftimeAdapt.headline,
      narrative: homeHalftimeAdapt.narrative,
      newFormation: currentHomeFormation,
      newPhilosophy: currentHomePhilosophy,
      executionMultiplier: homeExecMult,
      voiceEmotion: 'ANALYTICAL_TACTICS',
      voiceCueEn: `Big decision from the touchline now... || ${home.name} are switching to a ${formatFormationDisplay(currentHomeFormation)} shape. || Let's see if this tactical gamble shifts the momentum.`,
      animationCue: {
        pattern: 'TACTICAL_REORG',
        zone: 'MIDFIELD_CIRCLE',
        isLoftedBall: false,
      },
    };
    tacticalShifts.push(shiftEv);
    i2Events.push(shiftEv);
  }
  if (awayHalftimeAdapt.shouldShift) {
    currentAwayFormation = awayHalftimeAdapt.newFormation;
    currentAwayPhilosophy = awayHalftimeAdapt.newPhilosophy;
    currentAwayStrategyId = awayHalftimeAdapt.newStrategyId;
    awayExecMult = awayHalftimeAdapt.executionMultiplier;
    const shiftEv: MatchTimelineEvent = {
      minute: awayHalftimeAdapt.minute,
      type: 'TACTICAL_SHIFT',
      teamId: away.id,
      side: 'AWAY',
      detailBadge: awayHalftimeAdapt.detailBadge,
      headline: awayHalftimeAdapt.headline,
      narrative: awayHalftimeAdapt.narrative,
      newFormation: currentAwayFormation,
      newPhilosophy: currentAwayPhilosophy,
      executionMultiplier: awayExecMult,
      voiceEmotion: 'ANALYTICAL_TACTICS',
      voiceCueEn: `Big decision from the touchline now... || ${away.name} are switching to a ${formatFormationDisplay(currentAwayFormation)} shape. || Let's see if this tactical gamble shifts the momentum.`,
      animationCue: {
        pattern: 'TACTICAL_REORG',
        zone: 'MIDFIELD_CIRCLE',
        isLoftedBall: false,
      },
    };
    tacticalShifts.push(shiftEv);
    i2Events.push(shiftEv);
  }

  const homeI2CoachMods = computeCoachTraitModifiers({
    coachTraits: home.coach.traits ?? [],
    isBigMatchOrDerby: isHighPressureObserverMatch,
    isLeadingAtHalfTime: homeGoalsI1 > awayGoalsI1,
    isHomeMatch: true,
  });
  const awayI2CoachMods = computeCoachTraitModifiers({
    coachTraits: away.coach.traits ?? [],
    isBigMatchOrDerby: isHighPressureObserverMatch,
    isLeadingAtHalfTime: awayGoalsI1 > homeGoalsI1,
    isHomeMatch: false,
  });

  const userSupporterMood =
    away.isGamer && !home.isGamer ? away.supporterMood : home.supporterMood;
  let intervalMomentumState = createInitialMatchMomentumState(
    userSupporterMood ?? supporterImpact.effectiveMatchdayAtmosphere ?? 70
  );
  if (dynamicRivalryEnergyBoost > 0) {
    intervalMomentumState = {
      ...intervalMomentumState,
      stadiumEnergy: clamp(
        intervalMomentumState.stadiumEnergy + dynamicRivalryEnergyBoost,
        0,
        100
      ),
    };
  }
  if (homeGoalsI1 !== awayGoalsI1) {
    intervalMomentumState = {
      ...intervalMomentumState,
      userMomentum: clamp((homeGoalsI1 - awayGoalsI1) * 12, -50, 50),
      opponentComposure: clamp(75 - (homeGoalsI1 - awayGoalsI1) * 7, 20, 100),
    };
  }
  const i2MomMult = getLiveMomentumXgMultiplier(intervalMomentumState);

  const pHomeI2 = clamp(
    (computeIntervalShotProb(
      true,
      currentHomeFormation,
      currentAwayFormation,
      currentHomeStrategyId,
      currentAwayStrategyId,
      homeExecMult,
      countTeamRedsUpTo(home.id, 70)
    ) *
      i2MomMult.userXgMultiplier) /
      awayI2CoachMods.defensiveHoldMult,
    0.07,
    0.48
  );
  const pAwayI2 = clamp(
    (computeIntervalShotProb(
      false,
      currentAwayFormation,
      currentHomeFormation,
      currentAwayStrategyId,
      currentHomeStrategyId,
      awayExecMult,
      countTeamRedsUpTo(away.id, 70)
    ) *
      i2MomMult.opponentXgMultiplier) /
      homeI2CoachMods.defensiveHoldMult,
    0.07,
    0.48
  );
  let homeGoalsI2 = 0;
  for (let i = 0; i < homeSotI2; i++) {
    if (Math.random() < pHomeI2) homeGoalsI2++;
  }
  let awayGoalsI2 = 0;
  for (let i = 0; i < awaySotI2; i++) {
    if (Math.random() < pAwayI2) awayGoalsI2++;
  }

  intervalTraces.push({
    interval: '46-70',
    homeActiveFormation: currentHomeFormation,
    awayActiveFormation: currentAwayFormation,
    homeActivePhilosophy: currentHomePhilosophy,
    awayActivePhilosophy: currentAwayPhilosophy,
    homeGoals: homeGoalsI2,
    awayGoals: awayGoalsI2,
    homeEffectiveStrength: computeIntervalEffectiveStrength(
      h2h.homeWeightedRating,
      currentHomeFormation,
      currentAwayFormation,
      currentHomeStrategyId,
      homeExecMult,
      countTeamRedsUpTo(home.id, 70)
    ),
    awayEffectiveStrength: computeIntervalEffectiveStrength(
      h2h.awayWeightedRating,
      currentAwayFormation,
      currentHomeFormation,
      currentAwayStrategyId,
      awayExecMult,
      countTeamRedsUpTo(away.id, 70)
    ),
    events: i2Events,
  });

  // --- Evaluasi Fase Akhir → Interval 3 (71-90+') ---
  const i3Events: MatchTimelineEvent[] = [];
  const homeActiveAt70 = getActiveSlotsAtMinute(homeSubFlow.allParticipants, 70);
  const awayActiveAt70 = getActiveSlotsAtMinute(awaySubFlow.allParticipants, 70);
  const homeGoalsAfter70 = homeGoalsI1 + homeGoalsI2;
  const awayGoalsAfter70 = awayGoalsI1 + awayGoalsI2;

  const homeLateAdapt = evaluateCoachMidMatchAdaptation({
    club: homeCoachInput,
    activePlayers: toEnginePlayers(homeActiveAt70),
    remainingBench: buildRemainingBench(home, homeSubFlow.substitutions, 70),
    currentFormation: currentHomeFormation,
    currentPhilosophy: currentHomePhilosophy,
    opponentFormation: currentAwayFormation,
    opponentPhilosophy: currentAwayPhilosophy,
    goalDiff: homeGoalsAfter70 - awayGoalsAfter70,
    redCardsCount: countTeamRedsUpTo(home.id, 70),
    interval: '71-90+',
    rng: Math.random,
  });
  const awayLateAdapt = evaluateCoachMidMatchAdaptation({
    club: awayCoachInput,
    activePlayers: toEnginePlayers(awayActiveAt70),
    remainingBench: buildRemainingBench(away, awaySubFlow.substitutions, 70),
    currentFormation: currentAwayFormation,
    currentPhilosophy: currentAwayPhilosophy,
    opponentFormation: currentHomeFormation,
    opponentPhilosophy: currentHomePhilosophy,
    goalDiff: awayGoalsAfter70 - homeGoalsAfter70,
    redCardsCount: countTeamRedsUpTo(away.id, 70),
    interval: '71-90+',
    rng: Math.random,
  });

  if (homeLateAdapt.shouldShift) {
    currentHomeFormation = homeLateAdapt.newFormation;
    currentHomePhilosophy = homeLateAdapt.newPhilosophy;
    currentHomeStrategyId = homeLateAdapt.newStrategyId;
    homeExecMult = homeLateAdapt.executionMultiplier;
    const shiftEv: MatchTimelineEvent = {
      minute: homeLateAdapt.minute,
      type: 'TACTICAL_SHIFT',
      teamId: home.id,
      side: 'HOME',
      detailBadge: homeLateAdapt.detailBadge,
      headline: homeLateAdapt.headline,
      narrative: homeLateAdapt.narrative,
      newFormation: currentHomeFormation,
      newPhilosophy: currentHomePhilosophy,
      executionMultiplier: homeExecMult,
      voiceEmotion: 'ANALYTICAL_TACTICS',
      voiceCueEn: `Big decision from the touchline now... || ${home.name} are switching to a ${formatFormationDisplay(currentHomeFormation)} shape. || Let's see if this tactical gamble shifts the momentum.`,
      animationCue: {
        pattern: 'TACTICAL_REORG',
        zone: 'MIDFIELD_CIRCLE',
        isLoftedBall: false,
      },
    };
    tacticalShifts.push(shiftEv);
    i3Events.push(shiftEv);
  }
  if (awayLateAdapt.shouldShift) {
    currentAwayFormation = awayLateAdapt.newFormation;
    currentAwayPhilosophy = awayLateAdapt.newPhilosophy;
    currentAwayStrategyId = awayLateAdapt.newStrategyId;
    awayExecMult = awayLateAdapt.executionMultiplier;
    const shiftEv: MatchTimelineEvent = {
      minute: awayLateAdapt.minute,
      type: 'TACTICAL_SHIFT',
      teamId: away.id,
      side: 'AWAY',
      detailBadge: awayLateAdapt.detailBadge,
      headline: awayLateAdapt.headline,
      narrative: awayLateAdapt.narrative,
      newFormation: currentAwayFormation,
      newPhilosophy: currentAwayPhilosophy,
      executionMultiplier: awayExecMult,
      voiceEmotion: 'ANALYTICAL_TACTICS',
      voiceCueEn: `Big decision from the touchline now... || ${away.name} are switching to a ${formatFormationDisplay(currentAwayFormation)} shape. || Let's see if this tactical gamble shifts the momentum.`,
      animationCue: {
        pattern: 'TACTICAL_REORG',
        zone: 'MIDFIELD_CIRCLE',
        isLoftedBall: false,
      },
    };
    tacticalShifts.push(shiftEv);
    i3Events.push(shiftEv);
  }

  const homeI3CoachMods = computeCoachTraitModifiers({
    coachTraits: home.coach.traits ?? [],
    isBigMatchOrDerby: isHighPressureObserverMatch,
    isLeadingAtHalfTime: homeGoalsAfter70 > awayGoalsAfter70,
    isHomeMatch: true,
  });
  const awayI3CoachMods = computeCoachTraitModifiers({
    coachTraits: away.coach.traits ?? [],
    isBigMatchOrDerby: isHighPressureObserverMatch,
    isLeadingAtHalfTime: awayGoalsAfter70 > homeGoalsAfter70,
    isHomeMatch: false,
  });

  intervalMomentumState = {
    ...intervalMomentumState,
    userMomentum: clamp((homeGoalsAfter70 - awayGoalsAfter70) * 14, -50, 50),
    opponentComposure: clamp(75 - (homeGoalsAfter70 - awayGoalsAfter70) * 8, 20, 100),
  };
  const i3MomMult = getLiveMomentumXgMultiplier(intervalMomentumState);

  const pHomeI3 = clamp(
    (computeIntervalShotProb(
      true,
      currentHomeFormation,
      currentAwayFormation,
      currentHomeStrategyId,
      currentAwayStrategyId,
      homeExecMult,
      countTeamRedsUpTo(home.id, 95)
    ) *
      homeI3CoachMods.lateGameBoostMult *
      i3MomMult.userXgMultiplier) /
      awayI3CoachMods.defensiveHoldMult,
    0.07,
    0.48
  );
  const pAwayI3 = clamp(
    (computeIntervalShotProb(
      false,
      currentAwayFormation,
      currentHomeFormation,
      currentAwayStrategyId,
      currentHomeStrategyId,
      awayExecMult,
      countTeamRedsUpTo(away.id, 95)
    ) *
      awayI3CoachMods.lateGameBoostMult *
      i3MomMult.opponentXgMultiplier) /
      homeI3CoachMods.defensiveHoldMult,
    0.07,
    0.48
  );
  let homeGoalsI3 = 0;
  for (let i = 0; i < homeSotI3; i++) {
    if (Math.random() < pHomeI3) homeGoalsI3++;
  }
  let awayGoalsI3 = 0;
  for (let i = 0; i < awaySotI3; i++) {
    if (Math.random() < pAwayI3) awayGoalsI3++;
  }

  intervalTraces.push({
    interval: '71-90+',
    homeActiveFormation: currentHomeFormation,
    awayActiveFormation: currentAwayFormation,
    homeActivePhilosophy: currentHomePhilosophy,
    awayActivePhilosophy: currentAwayPhilosophy,
    homeGoals: homeGoalsI3,
    awayGoals: awayGoalsI3,
    homeEffectiveStrength: computeIntervalEffectiveStrength(
      h2h.homeWeightedRating,
      currentHomeFormation,
      currentAwayFormation,
      currentHomeStrategyId,
      homeExecMult,
      countTeamRedsUpTo(home.id, 95)
    ),
    awayEffectiveStrength: computeIntervalEffectiveStrength(
      h2h.awayWeightedRating,
      currentAwayFormation,
      currentHomeFormation,
      currentAwayStrategyId,
      awayExecMult,
      countTeamRedsUpTo(away.id, 95)
    ),
    events: i3Events,
  });

  // Pastikan total gol tetap terikat pada shotsOnTarget dan minimal mencakup tunnel goal
  let homeRegularGoals = clamp(
    Math.max(homeTunnelGoals, homeGoalsI1 + homeGoalsI2 + homeGoalsI3),
    0,
    causalFlow.home.shotsOnTarget
  );
  let awayRegularGoals = clamp(
    Math.max(awayTunnelGoals, awayGoalsI1 + awayGoalsI2 + awayGoalsI3),
    0,
    causalFlow.away.shotsOnTarget
  );
  const homeExtraTunnel = Math.max(
    0,
    homeRegularGoals - (homeGoalsI1 + homeGoalsI2 + homeGoalsI3)
  );
  const awayExtraTunnel = Math.max(
    0,
    awayRegularGoals - (awayGoalsI1 + awayGoalsI2 + awayGoalsI3)
  );

  const homeOgProb = clamp(
    0.014 * (1 - awayLeadership.leadershipLevel * 0.25) +
      Math.max(0, h2h.leftFlankHomeNet + h2h.rightFlankHomeNet) * 0.0008,
    0.008,
    0.028
  );
  const awayOgProb = clamp(
    0.014 * (1 - homeLeadership.leadershipLevel * 0.25) +
      Math.max(0, h2h.leftFlankAwayNet + h2h.rightFlankAwayNet) * 0.0008,
    0.008,
    0.028
  );

  const homeOwnGoalsFor =
    causalFlow.home.shots >= 5 && Math.random() < homeOgProb ? 1 : 0;
  const awayOwnGoalsFor =
    causalFlow.away.shots >= 5 && Math.random() < awayOgProb ? 1 : 0;

  const homeGoals = homeRegularGoals + homeOwnGoalsFor;
  const awayGoals = awayRegularGoals + awayOwnGoalsFor;

  const rawAwayGkSaves = Math.max(0, causalFlow.home.shotsOnTarget - homeRegularGoals);
  const rawHomeGkSaves = Math.max(0, causalFlow.away.shotsOnTarget - awayRegularGoals);
  // Redistribute a realistic slice of non-goal threats to outfield defender blocks/clearances
  // and lock opponent shotsOnTarget - regularGoals === gkSaves (100% mathematical consistency)
  const baseHomeOutfieldBlocks =
    rawHomeGkSaves >= 3 ? Math.max(1, Math.round(rawHomeGkSaves * 0.34)) : rawHomeGkSaves >= 2 && Math.random() < 0.4 ? 1 : 0;
  const baseAwayOutfieldBlocks =
    rawAwayGkSaves >= 3 ? Math.max(1, Math.round(rawAwayGkSaves * 0.34)) : rawAwayGkSaves >= 2 && Math.random() < 0.4 ? 1 : 0;
  const homeOutfieldBlocks = baseHomeOutfieldBlocks + Math.max(0, rawHomeGkSaves - baseHomeOutfieldBlocks - 5);
  const awayOutfieldBlocks = baseAwayOutfieldBlocks + Math.max(0, rawAwayGkSaves - baseAwayOutfieldBlocks - 5);
  const homeGkSaves = Math.max(0, rawHomeGkSaves - homeOutfieldBlocks);
  const awayGkSaves = Math.max(0, rawAwayGkSaves - awayOutfieldBlocks);
  causalFlow.home.shotsOnTarget = Math.max(homeRegularGoals, causalFlow.home.shotsOnTarget - awayOutfieldBlocks);
  causalFlow.away.shotsOnTarget = Math.max(awayRegularGoals, causalFlow.away.shotsOnTarget - homeOutfieldBlocks);

  const outcome: 'HOME_WIN' | 'DRAW' | 'AWAY_WIN' =
    homeGoals > awayGoals
      ? 'HOME_WIN'
      : awayGoals > homeGoals
      ? 'AWAY_WIN'
      : 'DRAW';

  // Detect All-Time Head-to-Head milestone / curse broken
  if (allTimeRecord && allTimeRecord.totalMatches >= 2 && outcome !== 'DRAW') {
    const isHomeA = allTimeRecord.clubAId === home.id;
    const prevHomeWins = isHomeA ? allTimeRecord.clubAWins : allTimeRecord.clubBWins;
    const prevAwayWins = isHomeA ? allTimeRecord.clubBWins : allTimeRecord.clubAWins;
    const winnerId = outcome === 'HOME_WIN' ? home.id : away.id;
    const winnerName = outcome === 'HOME_WIN' ? home.name : away.name;
    const loserName = outcome === 'HOME_WIN' ? away.name : home.name;
    if (outcome === 'HOME_WIN' && prevHomeWins === 0) {
      headToHead.allTimeMilestoneBroken = true;
      headToHead.allTimeMilestoneNote = `Kutukan Patah! ${winnerName} Raih Kemenangan Perdana Sepanjang Masa Atas ${loserName} (Laga ke-${allTimeRecord.totalMatches + 1})`;
    } else if (outcome === 'AWAY_WIN' && prevAwayWins === 0) {
      headToHead.allTimeMilestoneBroken = true;
      headToHead.allTimeMilestoneNote = `Sejarah Tercipta! ${winnerName} Akhirnya Tundukkan ${loserName} untuk Pertama Kalinya Sepanjang Masa`;
    } else if (
      allTimeRecord.unbeatenStreakClubId &&
      allTimeRecord.unbeatenStreakClubId !== winnerId &&
      allTimeRecord.unbeatenStreakCount >= 4
    ) {
      headToHead.allTimeMilestoneBroken = true;
      headToHead.allTimeMilestoneNote = `Rekor Runtuh! ${winnerName} Putus Rentetan ${allTimeRecord.unbeatenStreakCount} Laga Tak Terkalahkan ${loserName}`;
    }
  }

  // Alokasikan menit gol tepat di interval terjadinya agar keputusan pelatih selaras dengan skor berjalan
  const sampleMinutesInRange = (count: number, minM: number, maxM: number): number[] => {
    const mins: number[] = [];
    for (let i = 0; i < count; i++) {
      let candidate = minM + Math.floor(Math.random() * Math.max(1, maxM - minM + 1));
      let guard = 0;
      while (mins.includes(candidate) && guard < 12) {
        candidate = minM + Math.floor(Math.random() * Math.max(1, maxM - minM + 1));
        guard++;
      }
      mins.push(candidate);
    }
    return mins.sort((a, b) => a - b);
  };

  const homeMins = [
    ...sampleMinutesInRange(homeGoalsI1, 5, 44),
    ...sampleMinutesInRange(homeGoalsI2, 47, 69),
    ...sampleMinutesInRange(homeGoalsI3 + homeExtraTunnel, 71, 92),
  ];
  const awayMins = [
    ...sampleMinutesInRange(awayGoalsI1, 5, 44),
    ...sampleMinutesInRange(awayGoalsI2, 47, 69),
    ...sampleMinutesInRange(awayGoalsI3 + awayExtraTunnel, 71, 92),
  ];

  const allGoalMinutes = sampleHawkesGoalMinutes(
    homeOwnGoalsFor + awayOwnGoalsFor,
    homeLeadership,
    awayLeadership
  );

  const rawGoalDescriptors: Array<{
    minute: number;
    isHome: boolean;
    isTunnel: boolean;
    isOwnGoal: boolean;
  }> = [];

  for (let g = 0; g < homeRegularGoals; g++) {
    rawGoalDescriptors.push({
      minute: homeMins.shift() ?? Math.floor(Math.random() * 90) + 1,
      isHome: true,
      isTunnel: g < homeTunnelGoals,
      isOwnGoal: false,
    });
  }
  if (homeOwnGoalsFor > 0) {
    rawGoalDescriptors.push({
      minute: allGoalMinutes.shift() ?? Math.floor(Math.random() * 90) + 1,
      isHome: true,
      isTunnel: false,
      isOwnGoal: true,
    });
  }

  for (let g = 0; g < awayRegularGoals; g++) {
    rawGoalDescriptors.push({
      minute: awayMins.shift() ?? Math.floor(Math.random() * 90) + 1,
      isHome: false,
      isTunnel: g < awayTunnelGoals,
      isOwnGoal: false,
    });
  }
  if (awayOwnGoalsFor > 0) {
    rawGoalDescriptors.push({
      minute: allGoalMinutes.shift() ?? Math.floor(Math.random() * 90) + 1,
      isHome: false,
      isTunnel: false,
      isOwnGoal: true,
    });
  }

  rawGoalDescriptors.sort((a, b) => a.minute - b.minute);

  const homePenProb = clamp(
    0.045 +
      Math.max(0, h2h.homeAttackVsAwayDefDelta) * 0.004 +
      (((awayAggression.overallAggression - 55) / 45) * 0.055) /
        awayAggression.tacticalDiscipline,
    0.025,
    0.14
  );
  const awayPenProb = clamp(
    0.045 +
      Math.max(0, h2h.awayAttackVsHomeDefDelta) * 0.004 +
      (((homeAggression.overallAggression - 55) / 45) * 0.055) /
        homeAggression.tacticalDiscipline,
    0.025,
    0.14
  );

  const goals: GoalEvent[] = [];
  let runningHomeGoals = 0;
  let runningAwayGoals = 0;
  let homePenalties = 0;
  let awayPenalties = 0;

  for (const desc of rawGoalDescriptors) {
    const prevHome = runningHomeGoals;
    const prevAway = runningAwayGoals;

    if (desc.isHome) runningHomeGoals++;
    else runningAwayGoals++;

    const scoreAfterGoal = `${runningHomeGoals}-${runningAwayGoals}`;
    const scoringClub = desc.isHome ? home : away;
    const defendingClub = desc.isHome ? away : home;
    const defendingAggression = desc.isHome ? awayAggression : homeAggression;

    const activeScoringXI = getActiveSlotsAtMinute(
      desc.isHome ? homeSubFlow.allParticipants : awaySubFlow.allParticipants,
      desc.minute
    );
    const activeDefendingXI = getActiveSlotsAtMinute(
      desc.isHome ? awaySubFlow.allParticipants : homeSubFlow.allParticipants,
      desc.minute
    );
    const scoringCtx = desc.isHome ? homeTeamCtx : awayTeamCtx;
    const defendingCtx = desc.isHome ? awayTeamCtx : homeTeamCtx;

    let isPenalty = false;
    const isOwnGoal = desc.isOwnGoal;

    if (!desc.isTunnel && !isOwnGoal) {
      const penProb = desc.isHome ? homePenProb : awayPenProb;
      if (
        Math.random() < penProb &&
        (desc.isHome ? homePenalties : awayPenalties) === 0
      ) {
        isPenalty = true;
        if (desc.isHome) homePenalties++;
        else awayPenalties++;
      }
    }

    let scorerSlot: EvaluatedPlayerSlot;
    let assistSlot: EvaluatedPlayerSlot | null = null;
    let concedingDefenderSlot: EvaluatedPlayerSlot | null = null;

    let suggestedGoalType: GoalProcessType | undefined;
    if (isOwnGoal) {
      scorerSlot = selectOwnGoalUnfortunateDefender(activeDefendingXI);
      assistSlot = null;
    } else if (isPenalty) {
      scorerSlot = selectPenaltyTaker(activeScoringXI);
      concedingDefenderSlot = selectPenaltyConcedingDefender(
        activeDefendingXI,
        defendingAggression
      );
      if (Math.random() < 0.35) {
        assistSlot = selectQuantumAssistProvider(
          activeScoringXI,
          scorerSlot.player.id,
          scoringClub.strategy.quantumParams.fermiTemp
        );
      }
      // Validasi silang via 90-Minute Active Squad Tracker agar bebas self-assist & konsisten
      const penActors = resolveMatchEventActors({
        attackingContext: scoringCtx,
        defendingContext: defendingCtx,
        minute: desc.minute,
        actionCategory: 'PENALTY_GOAL',
        preferredPrimaryId: scorerSlot.player.id,
        preferredSecondaryId: assistSlot?.player.id,
        preferredDefenderId: concedingDefenderSlot?.player.id,
      });
      scorerSlot =
        activeScoringXI.find((s) => s.player.id === penActors.primaryActor.player.id) ??
        scorerSlot;
      if (assistSlot && penActors.secondaryActor && penActors.secondaryActor.player.id !== scorerSlot.player.id) {
        assistSlot =
          activeScoringXI.find((s) => s.player.id === penActors.secondaryActor?.player.id) ??
          null;
      } else {
        assistSlot = null;
      }
      if (penActors.defendingActor) {
        concedingDefenderSlot =
          activeDefendingXI.find((s) => s.player.id === penActors.defendingActor?.player.id) ??
          concedingDefenderSlot;
      }
    } else {
      const isLateTightObserverMoment =
        desc.minute >= 78 && Math.abs(prevHome - prevAway) <= 1;
      const goalStyleRoll = Math.random();
      const actionCategory: MatchActionCategory = desc.isTunnel
        ? 'OPEN_PLAY_GOAL'
        : goalStyleRoll < 0.17
          ? 'SET_PIECE_HEADER'
          : scoringClub.strategy.id === 'wing_play' || goalStyleRoll < 0.36
            ? 'WING_CROSS_HEADER'
            : scoringClub.strategy.id === 'counter_attack'
              ? 'COUNTER_ATTACK_GOAL'
              : 'OPEN_PLAY_GOAL';

      if (actionCategory === 'SET_PIECE_HEADER') {
        suggestedGoalType = 'SET_PIECE_SCRAMBLE';
      } else if (actionCategory === 'WING_CROSS_HEADER') {
        suggestedGoalType = 'HEADER';
      }

      const initialPreferredPrimary =
        actionCategory === 'SET_PIECE_HEADER' || actionCategory === 'WING_CROSS_HEADER'
          ? undefined
          : selectQuantumGoalScorer(
              activeScoringXI,
              scoringClub.strategy.quantumParams.fermiTemp,
              desc.minute,
              isHighPressureObserverMatch || isLateTightObserverMoment
            ).player.id;

      const openActors = resolveMatchEventActors({
        attackingContext: scoringCtx,
        defendingContext: defendingCtx,
        minute: desc.minute,
        actionCategory,
        preferredPrimaryId: initialPreferredPrimary,
      });
      scorerSlot =
        activeScoringXI.find((s) => s.player.id === openActors.primaryActor.player.id) ??
        selectQuantumGoalScorer(
          activeScoringXI,
          scoringClub.strategy.quantumParams.fermiTemp,
          desc.minute,
          isHighPressureObserverMatch || isLateTightObserverMoment
        );
      if (
        openActors.secondaryActor &&
        openActors.secondaryActor.player.id !== scorerSlot.player.id &&
        (actionCategory === 'WING_CROSS_HEADER' ||
          actionCategory === 'SET_PIECE_HEADER' ||
          Math.random() < 0.8)
      ) {
        assistSlot =
          activeScoringXI.find((s) => s.player.id === openActors.secondaryActor?.player.id) ??
          null;
      } else {
        assistSlot = null;
      }
    }

    const processInfo = buildRichGoalProcess({
      minute: desc.minute,
      scoringClub,
      defendingClub,
      scorerSlot,
      assistSlot,
      concedingDefenderSlot,
      isQuantumTunneling: desc.isTunnel,
      isPenalty,
      isOwnGoal,
      scoreAfterGoal,
      prevHomeGoals: prevHome,
      prevAwayGoals: prevAway,
      newHomeGoals: runningHomeGoals,
      newAwayGoals: runningAwayGoals,
      isHomeScoring: desc.isHome,
      suggestedGoalType,
    });

    goals.push({
      minute: desc.minute,
      teamId: scoringClub.id,
      scorerId: scorerSlot.player.id,
      scorerName: isOwnGoal
        ? `${scorerSlot.player.name} (GBD)`
        : scorerSlot.player.name,
      assistId: assistSlot?.player.id,
      assistName: assistSlot?.player.name,
      assistType: processInfo.assistType,
      goalType: processInfo.goalType,
      goalTypeLabel: processInfo.goalTypeLabel,
      isPenalty,
      isOwnGoal,
      isQuantumTunneling: desc.isTunnel,
      concededPenaltyById: concedingDefenderSlot?.player.id,
      concededPenaltyByName: concedingDefenderSlot?.player.name,
      scoreAfterGoal,
      narrative: processInfo.narrative,
    });
  }

  // Re-evaluate Condition 3 of HIGH_CARD_WARZONE: tight score (<=1 goal diff) at minute 60+
  if (rivalry.intensity !== 'STANDARD') {
    const homeGoalsAt60 = goals.filter(
      (g) => g.minute <= 60 && g.teamId === home.id
    ).length;
    const awayGoalsAt60 = goals.filter(
      (g) => g.minute <= 60 && g.teamId === away.id
    ).length;
    const tightScoreAt60 = Math.abs(homeGoalsAt60 - awayGoalsAt60) <= 1;
    const upgradedImpact = evaluateRivalryMatchImpact({
      rivalry,
      homeAvgOvr: preGoalHomeAvgOvr,
      awayAvgOvr: preGoalAwayAvgOvr,
      homeAvgAggression: homeAggression.overallAggression,
      awayAvgAggression: awayAggression.overallAggression,
      homeStrategyId: home.strategy.id,
      awayStrategyId: away.strategy.id,
      tightScoreAt60,
      revengeSeekerSide: headToHead.revengeSeekerSide,
    });
    const newlyTriggeredWarzone =
      !rivalryImpact.isHighCardWarzone && upgradedImpact.isHighCardWarzone;
    rivalryImpact = upgradedImpact;

    if (rivalryImpact.isHighCardWarzone) {
      const addLateCardIfEligible = (
        club: ClubSetup,
        clubCtx: MatchTeamContext,
        participants: EvaluatedPlayerSlot[],
        allowExtraYellow: boolean
      ) => {
        const getEligibleOutfieldAtMin = (min: number) => {
          const activeIds = new Set(
            getActivePitchPlayersAtMinute(clubCtx, min)
              .filter((p) => !p.isActingGoalkeeper && p.assignedPosition !== 'GK')
              .map((p) => p.player.id)
          );
          return getActiveSlotsAtMinute(participants, min).filter(
            (s) =>
              activeIds.has(s.player.id) &&
              s.assignedPos !== 'GK' &&
              s.player.originClubId !== 'academy'
          );
        };

        const existingTeamYellows = events.filter(
          (e) => e.teamId === club.id && e.type === 'YELLOW_CARD'
        );
        const existingTeamRedIds = new Set(
          events
            .filter((e) => e.teamId === club.id && e.type === 'RED_CARD')
            .map((e) => e.playerId)
        );
        const bookedIds = new Set(existingTeamYellows.map((e) => e.playerId));

        if (allowExtraYellow && existingTeamYellows.length < 4) {
          const extraNeeded =
            existingTeamYellows.length === 0
              ? Math.random() < 0.85
                ? 2
                : 1
              : Math.random() < 0.65
                ? 1
                : 0;
          for (let i = 0; i < extraNeeded; i++) {
            const min = 65 + Math.floor(Math.random() * 24);
            const unbooked = getEligibleOutfieldAtMin(min).filter(
              (s) =>
                !bookedIds.has(s.player.id) && !existingTeamRedIds.has(s.player.id)
            );
            if (unbooked.length === 0) break;
            const chosen =
              selectActorByRole(unbooked, ['CB', 'LB', 'RB', 'CDM', 'CM']) ??
              unbooked[Math.floor(Math.random() * unbooked.length)];
            bookedIds.add(chosen.player.id);
            const yellowEv: DisciplineInjuryEvent = {
              minute: min,
              playerId: chosen.player.id,
              playerName: chosen.player.name,
              teamId: club.id,
              type: 'YELLOW_CARD',
              cardIncident: resolveCardInfractionAndSuspension({
                cardKind: 'YELLOW',
                minute: min,
                aggression:
                  club.id === home.id
                    ? homeAggression.overallAggression
                    : awayAggression.overallAggression,
                isDerbyOrRivalry: rivalry.isRivalry,
                scoreDiffAbs: Math.abs(homeGoals - awayGoals),
              }),
              suspendedNextWeek:
                chosen.player.yellowCards + 1 === 5 ||
                chosen.player.yellowCards + 1 === 10 ||
                (chosen.player.yellowCards + 1 > 10 &&
                  (chosen.player.yellowCards + 1) % 5 === 0),
            };
            events.push(yellowEv);
            applyCardOnTeamContext({
              club,
              ctx: clubCtx,
              allParticipants: participants,
              ev: yellowEv,
            });
          }
        }

        // Second-yellow accumulation red card after minute 65'
        const alreadySentOffAny = events.some((e) => e.type === 'RED_CARD');
        if (!alreadySentOffAny) {
          const bookedActiveAt72 = getEligibleOutfieldAtMin(72).filter(
            (s) =>
              bookedIds.has(s.player.id) && !existingTeamRedIds.has(s.player.id)
          );
          if (
            bookedActiveAt72.length > 0 &&
            Math.random() < rivalryImpact.secondYellowChanceBonus
          ) {
            const picked =
              bookedActiveAt72[Math.floor(Math.random() * bookedActiveAt72.length)];
            const firstYellow = events.find(
              (e) =>
                e.teamId === club.id &&
                e.playerId === picked.player.id &&
                e.type === 'YELLOW_CARD'
            );
            const secondMin = clamp(
              Math.max(
                65,
                (firstYellow?.minute ?? 45) + 8 + Math.floor(Math.random() * 14)
              ),
              65,
              92
            );
            const activeAtSecondMin = getEligibleOutfieldAtMin(secondMin).filter(
              (s) => bookedIds.has(s.player.id) && !existingTeamRedIds.has(s.player.id)
            );
            const target =
              activeAtSecondMin.find((s) => s.player.id === picked.player.id) ??
              activeAtSecondMin[0];
            if (target) {
              const secondRedEv: DisciplineInjuryEvent = {
                minute: secondMin,
                playerId: target.player.id,
                playerName: target.player.name,
                teamId: club.id,
                type: 'RED_CARD',
                isSecondYellow: true,
                cardIncident: resolveCardInfractionAndSuspension({
                  cardKind: 'SECOND_YELLOW',
                  minute: secondMin,
                  aggression:
                    club.id === home.id
                      ? homeAggression.overallAggression
                      : awayAggression.overallAggression,
                  isDerbyOrRivalry: rivalry.isRivalry,
                  scoreDiffAbs: Math.abs(homeGoals - awayGoals),
                }),
                suspendedNextWeek: true,
              };
              events.push(secondRedEv);
              applyCardOnTeamContext({
                club,
                ctx: clubCtx,
                allParticipants: participants,
                ev: secondRedEv,
              });
            }
          } else if (Math.random() < rivalryImpact.straightRedLateBonus) {
            const redMin = 66 + Math.floor(Math.random() * 25);
            const candidates = getEligibleOutfieldAtMin(redMin).filter(
              (s) => !existingTeamRedIds.has(s.player.id)
            );
            if (candidates.length > 0) {
              const target =
                selectActorByRole(candidates, ['CB', 'LB', 'RB', 'CDM', 'CM']) ??
                candidates[Math.floor(Math.random() * candidates.length)];
              const redEv: DisciplineInjuryEvent = {
                minute: redMin,
                playerId: target.player.id,
                playerName: target.player.name,
                teamId: club.id,
                type: 'RED_CARD',
                isSecondYellow: false,
                cardIncident: resolveCardInfractionAndSuspension({
                  cardKind: 'RED',
                  minute: redMin,
                  isPitchBrawl: false,
                  isDogso:
                    ['CB', 'LB', 'RB'].includes(target.assignedPos) &&
                    Math.random() < 0.35,
                  aggression:
                    club.id === home.id
                      ? homeAggression.overallAggression
                      : awayAggression.overallAggression,
                  isDerbyOrRivalry: rivalry.isRivalry,
                  scoreDiffAbs: Math.abs(homeGoals - awayGoals),
                }),
                suspendedNextWeek: true,
              };
              events.push(redEv);
              applyCardOnTeamContext({
                club,
                ctx: clubCtx,
                allParticipants: participants,
                ev: redEv,
              });
            }
          }
        }
      };

      if (newlyTriggeredWarzone) {
        addLateCardIfEligible(home, homeTeamCtx, homeSubFlow.allParticipants, true);
        addLateCardIfEligible(away, awayTeamCtx, awaySubFlow.allParticipants, true);
      } else if (tightScoreAt60) {
        const pickedHome = Math.random() < 0.5;
        addLateCardIfEligible(
          pickedHome ? home : away,
          pickedHome ? homeTeamCtx : awayTeamCtx,
          pickedHome ? homeSubFlow.allParticipants : awaySubFlow.allParticipants,
          false
        );
      }

      events.sort((a, b) => a.minute - b.minute);
      for (const redEv of events) {
        if (redEv.type !== 'RED_CARD') continue;
        const pList =
          redEv.teamId === home.id
            ? homeSubFlow.allParticipants
            : awaySubFlow.allParticipants;
        const slot = pList.find((s) => s.player.id === redEv.playerId);
        if (slot) slot.exitedMinute = Math.min(slot.exitedMinute, redEv.minute);
      }

      const syncTeamFlow = (teamId: string, flow: CausalTeamFlow) => {
        const yCount = events.filter(
          (e) => e.teamId === teamId && e.type === 'YELLOW_CARD'
        ).length;
        const rCount = events.filter(
          (e) => e.teamId === teamId && e.type === 'RED_CARD'
        ).length;
        flow.yellowCards = yCount;
        flow.redCards = rCount;
        const boosted = newlyTriggeredWarzone
          ? Math.round(flow.fouls * rivalryImpact.foulMultiplier)
          : flow.fouls;
        const cardFloor = Math.min(22, yCount * 2 + rCount * 2 + 2);
        flow.fouls = clamp(boosted, Math.max(14, cardFloor), 22);
      };

      syncTeamFlow(home.id, causalFlow.home);
      syncTeamFlow(away.id, causalFlow.away);
    }
  }


  const computeTeamBigChancesAndCorners = (
    club: ClubSetup,
    flow: CausalTeamFlow,
    nonOwnGoals: number,
    penaltiesScored: number,
    tunnelGoals: number,
    oppGkSaves: number
  ) => {
    const expectedBigChances =
      flow.shotsOnTarget * 0.4 +
      Math.max(0, flow.boxAttackNet) * 0.07 +
      penaltiesScored * 0.85 +
      tunnelGoals * 0.7;

    const bigChances = clamp(
      Math.max(nonOwnGoals, samplePoissonOrganic(expectedBigChances, 0, flow.shots)),
      nonOwnGoals,
      flow.shots
    );

    const blockedOrWide = Math.max(0, flow.shots - flow.shotsOnTarget);
    const wingPressFactor =
      (club.formation.hasWingPresence ? 1.1 : 0) +
      club.strategy.wingZoneBonus * 14 +
      Math.max(0, flow.flankNetSum) * 0.12;

    const expectedCorners =
      blockedOrWide * 0.36 +
      oppGkSaves * 0.24 +
      wingPressFactor +
      (flow.possession - 50) * 0.05;

    const corners = samplePoissonOrganic(expectedCorners, 0, 16);
    return { bigChances, corners };
  };

  // --- DERBY PITCH BRAWL (HISTORIC_DERBY / FIERCE_RIVALRY, fouls >= 18, tight score at 55'+) ---
  let pitchBrawl: PitchBrawlEvent | null = null;
  const totalMatchFouls = causalFlow.home.fouls + causalFlow.away.fouls;
  const homeGoalsAt55 = goals.filter((g) => g.minute <= 55 && g.teamId === home.id).length;
  const awayGoalsAt55 = goals.filter((g) => g.minute <= 55 && g.teamId === away.id).length;
  const tightAt55 = Math.abs(homeGoalsAt55 - awayGoalsAt55) <= 1;
  const brawlEligible =
    (rivalry.intensity === 'HISTORIC_DERBY' || rivalry.intensity === 'FIERCE_RIVALRY') &&
    totalMatchFouls >= 18 &&
    tightAt55;

  const homeHasCaptainAura = hasHighLeadershipCaptainOnPitch(
    homeSubFlow.allParticipants,
    events
  );
  const awayHasCaptainAura = hasHighLeadershipCaptainOnPitch(
    awaySubFlow.allParticipants,
    events
  );
  const brawlChance =
    0.38 * (homeHasCaptainAura || awayHasCaptainAura ? 0.7 : 1.0);

  if (brawlEligible && Math.random() < brawlChance) {
    const brawlMin = 57 + Math.floor(Math.random() * 29);
    const activeHomePitchIds = new Set(
      getActivePitchPlayersAtMinute(homeTeamCtx, brawlMin)
        .filter((p) => !p.isActingGoalkeeper && p.assignedPosition !== 'GK')
        .map((p) => p.player.id)
    );
    const activeAwayPitchIds = new Set(
      getActivePitchPlayersAtMinute(awayTeamCtx, brawlMin)
        .filter((p) => !p.isActingGoalkeeper && p.assignedPosition !== 'GK')
        .map((p) => p.player.id)
    );
    const activeHome = getActiveSlotsAtMinute(homeSubFlow.allParticipants, brawlMin).filter(
      (s) =>
        activeHomePitchIds.has(s.player.id) &&
        s.assignedPos !== 'GK' &&
        !events.some((e) => e.playerId === s.player.id && e.type === 'RED_CARD')
    );
    const activeAway = getActiveSlotsAtMinute(awaySubFlow.allParticipants, brawlMin).filter(
      (s) =>
        activeAwayPitchIds.has(s.player.id) &&
        s.assignedPos !== 'GK' &&
        !events.some((e) => e.playerId === s.player.id && e.type === 'RED_CARD')
    );
    if (activeHome.length >= 2 && activeAway.length >= 2) {
      const triggerHome = Math.random() < 0.5;
      const provClub = triggerHome ? home : away;
      const vicClub = triggerHome ? away : home;
      const provCtx = triggerHome ? homeTeamCtx : awayTeamCtx;
      const vicCtx = triggerHome ? awayTeamCtx : homeTeamCtx;
      const provParticipants = triggerHome
        ? homeSubFlow.allParticipants
        : awaySubFlow.allParticipants;
      const vicParticipants = triggerHome
        ? awaySubFlow.allParticipants
        : homeSubFlow.allParticipants;
      const provPool = triggerHome ? activeHome : activeAway;
      const vicPool = triggerHome ? activeAway : activeHome;
      const provoker =
        selectActorByRole(provPool, ['CB', 'LB', 'RB', 'CDM', 'CM']) ??
        provPool[Math.floor(Math.random() * provPool.length)];
      const victim =
        selectActorByRole(vicPool, ['CB', 'LB', 'RB', 'CDM', 'CM']) ??
        vicPool[Math.floor(Math.random() * vicPool.length)];
      const doubleRed = Math.random() < 0.4;
      const redCardPlayerIds: string[] = [provoker.player.id];
      const yellowCardPlayerIds: string[] = [];

      const provRedEv: DisciplineInjuryEvent = {
        minute: brawlMin,
        playerId: provoker.player.id,
        playerName: provoker.player.name,
        teamId: provClub.id,
        type: 'RED_CARD',
        isSecondYellow: false,
        cardIncident: resolveCardInfractionAndSuspension({
          cardKind: 'RED',
          minute: brawlMin,
          isPitchBrawl: true,
          isDerbyOrRivalry: true,
        }),
        suspendedNextWeek: true,
      };
      events.push(provRedEv);
      applyCardOnTeamContext({
        club: provClub,
        ctx: provCtx,
        allParticipants: provParticipants,
        ev: provRedEv,
      });

      if (doubleRed) {
        redCardPlayerIds.push(victim.player.id);
        const vicRedEv: DisciplineInjuryEvent = {
          minute: brawlMin,
          playerId: victim.player.id,
          playerName: victim.player.name,
          teamId: vicClub.id,
          type: 'RED_CARD',
          isSecondYellow: false,
          cardIncident: resolveCardInfractionAndSuspension({
            cardKind: 'RED',
            minute: brawlMin,
            isPitchBrawl: true,
            isDerbyOrRivalry: true,
          }),
          suspendedNextWeek: true,
        };
        events.push(vicRedEv);
        applyCardOnTeamContext({
          club: vicClub,
          ctx: vicCtx,
          allParticipants: vicParticipants,
          ev: vicRedEv,
        });
      } else {
        yellowCardPlayerIds.push(victim.player.id);
        const vicYelEv: DisciplineInjuryEvent = {
          minute: brawlMin,
          playerId: victim.player.id,
          playerName: victim.player.name,
          teamId: vicClub.id,
          type: 'YELLOW_CARD',
          cardIncident: resolveCardInfractionAndSuspension({
            cardKind: 'YELLOW',
            minute: brawlMin,
            isPitchBrawl: true,
            isDerbyOrRivalry: true,
            scoreDiffAbs: Math.abs(homeGoals - awayGoals),
          }),
          suspendedNextWeek:
            victim.player.yellowCards + 1 === 5 ||
            victim.player.yellowCards + 1 === 10 ||
            (victim.player.yellowCards + 1 > 10 &&
              (victim.player.yellowCards + 1) % 5 === 0),
        };
        events.push(vicYelEv);
        applyCardOnTeamContext({
          club: vicClub,
          ctx: vicCtx,
          allParticipants: vicParticipants,
          ev: vicYelEv,
        });
      }

      const extraBystanders = [
        ...provPool
          .filter((s) => s.player.id !== provoker.player.id)
          .slice(0, 1)
          .map((s) => ({ s, club: provClub, ctx: provCtx, participants: provParticipants })),
        ...vicPool
          .filter((s) => s.player.id !== victim.player.id)
          .slice(0, 1)
          .map((s) => ({ s, club: vicClub, ctx: vicCtx, participants: vicParticipants })),
      ];
      for (const b of extraBystanders) {
        if (!events.some((e) => e.playerId === b.s.player.id && e.type === 'YELLOW_CARD')) {
          yellowCardPlayerIds.push(b.s.player.id);
          const byYelEv: DisciplineInjuryEvent = {
            minute: brawlMin,
            playerId: b.s.player.id,
            playerName: b.s.player.name,
            teamId: b.club.id,
            type: 'YELLOW_CARD',
            cardIncident: resolveCardInfractionAndSuspension({
              cardKind: 'YELLOW',
              minute: brawlMin,
              isPitchBrawl: true,
              isDerbyOrRivalry: true,
              scoreDiffAbs: Math.abs(homeGoals - awayGoals),
            }),
            suspendedNextWeek:
              b.s.player.yellowCards + 1 === 5 ||
              b.s.player.yellowCards + 1 === 10 ||
              (b.s.player.yellowCards + 1 > 10 &&
                (b.s.player.yellowCards + 1) % 5 === 0),
          };
          events.push(byYelEv);
          applyCardOnTeamContext({
            club: b.club,
            ctx: b.ctx,
            allParticipants: b.participants,
            ev: byYelEv,
          });
        }
      }

      events.sort((a, b) => a.minute - b.minute);
      for (const redEv of events) {
        if (redEv.type !== 'RED_CARD') continue;
        const pList =
          redEv.teamId === home.id
            ? homeSubFlow.allParticipants
            : awaySubFlow.allParticipants;
        const slot = pList.find((s) => s.player.id === redEv.playerId);
        if (slot) slot.exitedMinute = Math.min(slot.exitedMinute, redEv.minute);
      }
      causalFlow.home.yellowCards = events.filter((e) => e.teamId === home.id && e.type === 'YELLOW_CARD').length;
      causalFlow.away.yellowCards = events.filter((e) => e.teamId === away.id && e.type === 'YELLOW_CARD').length;
      causalFlow.home.redCards = events.filter((e) => e.teamId === home.id && e.type === 'RED_CARD').length;
      causalFlow.away.redCards = events.filter((e) => e.teamId === away.id && e.type === 'RED_CARD').length;

      const provClubName = provClub.name;
      const vicClubName = vicClub.name;
      pitchBrawl = {
        minute: brawlMin,
        triggerTeamId: provClub.id,
        provokerPlayerId: provoker.player.id,
        provokerPlayerName: provoker.player.name,
        victimPlayerId: victim.player.id,
        victimPlayerName: victim.player.name,
        doubleRed,
        redCardPlayerIds,
        yellowCardPlayerIds,
        headline: `${brawlMin}' Kerusuhan Besar Pecah! (${rivalry.rivalryName})`,
        narrative: doubleRed
          ? `KACAU TOTAL di menit ${brawlMin}'! Aksi provokasi ${provoker.player.name} (${provClubName}) terhadap ${victim.player.name} (${vicClubName}) langsung memicu dorong-dorongan massal antarpemain kedua tim. Wasit dan kedua kapten harus bekerja keras melerai keributan sebelum kartu merah ganda melayang untuk ${provoker.player.name} dan ${victim.player.name} disertai hujan kartu kuning!`
          : `Situasi di luar kendali pada menit ${brawlMin}'! Tekel dan provokasi ${provoker.player.name} (${provClubName}) kepada ${victim.player.name} (${vicClubName}) menyulut keributan panas di tengah lapangan. Para pemain dari kedua bangku sempat terpancing sebelum wasit mengacungkan kartu merah langsung bagi ${provoker.player.name} dan beberapa kartu kuning untuk meredam kekacauan!`,
      };
    }
  }

  // --- CONDITIONAL PLAYER BLUNDER (max 1 per match, requires >= 2 of 4 vulnerability factors, 9%-15% chance) ---
  let blunder: BlunderEvent | null = null;
  const blunderCandidates: Array<{
    slot: EvaluatedPlayerSlot;
    teamId: string;
    oppId: string;
    isHome: boolean;
    causes: string[];
  }> = [];

  const checkBlunderSide = (
    participants: EvaluatedPlayerSlot[],
    teamId: string,
    oppId: string,
    oppStrategyId: string,
    isHome: boolean
  ) => {
    const highAtmPressure =
      (!isHome && rivalry.isRivalry && supporterImpact.effectiveMatchdayAtmosphere >= 88) ||
      oppStrategyId === 'gegenpressing';
    for (const slot of participants) {
      if (slot.player.originClubId === 'academy') continue;
      if (!['GK', 'CB', 'LB', 'RB', 'CDM', 'CM'].includes(slot.assignedPos)) continue;
      const causes: string[] = [];
      if (slot.player.stamina < 46 || (slot.exitedMinute >= 72 && slot.player.stamina < 62)) {
        causes.push('kelelahan berat di atas lapangan');
      }
      if (slot.moraleScore < 44) {
        causes.push('moral dan kepercayaan diri yang sedang anjlok');
      }
      if (slot.positionMultiplier < 0.75) {
        causes.push('bermain di luar posisi naturalnya');
      }
      if (highAtmPressure) {
        causes.push(
          oppStrategyId === 'gegenpressing'
            ? 'tekanan pressing agresif lawan'
            : 'intimidasi atmosfer stadion derbi tandang'
        );
      }
      if (causes.length >= 2) {
        blunderCandidates.push({ slot, teamId, oppId, isHome, causes });
      }
    }
  };

  checkBlunderSide(homeSubFlow.allParticipants, home.id, away.id, away.strategy.id, true);
  checkBlunderSide(awaySubFlow.allParticipants, away.id, home.id, home.strategy.id, false);

  if (blunderCandidates.length > 0) {
    const isWetPitchMatch =
      pitchAndWeather.weather === 'HEAVY_DOWNPOUR' ||
      pitchAndWeather.weather === 'LIGHT_RAIN_SLICK';
    const maxVuln = Math.max(...blunderCandidates.map((c) => c.causes.length));
    const baseBlunderProb = clamp(
      0.09 + (blunderCandidates.length >= 3 ? 0.03 : 0) + (maxVuln >= 3 ? 0.03 : 0),
      0.09,
      0.15
    );
    const weatherAdjustedBlunderProb = isWetPitchMatch
      ? baseBlunderProb * 1.2
      : baseBlunderProb;
    if (Math.random() < weatherAdjustedBlunderProb) {
      const candidatePool = blunderCandidates.filter((cand) => {
        const hasCapAura =
          cand.isHome ? homeHasCaptainAura : awayHasCaptainAura;
        return !hasCapAura || Math.random() >= 0.25;
      });
      if (candidatePool.length > 0) {
      const picked = candidatePool[Math.floor(Math.random() * candidatePool.length)];
      const oppGoals = goals.filter((g) => g.teamId === picked.oppId && !g.isOwnGoal);
      const linkedGoal =
        oppGoals.length > 0 && Math.random() < 0.58
          ? oppGoals[Math.floor(Math.random() * oppGoals.length)]
          : null;
      const hasLateFatigue = picked.causes.some((c) => c.includes('kelelahan'));
      const blunderMin = linkedGoal
        ? Math.max(1, linkedGoal.minute - 1)
        : hasLateFatigue
          ? clamp(72 + Math.floor(Math.random() * 17), 72, 88)
          : 18 + Math.floor(Math.random() * 68);
      const blunderType: BlunderEvent['blunderType'] = pickRandom([
        'FATAL_BACKPASS',
        'HEAVY_TOUCH',
        'AERIAL_MISJUDGMENT',
      ]);
      const typeText =
        blunderType === 'FATAL_BACKPASS'
          ? 'salah umpan balik fatal di area pertahanan sendiri'
          : blunderType === 'HEAVY_TOUCH'
            ? 'kontrol bola yang lepas tepat di depan kotak penalti'
            : 'salah antisipasi bola udara yang jatuh manis di kaki lawan';
      const ratingPenalty = Number((1.1 + Math.random() * 0.5).toFixed(2));
      const teamShort = picked.isHome ? home.name : away.name;
      const oppShort = picked.isHome ? away.name : home.name;
      blunder = {
        minute: blunderMin,
        playerId: picked.slot.player.id,
        playerName: picked.slot.player.name,
        teamId: picked.teamId,
        opponentClubId: picked.oppId,
        assignedPos: picked.slot.assignedPos,
        blunderType,
        causeLabels: picked.causes,
        ratingPenalty,
        resultedInGoal: Boolean(linkedGoal),
        narrative: `BLUNDER FATAL! Di bawah ${picked.causes.join(' dan ')}, ${picked.slot.player.name} (${teamShort}) melakukan ${typeText}${linkedGoal ? ` yang langsung berujung gol bagi ${oppShort}!` : ` sehingga memicu peluang emas mematikan bagi ${oppShort}!`}`,
      };
      }
    }
  }

  // --- OUTFIELD DEFENSIVE ACTIONS (INTERCEPT, CLEARANCE, SHOT_BLOCKED, GK_SWEEPER_RUSH) ---
  const defensiveEvents: MatchEvent[] = [];
  const defensiveCredits: Record<string, number> = {};
  const gkSweeperSuccessIds = new Set<string>();
  const addDefCredit = (pid: string | undefined) => {
    if (!pid) return;
    defensiveCredits[pid] = (defensiveCredits[pid] ?? 0) + 1;
  };

  const buildDefActionsForSide = (
    club: ClubSetup,
    oppClub: ClubSetup,
    participants: EvaluatedPlayerSlot[],
    oppParticipants: EvaluatedPlayerSlot[],
    blockBase: number
  ) => {
    const defPool = participants.filter((s) => ['CB', 'LB', 'RB'].includes(s.assignedPos));
    const midDefPool = participants.filter((s) => ['CDM', 'CM', 'CB'].includes(s.assignedPos));
    const attOpp = oppParticipants.filter((s) => ['ST', 'CF', 'LW', 'RW', 'CAM'].includes(s.assignedPos));
    const gkSlot = participants.find((s) => s.assignedPos === 'GK') ?? participants[0];
    const interceptCount = Math.max(1, Math.random() < 0.65 ? 2 : 1);
    const clearanceCount = Math.max(1, blockBase >= 1 ? 2 : Math.random() < 0.7 ? 1 : 0);
    const shotBlockedCount = Math.max(0, blockBase);
    const sweeperRushCount = Math.random() < 0.42 ? 1 : 0;

    for (let i = 0; i < interceptCount && midDefPool.length > 0; i++) {
      const actor = midDefPool[Math.floor(Math.random() * midDefPool.length)];
      const opp = attOpp[Math.floor(Math.random() * Math.max(1, attOpp.length))];
      const min = 8 + Math.floor(Math.random() * 80);
      addDefCredit(actor.player.id);
      defensiveEvents.push({
        minute: min,
        type: 'INTERCEPT',
        teamId: club.id,
        playerId: actor.player.id,
        playerName: actor.player.name,
        opponentPlayerId: opp?.player.id,
        opponentPlayerName: opp?.player.name,
        icon: '🛡️',
        title: `${min}' Intersep Krusial (${club.name})`,
        narrative: `Bacaan permainan brilian! ${actor.player.name} (${club.name}) memotong umpan terobosan berbahaya menuju ${opp?.player.name ?? `penyerang ${oppClub.name}`} sebelum ancaman sempat lahir.`,
      });
    }

    for (let i = 0; i < clearanceCount && defPool.length > 0; i++) {
      const actor = defPool[Math.floor(Math.random() * defPool.length)];
      const min = 12 + Math.floor(Math.random() * 76);
      addDefCredit(actor.player.id);
      defensiveEvents.push({
        minute: min,
        type: 'CLEARANCE',
        teamId: club.id,
        playerId: actor.player.id,
        playerName: actor.player.name,
        icon: '🧹',
        title: `${min}' Sapuan Bersih (${club.name})`,
        narrative: `Aksi penyelamat dari lini belakang! ${actor.player.name} (${club.name}) menyapu bola liar tepat di muka gawang sebelum disambar pemain ${oppClub.name}.`,
      });
    }

    for (let i = 0; i < shotBlockedCount && defPool.length > 0; i++) {
      const actor = defPool[Math.floor(Math.random() * defPool.length)];
      const opp = attOpp[Math.floor(Math.random() * Math.max(1, attOpp.length))];
      const min = 14 + Math.floor(Math.random() * 75);
      addDefCredit(actor.player.id);
      defensiveEvents.push({
        minute: min,
        type: 'SHOT_BLOCKED',
        teamId: club.id,
        playerId: actor.player.id,
        playerName: actor.player.name,
        opponentPlayerId: opp?.player.id,
        opponentPlayerName: opp?.player.name,
        icon: '🧱',
        title: `${min}' Blok Badan Krusial (${club.name})`,
        narrative: `Pengorbanan luar biasa! ${actor.player.name} (${club.name}) menjatuhkan badan memblok tembakan keras ${opp?.player.name ?? `penyerang ${oppClub.name}`} di dalam kotak penalti.`,
      });
    }

    if (sweeperRushCount > 0 && gkSlot) {
      const min = 20 + Math.floor(Math.random() * 64);
      const isSuccess = Math.random() < 0.85;
      if (isSuccess) gkSweeperSuccessIds.add(gkSlot.player.id);
      defensiveEvents.push({
        minute: min,
        type: 'GK_SWEEPER_RUSH',
        teamId: club.id,
        playerId: gkSlot.player.id,
        playerName: gkSlot.player.name,
        icon: '⚡',
        title: `${min}' Aksi Sweeper Keeper (${club.name})`,
        narrative: isSuccess
          ? `Keberanian luar biasa! ${gkSlot.player.name} (${club.name}) maju jauh keluar kotak penalti untuk menyapu bola terobosan ${oppClub.name} dan memutus serangan balik kilat.`
          : `Momen menegangkan! ${gkSlot.player.name} (${club.name}) berlari keluar kotak penalti menyapu bola, beruntung sapuannya yang sempat kurang sempurna masih berhasil diamankan lini belakang.`,
      });
    }

    return {
      interceptions: interceptCount,
      clearances: clearanceCount,
      shotsBlocked: shotBlockedCount,
      sweeperRushes: sweeperRushCount,
    };
  };

  const homeDefCounts = buildDefActionsForSide(
    home,
    away,
    homeSubFlow.allParticipants,
    awaySubFlow.allParticipants,
    homeOutfieldBlocks
  );
  const awayDefCounts = buildDefActionsForSide(
    away,
    home,
    awaySubFlow.allParticipants,
    homeSubFlow.allParticipants,
    awayOutfieldBlocks
  );

  const hMisc = computeTeamBigChancesAndCorners(
    home,
    causalFlow.home,
    homeRegularGoals,
    homePenalties,
    homeTunnelGoals,
    awayGkSaves
  );
  const aMisc = computeTeamBigChancesAndCorners(
    away,
    causalFlow.away,
    awayRegularGoals,
    awayPenalties,
    awayTunnelGoals,
    homeGkSaves
  );

  const matchStats: { home: TeamMatchStatistics; away: TeamMatchStatistics } = {
    home: {
      possession: causalFlow.home.possession,
      shots: causalFlow.home.shots,
      shotsOnTarget: causalFlow.home.shotsOnTarget,
      bigChances: hMisc.bigChances,
      saves: homeGkSaves,
      corners: hMisc.corners,
      fouls: causalFlow.home.fouls,
      offsides: causalFlow.home.offsides,
      yellowCards: causalFlow.home.yellowCards,
      redCards: causalFlow.home.redCards,
      passAccuracy: causalFlow.home.passAccuracy,
      teamHarmony: Math.round(causalFlow.home.avgHarmony),
      teamMorale: Math.round(causalFlow.home.avgMorale),
      teamAggression: homeAggression.overallAggression,
      coachFormationMastery: Math.round(homeTacticEval.formationMastery),
      coachTacticMastery: Math.round(homeTacticEval.tacticMastery),
      supporterFanaticism: supporterImpact.effectiveMatchdayAtmosphere,
      interceptions: homeDefCounts.interceptions,
      clearances: homeDefCounts.clearances,
      shotsBlocked: homeDefCounts.shotsBlocked,
      sweeperRushes: homeDefCounts.sweeperRushes,
    },
    away: {
      possession: causalFlow.away.possession,
      shots: causalFlow.away.shots,
      shotsOnTarget: causalFlow.away.shotsOnTarget,
      bigChances: aMisc.bigChances,
      saves: awayGkSaves,
      corners: aMisc.corners,
      fouls: causalFlow.away.fouls,
      offsides: causalFlow.away.offsides,
      yellowCards: causalFlow.away.yellowCards,
      redCards: causalFlow.away.redCards,
      passAccuracy: causalFlow.away.passAccuracy,
      teamHarmony: Math.round(causalFlow.away.avgHarmony),
      teamMorale: Math.round(causalFlow.away.avgMorale),
      teamAggression: awayAggression.overallAggression,
      coachFormationMastery: Math.round(awayTacticEval.formationMastery),
      coachTacticMastery: Math.round(awayTacticEval.tacticMastery),
      supporterFanaticism: supporterImpact.awayProfile.fanaticismIndex,
      interceptions: awayDefCounts.interceptions,
      clearances: awayDefCounts.clearances,
      shotsBlocked: awayDefCounts.shotsBlocked,
      sweeperRushes: awayDefCounts.sweeperRushes,
    },
  };

  const baseMatchEvents = generateCausalActionMatchEvents({
    home,
    away,
    homeEvaluatedXI,
    awayEvaluatedXI,
    homeGoals,
    awayGoals,
    homeGkSaves,
    awayGkSaves,
    matchStats,
    rivalry,
    homeAggression,
    awayAggression,
  });

  // --- AUDIT AKTOR AKTIF MENIT DEMI MENIT UNTUK KARTU AKHIR, BRAWL, BLUNDER, DEFENSIVE & BASE EVENTS ---
  for (const ev of events) {
    const teamCtx = ev.teamId === home.id ? homeTeamCtx : awayTeamCtx;
    if (ev.type === 'RED_CARD') {
      const activeAtMin = getActivePitchPlayersAtMinute(teamCtx, ev.minute);
      if (activeAtMin.some((p) => p.player.id === ev.playerId)) {
        recordCardOnActivePlayer({
          context: teamCtx,
          minute: ev.minute,
          playerId: ev.playerId,
          cardType: ev.isSecondYellow ? 'SECOND_YELLOW' : 'RED',
          benchCandidates: (ev.teamId === home.id ? home.bench : away.bench)?.map(
            toDynastyPlayerEntityFromEnginePlayer
          ),
        });
      }
    }
  }

  // Pastikan setiap event aksi di baseMatchEvents dan defensiveEvents hanya memakai pemain yang aktif pada menit tersebut
  for (const me of baseMatchEvents) {
    const isHomeSide = me.teamId === home.id;
    const primaryCtx = isHomeSide ? homeTeamCtx : awayTeamCtx;
    const oppCtx = isHomeSide ? awayTeamCtx : homeTeamCtx;
    const cat: MatchActionCategory =
      me.type === 'GREAT_SAVE'
        ? 'SAVE'
        : me.type === 'HARD_TACKLE'
          ? 'FOUL_OR_CARD'
          : me.type === 'WOODWORK'
            ? 'WOODWORK'
            : 'BIG_CHANCE_MISSED';

    const resolved =
      cat === 'SAVE'
        ? resolveMatchEventActors({
            attackingContext: oppCtx,
            defendingContext: primaryCtx,
            minute: me.minute,
            actionCategory: 'SAVE',
            preferredSecondaryId: me.opponentPlayerId,
          })
        : cat === 'FOUL_OR_CARD'
          ? resolveMatchEventActors({
              attackingContext: oppCtx,
              defendingContext: primaryCtx,
              minute: me.minute,
              actionCategory: 'FOUL_OR_CARD',
              preferredPrimaryId: me.playerId,
              preferredSecondaryId: me.opponentPlayerId,
            })
          : resolveMatchEventActors({
              attackingContext: primaryCtx,
              defendingContext: oppCtx,
              minute: me.minute,
              actionCategory: cat,
              preferredPrimaryId: me.playerId,
            });

    const prevPrimaryId = me.playerId;
    const prevOppId = me.opponentPlayerId;
    me.playerId = resolved.primaryActor.player.id;
    me.playerName = resolved.primaryActor.player.name;
    if (cat === 'SAVE') {
      me.opponentPlayerId = resolved.secondaryActor?.player.id;
      me.opponentPlayerName = resolved.secondaryActor?.player.name;
    } else if (cat === 'FOUL_OR_CARD') {
      me.opponentPlayerId = resolved.secondaryActor?.player.id;
      me.opponentPlayerName = resolved.secondaryActor?.player.name;
    } else {
      me.opponentPlayerId = resolved.defendingGoalkeeper.player.id;
      me.opponentPlayerName = resolved.defendingGoalkeeper.player.name;
    }
    if (prevPrimaryId !== me.playerId || prevOppId !== me.opponentPlayerId) {
      const teamClub = isHomeSide ? home : away;
      const oppClub = isHomeSide ? away : home;
      const actorName = me.playerName;
      const oppName = me.opponentPlayerName ?? `pemain ${oppClub.name}`;
      if (me.type === 'HARD_TACKLE') {
        me.narrative = `Menit ${me.minute}': Pelanggaran keras! ${actorName} (${teamClub.name}) melancarkan tekel terlambat terhadap ${oppName}.`;
      } else if (me.type === 'WOODWORK') {
        me.narrative = `Menit ${me.minute}': NYARIS! Tembakan keras ${actorName} (${teamClub.name}) menghantam tiang gawang yang dikawal ${oppName}!`;
      } else if (me.type === 'BIG_CHANCE_MISSED') {
        me.narrative = `Menit ${me.minute}': Peluang emas terbuang! ${actorName} (${teamClub.name}) gagal menaklukkan ${oppName} dari jarak dekat.`;
      }
    }
  }

  for (const de of defensiveEvents) {
    const isHomeSide = de.teamId === home.id;
    const defClub = isHomeSide ? home : away;
    const attClub = isHomeSide ? away : home;
    const defCtx = isHomeSide ? homeTeamCtx : awayTeamCtx;
    const attCtx = isHomeSide ? awayTeamCtx : homeTeamCtx;
    const activeDef = getActivePitchPlayersAtMinute(defCtx, de.minute);
    const activeAtt = getActivePitchPlayersAtMinute(attCtx, de.minute);

    if (de.type === 'GK_SWEEPER_RUSH') {
      const gk =
        activeDef.find((p) => p.isActingGoalkeeper || p.assignedPosition === 'GK') ??
        activeDef[0];
      if (gk && gk.player.id !== de.playerId) {
        if (de.playerId) gkSweeperSuccessIds.delete(de.playerId);
        de.playerId = gk.player.id;
        de.playerName = gk.player.name;
        gkSweeperSuccessIds.add(gk.player.id);
        de.narrative = `Keberanian luar biasa! ${gk.player.name} (${defClub.name}) keluar kotak penalti menyapu bola terobosan ${attClub.name} dan memutus serangan balik kilat.`;
      }
    } else {
      const resolvedDef = resolveMatchEventActors({
        attackingContext: attCtx,
        defendingContext: defCtx,
        minute: de.minute,
        actionCategory: 'INTERCEPT_OR_CLEARANCE',
        preferredPrimaryId: de.playerId,
        preferredSecondaryId: de.opponentPlayerId,
      });
      const changed =
        de.playerId !== resolvedDef.primaryActor.player.id ||
        (de.opponentPlayerId &&
          resolvedDef.secondaryActor &&
          de.opponentPlayerId !== resolvedDef.secondaryActor.player.id);
      if (de.playerId && de.playerId !== resolvedDef.primaryActor.player.id) {
        defensiveCredits[de.playerId] = Math.max(0, (defensiveCredits[de.playerId] ?? 1) - 1);
        defensiveCredits[resolvedDef.primaryActor.player.id] =
          (defensiveCredits[resolvedDef.primaryActor.player.id] ?? 0) + 1;
      }
      de.playerId = resolvedDef.primaryActor.player.id;
      de.playerName = resolvedDef.primaryActor.player.name;
      if (de.opponentPlayerId && activeAtt.length > 0 && resolvedDef.secondaryActor) {
        de.opponentPlayerId = resolvedDef.secondaryActor.player.id;
        de.opponentPlayerName = resolvedDef.secondaryActor.player.name;
      }
      if (changed) {
        if (de.type === 'INTERCEPT') {
          de.narrative = `Bacaan permainan brilian! ${de.playerName} (${defClub.name}) memotong umpan terobosan berbahaya menuju ${de.opponentPlayerName ?? `penyerang ${attClub.name}`} sebelum ancaman sempat lahir.`;
        } else if (de.type === 'CLEARANCE') {
          de.narrative = `Aksi penyelamat dari lini belakang! ${de.playerName} (${defClub.name}) menyapu bola liar tepat di muka gawang sebelum disambar pemain ${attClub.name}.`;
        } else if (de.type === 'SHOT_BLOCKED') {
          de.narrative = `Pengorbanan luar biasa! ${de.playerName} (${defClub.name}) menjatuhkan badan memblok tembakan keras ${de.opponentPlayerName ?? `penyerang ${attClub.name}`} di dalam kotak penalti.`;
        }
      }
    }
  }

  if (blunder) {
    const bCtx = blunder.teamId === home.id ? homeTeamCtx : awayTeamCtx;
    const activeAtBlunder = getActivePitchPlayersAtMinute(bCtx, blunder.minute);
    if (!activeAtBlunder.some((p) => p.player.id === blunder?.playerId)) {
      const culpritSlot = (
        blunder.teamId === home.id
          ? homeSubFlow.allParticipants
          : awaySubFlow.allParticipants
      ).find((s) => s.player.id === blunder?.playerId);
      if (culpritSlot) {
        const minOk = clamp(
          Math.min(blunder.minute, Math.max(culpritSlot.enteredMinute + 1, culpritSlot.exitedMinute - 1)),
          1,
          89
        );
        blunder.minute = minOk;
      }
    }
  }

  // --- SINGLE SOURCE OF TRUTH: UNIFIED MATCH LEDGER ---
  const matchLedger = buildUnifiedMatchLedger({
    home,
    away,
    homeEvaluatedXI,
    awayEvaluatedXI,
    homeParticipants: homeSubFlow.allParticipants,
    awayParticipants: awaySubFlow.allParticipants,
    goals,
    events,
    baseMatchEvents,
    defensiveEvents,
    substitutions,
    homeGkSaves,
    awayGkSaves,
    homePossession: matchStats.home.possession,
    awayPossession: matchStats.away.possession,
    isRivalry: rivalry.isRivalry,
    blunder,
    pitchBrawl,
    pitchAndWeather,
    wetPitchAlreadyApplied: true,
    captainAuraAlreadyApplied: true,
  });

  events.sort((a, b) => a.minute - b.minute);
  substitutions.sort((a, b) => a.minute - b.minute);

  const homePlayerStats = buildTeamPlayerStatLines({
    participants: homeSubFlow.allParticipants,
    substitutions: substitutions.filter((s) => s.teamId === home.id),
    goals,
    events,
    teamId: home.id,
    teamStats: matchStats.home,
    teamGoalsFor: homeGoals,
    teamGoalsAgainst: awayGoals,
    teamWon: outcome === 'HOME_WIN',
    teamDrew: outcome === 'DRAW',
    blunderEvent: blunder,
    defensiveCredits,
    gkSweeperSuccessIds,
  });

  const awayPlayerStats = buildTeamPlayerStatLines({
    participants: awaySubFlow.allParticipants,
    substitutions: substitutions.filter((s) => s.teamId === away.id),
    goals,
    events,
    teamId: away.id,
    teamStats: matchStats.away,
    teamGoalsFor: awayGoals,
    teamGoalsAgainst: homeGoals,
    teamWon: outcome === 'AWAY_WIN',
    teamDrew: outcome === 'DRAW',
    blunderEvent: blunder,
    defensiveCredits,
    gkSweeperSuccessIds,
  });

  const allParticipants = [
    ...homeSubFlow.allParticipants,
    ...awaySubFlow.allParticipants,
  ].filter((s) => s.player.originClubId !== 'academy');

  const playerStaminaLoss: Record<string, number> = {};
  const playerStaminaRecovery: Record<string, number> = {};
  computeRealisticSeasonStaminaBalance(
    homeSubFlow.allParticipants,
    home.strategy,
    playerStaminaLoss,
    playerStaminaRecovery,
    pitchAndWeather,
    home.coach.traits ?? [],
    homeInfraEffects.staminaDrainMultiplier
  );
  computeRealisticSeasonStaminaBalance(
    awaySubFlow.allParticipants,
    away.strategy,
    playerStaminaLoss,
    playerStaminaRecovery,
    pitchAndWeather,
    away.coach.traits ?? [],
    awayInfraEffects.staminaDrainMultiplier
  );

  // Sync team defensive counts directly with ledger entries (100% consistency)
  const countLedger = (
    side: 'HOME' | 'AWAY',
    eventType: UnifiedMatchLedgerEntry['eventType']
  ) => matchLedger.filter((e) => e.side === side && e.eventType === eventType).length;

  matchStats.home.saves = countLedger('HOME', 'GREAT_SAVE');
  matchStats.away.saves = countLedger('AWAY', 'GREAT_SAVE');
  matchStats.home.interceptions = countLedger('HOME', 'INTERCEPT');
  matchStats.away.interceptions = countLedger('AWAY', 'INTERCEPT');
  matchStats.home.clearances = countLedger('HOME', 'CLEARANCE');
  matchStats.away.clearances = countLedger('AWAY', 'CLEARANCE');
  matchStats.home.shotsBlocked = countLedger('HOME', 'SHOT_BLOCKED');
  matchStats.away.shotsBlocked = countLedger('AWAY', 'SHOT_BLOCKED');
  matchStats.home.sweeperRushes = countLedger('HOME', 'GK_SWEEPER_RUSH');
  matchStats.away.sweeperRushes = countLedger('AWAY', 'GK_SWEEPER_RUSH');

  // STEP 1: Compute PlayerMatchPerformanceStats & balanced finalRatings from ledger
  const playerPerformanceStats = accumulatePlayerPerformanceFromLedger({
    ledger: matchLedger,
    homeParticipants: homeSubFlow.allParticipants,
    awayParticipants: awaySubFlow.allParticipants,
    outcome,
    pitchBrawl,
  });

  // STEP 2: Overwrite ALL slot ratings & PlayerMatchStatLine + generate positional technical stats
  const technicalHighlightEvents: MatchEvent[] = [];
  const syncSideStatsFromLedger = (
    participants: EvaluatedPlayerSlot[],
    statLines: PlayerMatchStatLine[],
    teamId: string,
    teamWon: boolean,
    teamConceded: number
  ) => {
    for (const slot of participants) {
      const perf = playerPerformanceStats[slot.player.id];
      if (!perf) continue;
      const line = statLines.find((l) => l.playerId === slot.player.id);
      const mins = Math.max(1, slot.exitedMinute - slot.enteredMinute);
      const p = slot.player;
      const techStats = generatePositionalMatchTechnicalStats({
        player: {
          id: p.id,
          name: p.name,
          age: p.age,
          nationality: p.nationality,
          shirtNumber: p.shirtNumber ?? 10,
          primaryPosition: (slot.assignedPos ?? p.primaryPos) as TacticalPosition,
          secondaryPositions: [],
          attributes: {
            pace: p.pace ?? p.baseOvr,
            shooting: p.shooting ?? p.baseOvr,
            passing: p.passing ?? p.baseOvr,
            dribbling: p.dribbling ?? p.baseOvr,
            defending: p.defending ?? p.baseOvr,
            physical: p.physical ?? p.baseOvr,
            vision: p.vision ?? p.baseOvr,
            heading: p.heading ?? p.baseOvr,
            goalkeeping: p.goalkeeping ?? (slot.assignedPos === 'GK' ? p.baseOvr : 16),
          },
          overall: p.overall ?? p.baseOvr,
          potential: p.potential ?? p.baseOvr,
          stamina: p.stamina,
          injuryMatchesRemaining: 0,
          yellowCardsAccumulated: 0,
          suspendedMatchesRemaining: 0,
          seasonStats: {
            appearances: p.seasonApps,
            goals: p.seasonGoals,
            assists: p.seasonAssists,
            cleanSheets: p.seasonCleanSheets,
            averageRating: p.seasonAvgRating ?? 6.5,
          },
          traits: p.traits,
          contract: p.contract ?? {
            annualSalary: 1,
            yearsRemaining: 1,
            contractType: 'STANDARD',
            yearsWithClub: 1,
            hasTeamOption: false,
            isTwoWay: false,
          },
        },
        minutesPlayed: mins,
        goalsScored: perf.goals,
        assistsMade: perf.assists,
        goalsConcededByTeam: teamConceded,
        teamWon,
        matchSeed:
          (p.name.charCodeAt(0) * 31 + homeGoals * 13 + awayGoals * 17 + mins) %
          997,
      });

      const blendedRating = Number(
        clamp(perf.finalRating * 0.6 + techStats.matchRating * 0.4, 4.5, 10.0).toFixed(1)
      );
      perf.finalRating = blendedRating;
      slot.matchRating = blendedRating;

      if (line) {
        line.goals = perf.goals;
        line.assists = perf.assists;
        line.saves = Math.max(perf.saves, techStats.saves);
        line.shots = Math.max(line.shots, perf.shots);
        line.shotsOnTarget = Math.max(
          line.shotsOnTarget,
          perf.shotsOnTarget,
          techStats.shotsOnTarget
        );
        line.passesCompleted = techStats.passesCompleted;
        line.passesAttempted = techStats.passesAttempted;
        line.dribblesCompleted = techStats.dribblesCompleted;
        line.dribblesAttempted = techStats.dribblesAttempted;
        line.tacklesAndInterceptions = techStats.tacklesAndInterceptions;
        line.technicalCommentary = techStats.highlightCommentary;
        line.foulsCommitted = Math.max(line.foulsCommitted, perf.foulsCommitted);
        line.yellowCard = perf.yellowCards > 0;
        line.redCard = perf.redCards > 0;
        line.goalsConceded =
          slot.assignedPos === 'GK' ? perf.goalsConcededWhileOnPitch : line.goalsConceded;
        line.matchRating = blendedRating;
      }

      if (techStats.highlightCommentary && technicalHighlightEvents.length < 3) {
        technicalHighlightEvents.push({
          minute: Math.min(89, Math.max(55, 60 + technicalHighlightEvents.length * 11)),
          type: slot.assignedPos === 'GK' ? 'GREAT_SAVE' : 'INTERCEPT',
          teamId,
          playerId: p.id,
          playerName: p.name,
          icon: slot.assignedPos === 'GK' ? '🧤' : '📊',
          title: `Sorotan Teknis · ${p.name}`,
          narrative: techStats.highlightCommentary,
        });
      }
    }
  };

  syncSideStatsFromLedger(
    homeSubFlow.allParticipants,
    homePlayerStats,
    home.id,
    outcome === 'HOME_WIN',
    awayGoals
  );
  syncSideStatsFromLedger(
    awaySubFlow.allParticipants,
    awayPlayerStats,
    away.id,
    outcome === 'AWAY_WIN',
    homeGoals
  );

  // Pick Man of the Match strictly from the highest finalRating
  const eligibleMotmSlots = allParticipants.filter(
    (s) =>
      s.exitedMinute - s.enteredMinute >= 25 &&
      !events.some((e) => e.playerId === s.player.id && e.type === 'RED_CARD') &&
      !goals.some((g) => g.isOwnGoal && g.scorerId === s.player.id)
  );
  const motmPool = eligibleMotmSlots.length > 0 ? eligibleMotmSlots : allParticipants;
  let bestMotmSlot = motmPool[0] ?? homeEvaluatedXI[0];
  for (const slot of motmPool) {
    if (slot.matchRating > bestMotmSlot.matchRating) {
      bestMotmSlot = slot;
    }
  }

  // STEP 3: Compute OVR delta, Morale delta, and Form strictly using the NEW finalRatings
  const playerNextForm: Record<string, number> = {};
  const playerNextMorale: Record<string, number> = {};
  const playerOvrDelta: Record<string, number> = {};
  const playerMinutesPlayed: Record<string, number> = {};

  const homeAvgOvr = average(homeEvaluatedXI.map((s) => s.player.baseOvr));
  const awayAvgOvr = average(awayEvaluatedXI.map((s) => s.player.baseOvr));

  const applyParticipantEvolution = (
    participants: EvaluatedPlayerSlot[],
    statLines: PlayerMatchStatLine[],
    teamCleanSheet: boolean,
    teamWon: boolean,
    teamDrew: boolean,
    teamOvrDiff: number,
    goalDiff: number,
    leadershipComposure: number,
    isHomeTeam: boolean
  ) => {
    for (const slot of participants) {
      const pid = slot.player.id;
      if (slot.player.originClubId === 'academy') continue;

      const perf = playerPerformanceStats[pid];
      const finalRating = perf?.finalRating ?? slot.matchRating;
      slot.matchRating = finalRating;
      const mins = Math.max(1, slot.exitedMinute - slot.enteredMinute);
      const line = statLines.find((l) => l.playerId === pid);
      const penaltiesConceded = goals.filter(
        (g) => g.isPenalty && g.concededPenaltyById === pid
      ).length;
      const isMotm = pid === bestMotmSlot.player.id;
      const defContribCount = perf
        ? perf.interceptions + perf.clearances + perf.shotsBlocked
        : 0;

      const ovrDelta = computeAntiInflationOvrDelta({
        slot,
        minutesPlayed: mins,
        goals: perf?.goals ?? line?.goals ?? 0,
        assists: perf?.assists ?? line?.assists ?? 0,
        ownGoals: line?.ownGoals ?? 0,
        penaltiesConceded,
        yellowCard: (perf?.yellowCards ?? 0) > 0 || (line?.yellowCard ?? false),
        redCard: (perf?.redCards ?? 0) > 0 || (line?.redCard ?? false),
        isMotm,
        teamCleanSheet,
        perfStats: perf,
      });

      const nextMorale = computeNextPlayerMorale({
        player: slot.player,
        minutesPlayed: mins,
        isStarter: !slot.isSubstitute,
        matchRating: finalRating,
        goals: perf?.goals ?? line?.goals ?? 0,
        assists: perf?.assists ?? line?.assists ?? 0,
        ownGoals: line?.ownGoals ?? 0,
        penaltiesConceded,
        yellowCard: (perf?.yellowCards ?? 0) > 0 || (line?.yellowCard ?? false),
        redCard: (perf?.redCards ?? 0) > 0 || (line?.redCard ?? false),
        isMotm,
        teamWon,
        teamDrew,
        teamOvrDiff,
        goalDiff,
        harmonyScore: slot.harmonyScore,
        leadershipComposure,
        isHomeTeam,
        supporterImpact,
        philosophyEval: isHomeTeam ? homePhilosophy : awayPhilosophy,
        blunders: perf?.blunders ?? 0,
        defensiveContributionCount: defContribCount,
        tacticalHighlights: perf?.tacticalHighlights ?? 0,
      });

      if (line) {
        line.matchRating = finalRating;
        line.ovrDelta = ovrDelta;
        line.moraleAfter = nextMorale;
      }

      playerNextForm[pid] = computeOrnsteinUhlenbeckNextForm(
        slot,
        finalRating,
        mins
      );
      playerNextMorale[pid] = nextMorale;
      playerOvrDelta[pid] = ovrDelta;
      playerMinutesPlayed[pid] = mins;
    }
  };

  applyParticipantEvolution(
    homeSubFlow.allParticipants,
    homePlayerStats,
    awayGoals === 0,
    outcome === 'HOME_WIN',
    outcome === 'DRAW',
    homeAvgOvr - awayAvgOvr,
    homeGoals - awayGoals,
    homeLeadership.composureBonus,
    true
  );
  applyParticipantEvolution(
    awaySubFlow.allParticipants,
    awayPlayerStats,
    homeGoals === 0,
    outcome === 'AWAY_WIN',
    outcome === 'DRAW',
    awayAvgOvr - homeAvgOvr,
    awayGoals - homeGoals,
    awayLeadership.composureBonus,
    false
  );

  const updateUnusedBenchMorale = (
    club: ClubSetup,
    teamWon: boolean,
    teamDrew: boolean,
    teamOvrDiff: number,
    goalDiff: number,
    leadershipComposure: number,
    isHomeTeam: boolean
  ) => {
    for (const p of club.bench ?? []) {
      if (playerMinutesPlayed[p.id] !== undefined || p.originClubId === 'academy') continue;
      playerNextMorale[p.id] = computeNextPlayerMorale({
        player: p,
        minutesPlayed: 0,
        isStarter: false,
        matchRating: 6.0,
        goals: 0,
        assists: 0,
        ownGoals: 0,
        penaltiesConceded: 0,
        yellowCard: false,
        redCard: false,
        isMotm: false,
        teamWon,
        teamDrew,
        teamOvrDiff,
        goalDiff,
        harmonyScore: 65,
        leadershipComposure,
        isHomeTeam,
        supporterImpact,
        philosophyEval: isHomeTeam ? homePhilosophy : awayPhilosophy,
      });
    }
  };

  updateUnusedBenchMorale(
    home,
    outcome === 'HOME_WIN',
    outcome === 'DRAW',
    homeAvgOvr - awayAvgOvr,
    homeGoals - awayGoals,
    homeLeadership.composureBonus,
    true
  );
  updateUnusedBenchMorale(
    away,
    outcome === 'AWAY_WIN',
    outcome === 'DRAW',
    awayAvgOvr - homeAvgOvr,
    awayGoals - homeGoals,
    awayLeadership.composureBonus,
    false
  );

  // STEP 4: Build Single-Source-of-Truth PostMatchPlayerConsequence map from ledger & events
  const postMatchConsequences: Record<string, PostMatchPlayerConsequence> = {};
  for (const slot of allParticipants) {
    const pid = slot.player.id;
    if (slot.player.originClubId === 'academy') continue;
    const perf = playerPerformanceStats[pid];
    const mins = playerMinutesPlayed[pid] ?? Math.max(1, slot.exitedMinute - slot.enteredMinute);
    const yellowCardsEarned =
      perf?.yellowCards ??
      events.filter((e) => e.playerId === pid && e.type === 'YELLOW_CARD').length;
    const redCardEvent = events.find(
      (e) => e.playerId === pid && e.type === 'RED_CARD'
    );
    const yellowCardEvent = events.find(
      (e) => e.playerId === pid && e.type === 'YELLOW_CARD'
    );
    const ledgerCardEntry = matchLedger.find(
      (l) => l.eventType === 'CARD' && l.primaryPlayerId === pid
    );
    const redCardEarned =
      (perf?.redCards ?? 0) > 0 || Boolean(redCardEvent);

    const cardIncident =
      redCardEvent?.cardIncident ??
      (ledgerCardEntry?.cardKind === 'RED' || ledgerCardEntry?.cardKind === 'SECOND_YELLOW'
        ? ledgerCardEntry.cardIncident
        : undefined) ??
      yellowCardEvent?.cardIncident ??
      ledgerCardEntry?.cardIncident;

    const inBrawlRed = Boolean(pitchBrawl?.redCardPlayerIds.includes(pid));
    const suspendedMatchesAdded = redCardEarned
      ? cardIncident?.suspensionMatches && cardIncident.suspensionMatches > 0
        ? cardIncident.suspensionMatches
        : inBrawlRed
          ? 3
          : 1
      : 0;

    const injEvent = events.find((e) => e.playerId === pid && e.type === 'INJURY');
    const injLedgerEntry = matchLedger.find(
      (l) => l.eventType === 'INJURY' && l.primaryPlayerId === pid
    );
    const injuryReport = injEvent?.injuryReport ?? injLedgerEntry?.injuryReport;
    const injuredMatchesAdded = injuryReport
      ? injuryReport.matchesOut
      : injEvent
        ? clamp(injEvent.injuryWeeks ?? 1, 1, 10)
        : 0;
    const injuryReason = injuryReport
      ? injuryReport.diagnosisLabel
      : injEvent
        ? injEvent.injurySource === 'OPPONENT_FOUL'
          ? 'Cedera akibat benturan/tekel keras lawan'
          : 'Cedera otot akibat kelelahan laga'
        : undefined;
    const prevMorale = slot.player.morale ?? 68;
    const nextMorale = playerNextMorale[pid] ?? prevMorale;

    postMatchConsequences[pid] = {
      playerId: pid,
      playerName: slot.player.name,
      minutesPlayed: mins,
      finalRating: perf?.finalRating ?? slot.matchRating,
      staminaDelta: -Math.round(playerStaminaLoss[pid] ?? 0),
      moraleDelta: Math.round(nextMorale - prevMorale),
      ovrDelta: playerOvrDelta[pid] ?? 0,
      yellowCardsEarned,
      redCardEarned,
      suspendedMatchesAdded,
      injuredMatchesAdded,
      injuryReason,
      injuryReport,
      cardIncident,
    };
  }

  // Sync matchEvents GREAT_SAVE entries with exact ledger GREAT_SAVE entries
  const syncedSaveMatchEvents: MatchEvent[] = matchLedger
    .filter((e) => e.eventType === 'GREAT_SAVE')
    .map((e) => {
      const defClub = e.side === 'HOME' ? home : away;
      const attClub = e.side === 'HOME' ? away : home;
      const gkName = e.primaryPlayerName ?? `Kiper ${defClub.name}`;
      const shooterName = e.secondaryPlayerName ?? `penyerang ${attClub.name}`;
      return {
        minute: e.minute,
        type: 'GREAT_SAVE' as const,
        teamId: defClub.id,
        playerId: e.primaryPlayerId,
        playerName: gkName,
        opponentPlayerId: e.secondaryPlayerId,
        opponentPlayerName: shooterName,
        icon: '🧤',
        title: `${e.minute}' Penyelamatan Refleks (${defClub.name})`,
        narrative: `Penyelamatan refleks luar biasa dari ${gkName} (${defClub.name}) menepis tembakan berbahaya ${shooterName}!`,
      };
    });

  const matchEvents: MatchEvent[] = [
    ...baseMatchEvents.filter((e) => e.type !== 'GREAT_SAVE'),
    ...syncedSaveMatchEvents,
    ...defensiveEvents,
    ...technicalHighlightEvents,
    ...(blunder
      ? [
          {
            minute: blunder.minute,
            type: 'BLUNDER' as const,
            teamId: blunder.teamId,
            playerId: blunder.playerId,
            playerName: blunder.playerName,
            icon: '💥',
            title: `${blunder.minute}' Blunder Fatal (${blunder.playerName})`,
            narrative: blunder.narrative,
          },
        ]
      : []),
    ...(pitchBrawl
      ? [
          {
            minute: pitchBrawl.minute,
            type: 'PITCH_BRAWL' as const,
            teamId: pitchBrawl.triggerTeamId,
            playerId: pitchBrawl.provokerPlayerId,
            playerName: pitchBrawl.provokerPlayerName,
            opponentPlayerId: pitchBrawl.victimPlayerId,
            opponentPlayerName: pitchBrawl.victimPlayerName,
            icon: '🚨',
            title: pitchBrawl.headline,
            narrative: pitchBrawl.narrative,
          },
        ]
      : []),
  ].sort((a, b) => a.minute - b.minute);

  const supporterAtmosphere = buildSupporterAtmosphereNarrative({
    homeClubName: home.name,
    awayClubName: away.name,
    supporterImpact,
    rivalry,
    homePhilosophy,
    awayPhilosophy,
    homeGoals,
    awayGoals,
    outcome,
    homeStats: matchStats.home,
    awayStats: matchStats.away,
    homeStrategyId: home.strategy.id,
    awayStrategyId: away.strategy.id,
  });

  const narrative = generateVariedMatchNarrative(
    home,
    away,
    homeGoals,
    awayGoals,
    outcome,
    preMatchQuantum.interferenceCosine,
    h2h.duels,
    goals,
    events,
    substitutions,
    matchEvents,
    bestMotmSlot.player.name,
    bestMotmSlot.matchRating,
    matchStats,
    supporterImpact,
    supporterAtmosphere,
    rivalry,
    homePhilosophy,
    awayPhilosophy
  );

  const editorial =
    narrative.editorial ??
    generateDynamicPostMatchEditorial({
      home,
      away,
      homeGoals,
      awayGoals,
      outcome,
      matchStats,
      goals,
      events,
      matchEvents,
      supporterImpact,
      rivalry,
      homePhilosophy,
      awayPhilosophy,
      motmName: bestMotmSlot.player.name,
    });

  const spotlightHooks = detectMatchSpotlightHooks({
    home,
    away,
    homeGoals,
    awayGoals,
    outcome,
    goals,
    events,
    matchEvents,
    substitutions,
    homeEvaluatedXI,
    awayEvaluatedXI,
    homeParticipants: homeSubFlow.allParticipants,
    awayParticipants: awaySubFlow.allParticipants,
    matchStats,
    rivalry,
    rivalryDynamicTag: rivalryImpact.rivalryDynamicTag,
    homePhilosophy,
    awayPhilosophy,
  });

  // Pemeriksaan aturan FIFA/IFAB: Tim dengan < 7 pemain aktif langsung dinyatakan kalah Walkover 3-0
  const homeSentOffCount = events.filter(
    (e) => e.teamId === home.id && e.type === 'RED_CARD'
  ).length;
  const awaySentOffCount = events.filter(
    (e) => e.teamId === away.id && e.type === 'RED_CARD'
  ).length;
  const homeActiveCount = Math.max(0, 11 - homeSentOffCount);
  const awayActiveCount = Math.max(0, 11 - awaySentOffCount);

  let walkoverResult: WalkoverForfeitResult | null = null;
  let effectiveHomeGoals = homeGoals;
  let effectiveAwayGoals = awayGoals;
  let effectiveOutcome = outcome;

  if (homeActiveCount < 7 || awayActiveCount < 7) {
    const homeForfeits = homeActiveCount < 7;
    const forfeitClub = homeForfeits ? home : away;
    const winClub = homeForfeits ? away : home;
    const redTriggerEv = [...events]
      .filter((e) => e.teamId === forfeitClub.id && e.type === 'RED_CARD')
      .sort((a, b) => b.minute - a.minute)[0];
    const woMinute = Math.max(15, redTriggerEv?.minute ?? 78);
    effectiveHomeGoals = homeForfeits ? 0 : 3;
    effectiveAwayGoals = homeForfeits ? 3 : 0;
    effectiveOutcome = homeForfeits ? 'AWAY_WIN' : 'HOME_WIN';
    walkoverResult = {
      triggered: true,
      forfeitingClubId: forfeitClub.id,
      forfeitingClubName: forfeitClub.name,
      beneficiaryClubId: winClub.id,
      beneficiaryClubName: winClub.name,
      activePlayersRemaining: homeForfeits ? homeActiveCount : awayActiveCount,
      minute: woMinute,
      awardedScore: homeForfeits ? '0-3' : '3-0',
      reason: `${forfeitClub.name} menyisakan kurang dari 7 pemain aktif (${homeForfeits ? homeActiveCount : awayActiveCount} pemain) akibat kartu merah. Sesuai hukum IFAB, laga dihentikan & kemenangan Walkover 3-0 diberikan kepada ${winClub.name}.`,
    };
  }

  const threePhaseBroadcast = buildThreePhaseMatchBroadcast({
    home,
    away,
    homeGoals: effectiveHomeGoals,
    awayGoals: effectiveAwayGoals,
    outcome: effectiveOutcome,
    goals,
    events,
    matchEvents,
    substitutions,
    homeEvaluatedXI,
    awayEvaluatedXI,
    homeParticipants: homeSubFlow.allParticipants,
    awayParticipants: awaySubFlow.allParticipants,
    matchStats,
    supporterImpact,
    supporterAtmosphere,
    rivalry,
    headToHead,
    rivalryImpact,
    spotlightHooks,
    homePhilosophy,
    awayPhilosophy,
    editorial,
    motmName: bestMotmSlot.player.name,
    motmRating: bestMotmSlot.matchRating,
    motmPlayerId: bestMotmSlot.player.id,
    blunder,
    pitchBrawl,
    matchLedger,
    pitchAndWeather,
    playerSeasonContexts: resolvedPlayerSeasonContexts,
    tacticalShifts,
    walkoverResult,
  });

  // Terapkan pemulihan stamina +4% dari Cooling Break resmi FIFA (menit 30' & 75')
  const coolingRecoveryBonus =
    (threePhaseBroadcast.phase2LiveMatch.coolingBreaks?.length ?? 0) * 4;
  if (coolingRecoveryBonus > 0) {
    for (const pid of Object.keys(playerStaminaLoss)) {
      playerStaminaLoss[pid] = Math.max(
        4,
        Math.round(playerStaminaLoss[pid] - coolingRecoveryBonus)
      );
    }
  }

  const homeAvgStamina =
    homeEvaluatedXI.length > 0
      ? homeEvaluatedXI.reduce((s, x) => s + (x.player.stamina ?? 80), 0) /
        homeEvaluatedXI.length
      : 80;
  const awayAvgStamina =
    awayEvaluatedXI.length > 0
      ? awayEvaluatedXI.reduce((s, x) => s + (x.player.stamina ?? 80), 0) /
        awayEvaluatedXI.length
      : 80;
  const homeAvgMorale =
    homeEvaluatedXI.length > 0
      ? homeEvaluatedXI.reduce((s, x) => s + (x.player.morale ?? 70), 0) /
        homeEvaluatedXI.length
      : 70;
  const awayAvgMorale =
    awayEvaluatedXI.length > 0
      ? awayEvaluatedXI.reduce((s, x) => s + (x.player.morale ?? 70), 0) /
        awayEvaluatedXI.length
      : 70;

  const homeInjuriesInMatch = events.filter(
    (e) => e.teamId === home.id && e.type === 'INJURY'
  ).length;
  const awayInjuriesInMatch = events.filter(
    (e) => e.teamId === away.id && e.type === 'INJURY'
  ).length;

  const rivalryHeatNorm = rivalry.isRivalry
    ? rivalry.intensity === 'HISTORIC_DERBY'
      ? 0.9
      : rivalry.intensity === 'FIERCE_RIVALRY'
        ? 0.65
        : rivalry.intensity === 'EUROPEAN_GRUDGE'
          ? 0.5
          : 0.3
    : 0;

  const hadVarControversyInMatch = Boolean(
    threePhaseBroadcast.phase2LiveMatch.hadVarControversyInMatch
  );

  const activeReferee: MatchRefereeProfile =
    assignedReferee ??
    assignRotatedMatchReferee({
      matchweek: seasonMeetings.length + 1,
      homeClubId: home.id,
      awayClubId: away.id,
    });
  const refTraitMods = aggregateRefereeTraitModifiers(activeReferee.traits);

  // Terapkan pengaruh halus trait wasit pada pelanggaran & kartu (tetap realistis)
  if (Math.abs(refTraitMods.foulRateMult - 1) > 0.01) {
    matchStats.home.fouls = Math.max(
      4,
      Math.round(matchStats.home.fouls * refTraitMods.foulRateMult)
    );
    matchStats.away.fouls = Math.max(
      4,
      Math.round(matchStats.away.fouls * refTraitMods.foulRateMult)
    );
  }
  if (refTraitMods.cardRateMult >= 1.12) {
    const extraTarget = activeReferee.name.length % 2 === 0 ? matchStats.home : matchStats.away;
    extraTarget.yellowCards = Math.min(7, extraTarget.yellowCards + 1);
  } else if (refTraitMods.cardRateMult <= 0.88 && matchStats.away.yellowCards >= 2) {
    matchStats.away.yellowCards = Math.max(0, matchStats.away.yellowCards - 1);
  }

  const coachDirectives = generateAutonomousCoachDirectives({
    home: {
      clubId: home.id,
      clubName: home.name,
      coachId: home.coach.id,
      coachName: home.coach.name,
      tacticalRating: home.coach.tacticalRating ?? 74,
      traits: home.coach.traits,
      touchlineBanRemaining: home.coach.touchlineBanRemaining ?? 0,
      formationName: home.formation.name,
      strategyName: home.strategy.name,
      avgStamina: homeAvgStamina,
      lowStaminaCount: homeEvaluatedXI.filter(
        (x) => (x.player.stamina ?? 80) < FITNESS_THRESHOLDS.LOW_STAMINA_ALERT_THRESHOLD
      ).length,
      morale: homeAvgMorale,
      yellowCards: matchStats.home.yellowCards,
      redCards: matchStats.home.redCards,
      subsUsed: substitutions.filter((s) => s.teamId === home.id).length,
      goalsFor: homeGoals,
      goalsAgainst: awayGoals,
      injuriesCount: homeInjuriesInMatch,
      isHome: true,
    },
    away: {
      clubId: away.id,
      clubName: away.name,
      coachId: away.coach.id,
      coachName: away.coach.name,
      tacticalRating: away.coach.tacticalRating ?? 74,
      traits: away.coach.traits,
      touchlineBanRemaining: away.coach.touchlineBanRemaining ?? 0,
      formationName: away.formation.name,
      strategyName: away.strategy.name,
      avgStamina: awayAvgStamina,
      lowStaminaCount: awayEvaluatedXI.filter(
        (x) => (x.player.stamina ?? 80) < FITNESS_THRESHOLDS.LOW_STAMINA_ALERT_THRESHOLD
      ).length,
      morale: awayAvgMorale,
      yellowCards: matchStats.away.yellowCards,
      redCards: matchStats.away.redCards,
      subsUsed: substitutions.filter((s) => s.teamId === away.id).length,
      goalsFor: awayGoals,
      goalsAgainst: homeGoals,
      injuriesCount: awayInjuriesInMatch,
      isHome: false,
    },
    rivalryHeat: rivalryHeatNorm,
    supporterAtmosphere: supporterImpact.effectiveMatchdayAtmosphere ?? 72,
    weatherCondition: pitchAndWeather?.weatherLabel ?? '',
    hasVarDrama: hadVarControversyInMatch,
    refereeName: activeReferee.name,
    refereeCoachToleranceDelta: refTraitMods.coachToleranceDelta,
  });

  // Hubungkan dampak moral arahan pelatih (positif/negatif) ke status akhir pemain
  for (const s of homeEvaluatedXI) {
    const pid = s.player.id;
    const base = playerNextMorale[pid] ?? s.player.morale ?? 70;
    playerNextMorale[pid] = Math.max(
      15,
      Math.min(99, Math.round(base + coachDirectives.homeNetMorale))
    );
  }
  for (const s of awayEvaluatedXI) {
    const pid = s.player.id;
    const base = playerNextMorale[pid] ?? s.player.morale ?? 70;
    playerNextMorale[pid] = Math.max(
      15,
      Math.min(99, Math.round(base + coachDirectives.awayNetMorale))
    );
  }

  const commentaryTexts = (
    threePhaseBroadcast.phase2LiveMatch.entries ?? []
  ).map((e) => `${e.headline} ${e.commentary}`);

  const refereeScrutiny = evaluateMatchRefereeScrutiny({
    referee: activeReferee,
    homeClubName: home.name,
    awayClubName: away.name,
    homeGoals,
    awayGoals,
    homeFouls: matchStats.home.fouls,
    awayFouls: matchStats.away.fouls,
    homeYellowCards: matchStats.home.yellowCards,
    awayYellowCards: matchStats.away.yellowCards,
    homeRedCards: matchStats.home.redCards,
    awayRedCards: matchStats.away.redCards,
    isRivalry: Boolean(rivalry.isRivalry),
    hasPitchBrawl: Boolean(pitchBrawl),
    hadVarControversyInMatch,
    coachBookedOrSentOff:
      coachDirectives.homeCoachBooked ||
      coachDirectives.homeCoachSentOff ||
      coachDirectives.awayCoachBooked ||
      coachDirectives.awayCoachSentOff,
    hadRefereeCoachConflict: coachDirectives.hadCoachRefereeConflict,
    injuryCountInMatch: homeInjuriesInMatch + awayInjuriesInMatch,
    goalMinutes: goals.map((g) => g.minute),
    eventTexts: [
      ...commentaryTexts,
      ...matchEvents.map((e) => `${e.title} ${e.narrative}`),
    ],
    matchSeedKey: `${home.id}_${away.id}_${homeGoals}_${awayGoals}_${matchStats.home.yellowCards}_${matchStats.away.yellowCards}`,
  });

  return validateMatchIntegrity(
    {
      homeClubId: home.id,
      awayClubId: away.id,
      homeGoals: effectiveHomeGoals,
      awayGoals: effectiveAwayGoals,
      outcome: effectiveOutcome,
      bornProbabilities: preMatchQuantum.probabilities,
      interferenceCosine: preMatchQuantum.interferenceCosine,
      effectivePhaseRad,
      decoherenceFactor,
      supporterImpact,
      supporterAtmosphere,
      rivalry,
      headToHead,
      homePhilosophy,
      awayPhilosophy,
      zoneDuels: h2h.duels,
      goals,
      events,
      matchEvents,
      substitutions,
      homeEvaluatedXI,
      awayEvaluatedXI,
      homePlayerStats,
      awayPlayerStats,
      homeLeadership,
      awayLeadership,
      playerStaminaLoss,
      playerStaminaRecovery,
      playerNextForm,
      playerNextMorale,
      playerOvrDelta,
      playerMinutesPlayed,
      homeGkSaves: matchStats.home.saves,
      awayGkSaves: matchStats.away.saves,
      homeFouls: matchStats.home.fouls,
      awayFouls: matchStats.away.fouls,
      homeYellowCards: matchStats.home.yellowCards,
      awayYellowCards: matchStats.away.yellowCards,
      homeRedCards: matchStats.home.redCards,
      awayRedCards: matchStats.away.redCards,
      rivalryDynamicTag: rivalryImpact.rivalryDynamicTag,
      blunder,
      pitchBrawl,
      matchStats,
      motmPlayerId: bestMotmSlot.player.id,
      motmPlayerName: bestMotmSlot.player.name,
      motmRating: bestMotmSlot.matchRating,
      narrative,
      editorial,
      threePhaseBroadcast,
      matchLedger,
      playerPerformanceStats,
      postMatchConsequences,
      pitchAndWeather,
      liveMomentumState:
        threePhaseBroadcast.phase2LiveMatch.finalMomentumState ??
        intervalMomentumState,
      matchDisciplineState:
        threePhaseBroadcast.phase2LiveMatch.matchDisciplineState,
      forceInjurySubMinutes:
        threePhaseBroadcast.phase2LiveMatch.forceInjurySubMinutes,
      hadVarControversyInMatch,
      stoppageTimeFirstHalf:
        threePhaseBroadcast.phase2LiveMatch.stoppageTimeFirstHalf,
      stoppageTimeSecondHalf:
        threePhaseBroadcast.phase2LiveMatch.stoppageTimeSecondHalf,
      stoppageTimeBreakdown:
        threePhaseBroadcast.phase2LiveMatch.stoppageTimeBreakdown,
      coolingBreaks: threePhaseBroadcast.phase2LiveMatch.coolingBreaks,
      walkoverResult:
        threePhaseBroadcast.phase2LiveMatch.walkoverResult ?? walkoverResult,
      coachDirectives,
      refereeScrutiny,
      quantumPrinciplesSummary: {
        entangledPairCount: Math.floor(
          ([...homeEvaluatedXI, ...awayEvaluatedXI].filter(
            (s) => (s.entangledPartnerIds?.length ?? 0) > 0
          ).length) / 2
        ),
        observerPressureActive: isHighPressureObserverMatch,
        homeTunnelBreakthrough: homeTunnelGoals > 0,
        awayTunnelBreakthrough: awayTunnelGoals > 0,
        homeSuperpositionActive: Boolean(homeTacticEval.superpositionBonusApplied),
        awaySuperpositionActive: Boolean(awayTacticEval.superpositionBonusApplied),
        homeZenoOverTinker: (homeEvaluatedXI[0]?.quantumZenoHarmonyPenalty ?? 0) < 0,
        awayZenoOverTinker: (awayEvaluatedXI[0]?.quantumZenoHarmonyPenalty ?? 0) < 0,
      },
      tacticalShifts,
      intervalTraces,
      staminaDrainApplied: {
        home: home.strategy.staminaDrain,
        away: away.strategy.staminaDrain,
      },
    },
    home,
    away
  );
}

export function validateMatchIntegrity(
  result: MatchSimulationResult,
  homeClub: ClubSetup,
  awayClub: ClubSetup
): MatchSimulationResult {
  // 1. Validate & normalize timeline entries (chronological, unique IDs, KICKOFF/HALFTIME/FULLTIME anchors)
  const rawEntries = result.threePhaseBroadcast?.phase2LiveMatch?.entries ?? [];
  const entries = rawEntries.map((e) => ({ ...e }));

  const seenIds = new Set<string>();
  const ensureUniqueId = (entry: LiveCommentaryEntry, idx: number): string => {
    const base =
      entry.id && entry.id.trim().length > 0
        ? entry.id.trim()
        : `evt_${entry.minute}_${idx}_${entry.eventType}`;
    let candidate = base;
    let suffix = 1;
    while (seenIds.has(candidate)) {
      candidate = `${base}_${suffix++}`;
    }
    seenIds.add(candidate);
    return candidate;
  };

  // Ensure KICKOFF at minute 1 index 0
  if (entries.length === 0 || entries[0].eventType !== 'KICKOFF') {
    entries.unshift({
      id: 'evt_1_0_KICKOFF',
      minute: 1,
      periodLabel: 'BABAK PERTAMA',
      eventType: 'KICKOFF',
      badge: 'KICKOFF',
      headline: `Peluit Pertama: ${homeClub.name} vs ${awayClub.name}`,
      commentary: `Pertandingan antara ${homeClub.name} dan ${awayClub.name} resmi dimulai.`,
      runningHomeGoals: 0,
      runningAwayGoals: 0,
      isHighlight: false,
      voiceEmotion: 'CALM_FLOW',
      voiceCueEn: `And we are underway! ${homeClub.name} against ${awayClub.name} kicks off!`,
    });
  } else {
    entries[0].minute = 1;
  }

  // Reconcile GOAL entries 1:1 with result.goals
  const expectedGoals = [...result.goals].sort((a, b) => a.minute - b.minute);
  const matchedGoalIndices = new Set<number>();
  for (let i = entries.length - 1; i >= 0; i--) {
    const e = entries[i];
    if (e.eventType !== 'GOAL') continue;
    const eTeamId = e.teamSide === 'AWAY' ? awayClub.id : homeClub.id;
    let matchIdx = expectedGoals.findIndex(
      (g, idx) =>
        !matchedGoalIndices.has(idx) &&
        g.teamId === eTeamId &&
        g.minute === e.minute &&
        (!e.animationCue?.actorPlayerId || e.animationCue.actorPlayerId === g.scorerId)
    );
    if (matchIdx === -1) {
      matchIdx = expectedGoals.findIndex(
        (g, idx) => !matchedGoalIndices.has(idx) && g.teamId === eTeamId && Math.abs(g.minute - e.minute) <= 1
      );
    }
    if (matchIdx === -1) {
      entries.splice(i, 1);
    } else {
      matchedGoalIndices.add(matchIdx);
    }
  }
  for (let idx = 0; idx < expectedGoals.length; idx++) {
    if (matchedGoalIndices.has(idx)) continue;
    const g = expectedGoals[idx];
    const isHome = g.teamId === homeClub.id;
    const scoringClub = isHome ? homeClub : awayClub;
    const concedingClub = isHome ? awayClub : homeClub;
    const safeMinute = clamp(g.minute, 1, 95);
    const periodLabel: LiveCommentaryEntry['periodLabel'] =
      safeMinute <= 45 ? 'BABAK PERTAMA' : safeMinute <= 90 ? 'BABAK KEDUA' : 'MASA INJURY TIME';
    entries.push({
      id: `evt_${safeMinute}_sync_goal_${idx}`,
      minute: safeMinute,
      periodLabel,
      eventType: 'GOAL',
      badge: g.isOwnGoal ? 'GOL BUNUH DIRI' : g.isPenalty ? 'GOL PENALTI' : 'GOL!',
      headline: g.isOwnGoal
        ? `GOL BUNUH DIRI! ${g.scorerName} Merugikan ${concedingClub.name}`
        : `GOL! ${g.scorerName} Membawa ${scoringClub.name} Menjebol Gawang ${concedingClub.name}`,
      commentary: g.narrative || `${safeMinute}' — GOL! ${g.scorerName} mencetak gol untuk ${scoringClub.name}!`,
      runningHomeGoals: 0,
      runningAwayGoals: 0,
      isHighlight: true,
      teamSide: isHome ? 'HOME' : 'AWAY',
      animationCue: {
        pattern: 'THROUGH_BALL_1V1',
        zone: 'CENTER_BOX',
        actorPlayerId: g.scorerId,
        actorPlayerName: g.scorerName,
        partnerPlayerId: g.assistId && g.assistId !== g.scorerId ? g.assistId : undefined,
        partnerPlayerName: g.assistId && g.assistId !== g.scorerId ? g.assistName : undefined,
      },
    });
  }

  // Reconcile CARD entries 1:1 with result.events (YELLOW_CARD / RED_CARD)
  const expectedCards = result.events
    .filter((ev) => ev.type === 'YELLOW_CARD' || ev.type === 'RED_CARD')
    .sort((a, b) => a.minute - b.minute);
  const matchedCardIndices = new Set<number>();
  for (let i = entries.length - 1; i >= 0; i--) {
    const e = entries[i];
    if (e.eventType !== 'CARD') continue;
    const eTeamId = e.teamSide === 'AWAY' ? awayClub.id : homeClub.id;
    const isRedBadge = e.badge.toUpperCase().includes('MERAH');
    let matchIdx = expectedCards.findIndex(
      (ev, idx) =>
        !matchedCardIndices.has(idx) &&
        ev.teamId === eTeamId &&
        ev.minute === e.minute &&
        (ev.type === 'RED_CARD') === isRedBadge &&
        (!e.animationCue?.actorPlayerId || e.animationCue.actorPlayerId === ev.playerId)
    );
    if (matchIdx === -1) {
      matchIdx = expectedCards.findIndex(
        (ev, idx) =>
          !matchedCardIndices.has(idx) &&
          ev.teamId === eTeamId &&
          (ev.type === 'RED_CARD') === isRedBadge &&
          Math.abs(ev.minute - e.minute) <= 1
      );
    }
    if (matchIdx === -1) {
      entries.splice(i, 1);
    } else {
      matchedCardIndices.add(matchIdx);
    }
  }
  for (let idx = 0; idx < expectedCards.length; idx++) {
    if (matchedCardIndices.has(idx)) continue;
    const ev = expectedCards[idx];
    const isHome = ev.teamId === homeClub.id;
    const cardClub = isHome ? homeClub : awayClub;
    const safeMinute = clamp(ev.minute, 1, 95);
    const periodLabel: LiveCommentaryEntry['periodLabel'] =
      safeMinute <= 45 ? 'BABAK PERTAMA' : safeMinute <= 90 ? 'BABAK KEDUA' : 'MASA INJURY TIME';
    const isRed = ev.type === 'RED_CARD';
    entries.push({
      id: `evt_${safeMinute}_sync_card_${idx}`,
      minute: safeMinute,
      periodLabel,
      eventType: 'CARD',
      badge: isRed ? 'KARTU MERAH' : 'KARTU KUNING',
      headline: isRed
        ? ev.isSecondYellow
          ? `KARTU KUNING KEDUA! ${ev.playerName} (${cardClub.name}) Diusir Keluar`
          : `KARTU MERAH! ${ev.playerName} (${cardClub.name}) Diusir Wasit`
        : `Kartu Kuning untuk ${ev.playerName} (${cardClub.name})`,
      commentary: isRed
        ? `${safeMinute}' — Kartu merah bagi ${ev.playerName} (${cardClub.name})! Ia harus meninggalkan lapangan pertandingan.`
        : `${safeMinute}' — Wasit mengganjar ${ev.playerName} (${cardClub.name}) dengan kartu kuning akibat pelanggaran keras.`,
      runningHomeGoals: 0,
      runningAwayGoals: 0,
      isHighlight: isRed || Boolean(ev.suspendedNextWeek),
      teamSide: isHome ? 'HOME' : 'AWAY',
      animationCue: {
        pattern: 'SLIDE_TACKLE_FOUL',
        zone: 'MIDFIELD_CIRCLE',
        actorPlayerId: ev.playerId,
        actorPlayerName: ev.playerName,
      },
    });
  }

  // Keep FULLTIME at last index and sort middle entries chronologically
  const ftIdx = entries.findIndex((e) => e.eventType === 'FULLTIME');
  let ftEntry: LiveCommentaryEntry | undefined;
  if (ftIdx >= 0) {
    [ftEntry] = entries.splice(ftIdx, 1);
  }
  const koEntry = entries.shift();
  entries.sort((a, b) => {
    if (a.minute !== b.minute) return a.minute - b.minute;
    const aIsFhExtra = a.minute === 45 && (a.stoppageExtraMinute ?? 0) > 0;
    const bIsFhExtra = b.minute === 45 && (b.stoppageExtraMinute ?? 0) > 0;
    if (aIsFhExtra && b.eventType === 'HALFTIME') return -1;
    if (bIsFhExtra && a.eventType === 'HALFTIME') return 1;
    if (a.eventType === 'HALFTIME') return -1;
    if (b.eventType === 'HALFTIME') return 1;
    return (a.stoppageExtraMinute ?? 0) - (b.stoppageExtraMinute ?? 0);
  });
  if (koEntry) entries.unshift(koEntry);

  // Ensure HALFTIME at minute 45 exists
  if (!entries.some((e) => e.eventType === 'HALFTIME')) {
    const insertIdx = entries.findIndex((e) => e.minute > 45);
    const htEntry: LiveCommentaryEntry = {
      id: 'evt_45_ht_HALFTIME',
      minute: 45,
      periodLabel: 'TURUN MINUM',
      eventType: 'HALFTIME',
      badge: 'TURUN MINUM',
      headline: 'Turun Minum',
      commentary: 'Babak pertama berakhir.',
      runningHomeGoals:
        insertIdx > 0 ? entries[insertIdx - 1].runningHomeGoals : 0,
      runningAwayGoals:
        insertIdx > 0 ? entries[insertIdx - 1].runningAwayGoals : 0,
      isHighlight: false,
    };
    if (insertIdx === -1) entries.push(htEntry);
    else entries.splice(insertIdx, 0, htEntry);
  }

  // Enforce monotonic non-decreasing minute order on middle entries
  let prevMin = 1;
  for (let i = 1; i < entries.length; i++) {
    if (entries[i].minute < prevMin) entries[i].minute = prevMin;
    prevMin = entries[i].minute;
  }

  // Recompute running score strictly from GOAL entries and assign unique IDs
  let rHome = 0;
  let rAway = 0;
  for (let i = 0; i < entries.length; i++) {
    const e = entries[i];
    if (e.eventType === 'GOAL') {
      if (e.teamSide === 'HOME') rHome += 1;
      else if (e.teamSide === 'AWAY') rAway += 1;
    }
    e.runningHomeGoals = rHome;
    e.runningAwayGoals = rAway;
    e.id = ensureUniqueId(e, i);
  }

  const finalHomeGoals = rHome;
  const finalAwayGoals = rAway;

  // Fallback to result goals only if timeline had zero GOAL entries while goals[] had some
  const syncedHomeGoals =
    finalHomeGoals === 0 && finalAwayGoals === 0 && result.goals.length > 0
      ? result.goals.filter((g) => g.teamId === homeClub.id).length
      : finalHomeGoals;
  const syncedAwayGoals =
    finalHomeGoals === 0 && finalAwayGoals === 0 && result.goals.length > 0
      ? result.goals.filter((g) => g.teamId === awayClub.id).length
      : finalAwayGoals;

  if (
    !result.walkoverResult?.triggered &&
    (syncedHomeGoals !== result.homeGoals || syncedAwayGoals !== result.awayGoals)
  ) {
    result.homeGoals = syncedHomeGoals;
    result.awayGoals = syncedAwayGoals;
    result.outcome =
      syncedHomeGoals > syncedAwayGoals
        ? 'HOME_WIN'
        : syncedAwayGoals > syncedHomeGoals
          ? 'AWAY_WIN'
          : 'DRAW';
  }

  if (ftEntry) {
    ftEntry.minute = Math.max(90, prevMin, ftEntry.minute);
    ftEntry.runningHomeGoals = result.homeGoals;
    ftEntry.runningAwayGoals = result.awayGoals;
    ftEntry.id = ensureUniqueId(ftEntry, entries.length);
    entries.push(ftEntry);
  } else {
    const newFt: LiveCommentaryEntry = {
      id: 'evt_ft_FULLTIME',
      minute: Math.max(94, prevMin),
      periodLabel: 'MASA INJURY TIME',
      eventType: 'FULLTIME',
      badge: 'PELUIT PANJANG',
      headline: `Peluit Panjang! ${homeClub.name} ${result.homeGoals}-${result.awayGoals} ${awayClub.name}`,
      commentary: `Pertandingan berakhir dengan skor ${homeClub.name} ${result.homeGoals}-${result.awayGoals} ${awayClub.name}.`,
      runningHomeGoals: result.homeGoals,
      runningAwayGoals: result.awayGoals,
      isHighlight: false,
    };
    newFt.id = ensureUniqueId(newFt, entries.length);
    entries.push(newFt);
  }

  // 2. Enforce card counts match timeline/events
  const homeYellowFromEvents = result.events.filter(
    (e) => e.teamId === homeClub.id && e.type === 'YELLOW_CARD'
  ).length;
  const awayYellowFromEvents = result.events.filter(
    (e) => e.teamId === awayClub.id && e.type === 'YELLOW_CARD'
  ).length;
  const homeRedFromEvents = result.events.filter(
    (e) => e.teamId === homeClub.id && e.type === 'RED_CARD'
  ).length;
  const awayRedFromEvents = result.events.filter(
    (e) => e.teamId === awayClub.id && e.type === 'RED_CARD'
  ).length;

  result.matchStats.home.yellowCards = homeYellowFromEvents;
  result.matchStats.away.yellowCards = awayYellowFromEvents;
  result.matchStats.home.redCards = homeRedFromEvents;
  result.matchStats.away.redCards = awayRedFromEvents;
  result.homeYellowCards = homeYellowFromEvents;
  result.awayYellowCards = awayYellowFromEvents;
  result.homeRedCards = homeRedFromEvents;
  result.awayRedCards = awayRedFromEvents;

  // 3. Enforce shotsOnTarget >= goals and shots >= shotsOnTarget
  result.matchStats.home.shotsOnTarget = Math.max(
    result.matchStats.home.shotsOnTarget,
    result.homeGoals
  );
  result.matchStats.home.shots = Math.max(
    result.matchStats.home.shots,
    result.matchStats.home.shotsOnTarget
  );
  result.matchStats.away.shotsOnTarget = Math.max(
    result.matchStats.away.shotsOnTarget,
    result.awayGoals
  );
  result.matchStats.away.shots = Math.max(
    result.matchStats.away.shots,
    result.matchStats.away.shotsOnTarget
  );

  // 4. Enforce possession sums strictly to 100
  const homePoss = clamp(Math.round(result.matchStats.home.possession), 15, 85);
  result.matchStats.home.possession = homePoss;
  result.matchStats.away.possession = 100 - homePoss;

  // 5. Audit 90 menit: verifikasi bahwa setiap animationCue dan event di timeline memakai pemain yang benar-benar aktif di menit tsb & bebas self-assist
  const buildActiveRosterChecker = (
    club: ClubSetup,
    evaluatedXI: EvaluatedPlayerSlot[],
    subs: MatchSubstitutionEvent[],
    disciplineEvents: DisciplineInjuryEvent[]
  ) => {
    const clubSubs = subs.filter((s) => s.teamId === club.id);
    const clubReds = disciplineEvents.filter(
      (e) => e.teamId === club.id && e.type === 'RED_CARD'
    );
    const starterMap = new Map<string, { pos: PositionCode; name: string }>();
    for (const s of evaluatedXI) {
      starterMap.set(s.player.id, { pos: s.assignedPos, name: s.player.name });
    }
    return (minute: number): Map<string, { pos: PositionCode; name: string }> => {
      const active = new Map(starterMap);
      for (const sub of clubSubs) {
        if (sub.minute <= minute) {
          active.delete(sub.playerOutId);
          active.set(sub.playerInId, {
            pos: sub.playerInPos,
            name: sub.playerInName,
          });
        }
      }
      for (const red of clubReds) {
        if (red.minute <= minute) {
          active.delete(red.playerId);
        }
      }
      return active;
    };
  };

  const getHomeActiveMap = buildActiveRosterChecker(
    homeClub,
    result.homeEvaluatedXI,
    result.substitutions,
    result.events
  );
  const getAwayActiveMap = buildActiveRosterChecker(
    awayClub,
    result.awayEvaluatedXI,
    result.substitutions,
    result.events
  );

  for (const entry of entries) {
    if (!entry.animationCue) continue;
    const cue = { ...entry.animationCue };
    const activeHome = getHomeActiveMap(entry.minute);
    const activeAway = getAwayActiveMap(entry.minute);
    const primaryMap = entry.teamSide === 'AWAY' ? activeAway : activeHome;
    const defendingMap = entry.teamSide === 'AWAY' ? activeHome : activeAway;

    // Cek actorPlayerId masih aktif di menit event (kecuali event substitusi/card yang merujuk pemain keluar)
    if (
      cue.actorPlayerId &&
      entry.eventType !== 'SUBSTITUTION' &&
      entry.eventType !== 'CARD' &&
      !activeHome.has(cue.actorPlayerId) &&
      !activeAway.has(cue.actorPlayerId)
    ) {
      const fallbackEntries = Array.from(primaryMap.entries()).filter(
        ([, info]) => info.pos !== 'GK'
      );
      const chosen = fallbackEntries[0];
      if (chosen) {
        cue.actorPlayerId = chosen[0];
        cue.actorPlayerName = chosen[1].name;
        cue.actorPosition = chosen[1].pos;
      }
    }

    // Cek partnerPlayerId masih aktif di menit event & hilangkan self-assist
    if (
      cue.partnerPlayerId &&
      entry.eventType !== 'SUBSTITUTION' &&
      entry.eventType !== 'CARD' &&
      !activeHome.has(cue.partnerPlayerId) &&
      !activeAway.has(cue.partnerPlayerId)
    ) {
      delete cue.partnerPlayerId;
      delete cue.partnerPlayerName;
      delete cue.partnerPosition;
    }

    if (
      cue.actorPlayerId &&
      cue.partnerPlayerId &&
      cue.actorPlayerId === cue.partnerPlayerId
    ) {
      delete cue.partnerPlayerId;
      delete cue.partnerPlayerName;
      delete cue.partnerPosition;
    }

    // Sinkronkan goalkeeperId apabila kiper aktif telah diganti atau ada kiper darurat
    if (cue.goalkeeperId) {
      const gkPool =
        entry.eventType === 'GREAT_SAVE' ? primaryMap : defendingMap;
      if (!gkPool.has(cue.goalkeeperId)) {
        const activeGk = Array.from(gkPool.entries()).find(
          ([, info]) => info.pos === 'GK'
        );
        if (activeGk) {
          cue.goalkeeperId = activeGk[0];
          cue.goalkeeperName = activeGk[1].name;
        }
      }
    }

    entry.animationCue = cue;
  }

  if (result.threePhaseBroadcast?.phase2LiveMatch) {
    result.threePhaseBroadcast.phase2LiveMatch.entries = entries;
  }

  return result;
}

// ============================================================================
// DATABASE 100 EVENT ACAK BERSYARAT & MESIN PENYELEKSI KUANTUM
// ============================================================================

export type QuantumEventConditionKey =
  | 'ANY_WEEK'
  | 'LOSING_STREAK_2_PLUS'
  | 'WINNING_STREAK_3_PLUS'
  | 'UNBEATEN_5_PLUS'
  | 'LOW_TEAM_MORALE'
  | 'HIGH_TEAM_MORALE'
  | 'FATIGUED_SQUAD'
  | 'PHILOSOPHY_CLASH'
  | 'PURE_CLUB_DNA'
  | 'DERBY_WEEK'
  | 'HIGH_FANATICISM'
  | 'YOUNG_WONDERKID_IN_SQUAD'
  | 'VETERAN_LEADER_IN_SQUAD'
  | 'HIGH_TACTIC_EXPOSURE'
  | 'RAINY_OR_WINDY_WEEK'
  | 'INJURY_OR_SUSPENSION_CRISIS'
  | 'TOP_4_CONTENDER'
  | 'RELEGATION_PRESSURE'
  | 'MID_SEASON_WINDOW'
  | 'LATE_SEASON_RUN_IN';

export interface QuantumSeasonEventTemplate {
  id: string;
  category:
    | 'LOCKER_ROOM'
    | 'ACADEMY_YOUTH'
    | 'TACTICAL_LEAK'
    | 'MEDICAL_FITNESS'
    | 'SUPPORTER_ULTRA'
    | 'BOARD_MEDIA'
    | 'DISCIPLINE_REFEREE'
    | 'RIVAL_MINDGAMES'
    | 'WEATHER_PITCH'
    | 'QUANTUM_ANOMALY';
  title: string;
  condition: QuantumEventConditionKey;
  baseAmplitude: number; // 0.25 - 0.65 (dikuadratkan menjadi probabilitas kuantum dasar)
  moraleDelta?: number;
  staminaDelta?: number;
  harmonyDelta?: number;
  ovrTempDelta?: number;
  exposureDelta?: number;
  suspendTarget?: boolean;
  injureTargetDays?: number;
  newsHeadline: string;
  newsBody: string;
  socialHandle: string;
  socialPost: string;
}

export const QUANTUM_SEASON_EVENTS_100: QuantumSeasonEventTemplate[] = [
  // --- 1. DINAMIKA RUANG GANTI & KEPEMIMPINAN (QEV_001 - QEV_010) ---
  {
    id: 'QEV_001',
    category: 'LOCKER_ROOM',
    title: 'Pidato Darurat Kapten di Ruang Ganti',
    condition: 'LOSING_STREAK_2_PLUS',
    baseAmplitude: 0.55,
    moraleDelta: 6,
    harmonyDelta: 4,
    newsHeadline: '{captain} Kumpulkan Skuad {club} Usai Tren Negatif',
    newsBody: 'Kapten {club} menggelar pertemuan tertutup tanpa staf pelatih untuk membangkitkan mental rekan-rekannya menjelang laga berikutnya.',
    socialHandle: '@InsiderRuangGanti',
    socialPost: 'Kabar dari markas {club}: {captain} ambil alih ruang ganti setelah rentetan hasil buruk. Aura kebangkitan mulai terasa! #Respect',
  },
  {
    id: 'QEV_002',
    category: 'LOCKER_ROOM',
    title: 'Friksi Bintang Cadangan',
    condition: 'WINNING_STREAK_3_PLUS',
    baseAmplitude: 0.42,
    moraleDelta: -4,
    harmonyDelta: -3,
    newsHeadline: '{player} Dikabarkan Gelisah Minim Menit Bermain di {club}',
    newsBody: 'Meski {club} tengah melaju kencang, {player} tertangkap kamera meninggalkan sesi latihan lebih awal akibat jarang diturunkan sebagai starter.',
    socialHandle: '@TransferWatchID',
    socialPost: 'Menang terus tapi ruang ganti mulai panas? {player} kabarnya mulai gerah jadi penghangat bangku cadangan di {club}.',
  },
  {
    id: 'QEV_003',
    category: 'LOCKER_ROOM',
    title: 'Makan Malam Tim Pemersatu Skuad',
    condition: 'LOW_TEAM_MORALE',
    baseAmplitude: 0.52,
    moraleDelta: 5,
    harmonyDelta: 5,
    newsHeadline: 'Skuad {club} Gelar Makan Malam Bersama Redakan Tekanan',
    newsBody: 'Seluruh pemain dan staf {club} berkumpul dalam jamuan santai di tengah kota demi mencairkan ketegangan ruang ganti.',
    socialHandle: '@LigaEropaUpdate',
    socialPost: 'Kebersamaan di luar lapangan! Skuad {club} kompak makan malam bareng jelang pekan krusial. Chemistry naik!',
  },
  {
    id: 'QEV_004',
    category: 'LOCKER_ROOM',
    title: 'Aura Mentor Pemain Veteran',
    condition: 'VETERAN_LEADER_IN_SQUAD',
    baseAmplitude: 0.45,
    moraleDelta: 3,
    ovrTempDelta: 1,
    newsHeadline: 'Pengalaman {player} Jadi Kompas Pemain Muda {club}',
    newsBody: 'Sesi latihan ekstra penyelesaian akhir dan penempatan posisi yang dipimpin {player} menuai pujian dari jajaran pelatih {club}.',
    socialHandle: '@TaktikLapangan',
    socialPost: 'Punya pemain senior sekaliber {player} di ruang ganti {club} itu aset tak ternilai. Pemain muda langsung ketularan tenangnya.',
  },
  {
    id: 'QEV_005',
    category: 'LOCKER_ROOM',
    title: 'Sindiran Halus di Wawancara Media',
    condition: 'PHILOSOPHY_CLASH',
    baseAmplitude: 0.5,
    moraleDelta: -5,
    harmonyDelta: -5,
    newsHeadline: 'Pemain Senior {club} Pertanyakan Arah Taktik Pelatih',
    newsBody: 'Sejumlah penggawa {club} dikabarkan merasa gaya main tim saat ini menjauh dari identitas tradisional klub.',
    socialHandle: '@BolaPanasTV',
    socialPost: 'Waduh! Mulai ada bisik-bisik di ruang ganti {club} soal taktik pelatih yang dianggap melenceng dari DNA klub.',
  },
  {
    id: 'QEV_006',
    category: 'LOCKER_ROOM',
    title: 'Euforia Kemenangan Beruntun',
    condition: 'UNBEATEN_5_PLUS',
    baseAmplitude: 0.48,
    moraleDelta: 4,
    harmonyDelta: 3,
    newsHeadline: 'Kepercayaan Diri {club} Melambung Tinggi Usai Rekor Tak Terkalahkan',
    newsBody: 'Atmosfer latihan {club} dipenuhi gelak tawa dan intensitas tinggi setelah melewati lima laga tanpa tersentuh kekalahan.',
    socialHandle: '@OptaNusantara',
    socialPost: 'Momentum. {club} mencatat 5+ laga tak terkalahkan dan kini punya atmosfer ruang ganti paling kondusif di liga.',
  },
  {
    id: 'QEV_007',
    category: 'LOCKER_ROOM',
    title: 'Persaingan Sehat Posisi Kiper',
    condition: 'ANY_WEEK',
    baseAmplitude: 0.34,
    moraleDelta: 2,
    ovrTempDelta: 1,
    newsHeadline: 'Duel Ketat Penjaga Gawang {club} Dongkrak Refleks di Latihan',
    newsBody: 'Pelatih kiper {club} memuji etos kerja kedua penjaga gawang yang saling memacu standar penyelamatan setiap hari.',
    socialHandle: '@GKUnionID',
    socialPost: 'Latihan kiper {club} minggu ini gila-gilaan. Persaingan sehat bikin refleks makin tajam!',
  },
  {
    id: 'QEV_008',
    category: 'LOCKER_ROOM',
    title: 'Kelelahan Mental Jadwal Padat',
    condition: 'FATIGUED_SQUAD',
    baseAmplitude: 0.5,
    moraleDelta: -4,
    staminaDelta: -4,
    newsHeadline: 'Staf Pelatih {club} Waspadai Kejenuhan Mental Skuad Inti',
    newsBody: 'Minimnya rotasi dalam beberapa pekan terakhir mulai menggerus ketajaman fokus para pemain utama {club}.',
    socialHandle: '@SportScienceID',
    socialPost: 'Data kebugaran {club} menyalakan lampu kuning. Kaki-kaki pemain inti mulai berat jelang akhir pekan.',
  },
  {
    id: 'QEV_009',
    category: 'LOCKER_ROOM',
    title: 'Rekonsiliasi Dua Pemain Kunci',
    condition: 'LOW_TEAM_MORALE',
    baseAmplitude: 0.44,
    harmonyDelta: 6,
    moraleDelta: 3,
    newsHeadline: 'Ketegangan di Lini Tengah {club} Resmi Berakhir',
    newsBody: 'Dua pemain pilar {club} yang sempat bersitegang di lapangan kini kembali berlatih berpasangan dengan harmonis.',
    socialHandle: '@KabarKlub',
    socialPost: 'Damai itu indah! Duet {club} yang sempat adu mulut pekan lalu sudah berpelukan di pusat latihan hari ini.',
  },
  {
    id: 'QEV_010',
    category: 'LOCKER_ROOM',
    title: 'Sumpah Setia Menjelang Laga Besar',
    condition: 'DERBY_WEEK',
    baseAmplitude: 0.56,
    moraleDelta: 5,
    harmonyDelta: 3,
    newsHeadline: 'Skuad {club} Siap Habis-Habisan Demi Harga Diri Derbi',
    newsBody: 'Para pemain {club} menegaskan bahwa laga derbi pekan ini bukan sekadar tiga poin, melainkan pertaruhan kehormatan.',
    socialHandle: '@DerbyDayID',
    socialPost: 'Aura perang sudah terasa dari markas {club}. Tidak ada kata mundur untuk laga derbi pekan ini!',
  },

  // --- 2. AKADEMI & TALENTA MUDA (QEV_011 - QEV_020) ---
  {
    id: 'QEV_011',
    category: 'ACADEMY_YOUTH',
    title: 'Ledakan Wonderkid di Latihan Utama',
    condition: 'YOUNG_WONDERKID_IN_SQUAD',
    baseAmplitude: 0.52,
    ovrTempDelta: 2,
    moraleDelta: 5,
    newsHeadline: 'Talenta Muda {player} Curi Perhatian di Sesi Latihan {club}',
    newsBody: 'Pemain belia {player} tampil memukau dengan deretan gol dan dribel tajam yang memaksa staf pelatih mempertimbangkannya sebagai starter.',
    socialHandle: '@WonderkidScout',
    socialPost: 'Catat nama {player} ({club})! Bocah ajaib ini baru saja mengacak-acak tim utama dalam game internal!',
  },
  {
    id: 'QEV_012',
    category: 'ACADEMY_YOUTH',
    title: 'Demam Panggung Talenta Belia',
    condition: 'YOUNG_WONDERKID_IN_SQUAD',
    baseAmplitude: 0.4,
    moraleDelta: -4,
    ovrTempDelta: -1,
    newsHeadline: 'Sorotan Media Mulai Membebani Langkah {player} di {club}',
    newsBody: 'Ekspektasi tinggi publik membuat pemain muda {club}, {player}, terlihat tegang dalam beberapa sesi latihan terakhir.',
    socialHandle: '@PsikologiBola',
    socialPost: 'Hype berlebihan sering jadi jebakan bagi pemain muda. {player} butuh perlindungan manajer {club} sekarang.',
  },
  {
    id: 'QEV_013',
    category: 'ACADEMY_YOUTH',
    title: 'Promosi Kilat Bintang Akademi',
    condition: 'INJURY_OR_SUSPENSION_CRISIS',
    baseAmplitude: 0.54,
    moraleDelta: 4,
    harmonyDelta: 2,
    newsHeadline: '{club} Panggil Lulusan Akademi Tambal Krisis Skuad',
    newsBody: 'Badai absennya pemain inti membuka pintu bagi talenta muda akademi {club} untuk unjuk gigi di panggung utama.',
    socialHandle: '@AkademiEropa',
    socialPost: 'Krisis adalah peluang! {club} resmi mempromosikan permata akademinya ke tim senior pekan ini.',
  },
  {
    id: 'QEV_014',
    category: 'ACADEMY_YOUTH',
    title: 'Penghargaan Pemain Muda Terbaik Bulan Ini',
    condition: 'YOUNG_WONDERKID_IN_SQUAD',
    baseAmplitude: 0.44,
    moraleDelta: 6,
    newsHeadline: '{player} Raih Apresiasi Penampilan Muda Paling Menjanjikan',
    newsBody: 'Kontribusi konsisten {player} bersama {club} mendapat pengakuan luas dari para pengamat sepak bola liga.',
    socialHandle: '@LigaAwards',
    socialPost: 'Masa depan cerah! {player} dari {club} dinobatkan sebagai talenta muda paling bersinar bulan ini.',
  },
  {
    id: 'QEV_015',
    category: 'ACADEMY_YOUTH',
    title: 'Kunjungan Legenda Klub ke Akademi',
    condition: 'PURE_CLUB_DNA',
    baseAmplitude: 0.46,
    harmonyDelta: 5,
    moraleDelta: 4,
    newsHeadline: 'Legenda {club} Turun Gunung Berbagi Filosofi ke Skuad',
    newsBody: 'Kehadiran sosok ikonik klub membakar semangat skuad {club} untuk terus menjaga tradisi permainan indah.',
    socialHandle: '@SejarahBola',
    socialPost: 'Momen merinding di pusat latihan {club}: sang legenda hadir menyuntikkan DNA juara ke generasi sekarang!',
  },
  {
    id: 'QEV_016',
    category: 'ACADEMY_YOUTH',
    title: 'Ketertarikan Klub Raksasa pada Bintang Muda',
    condition: 'TOP_4_CONTENDER',
    baseAmplitude: 0.43,
    moraleDelta: -3,
    newsHeadline: 'Rumor Pemandu Bakat Asing Pantau {player} Milik {club}',
    newsBody: 'Kabar ketertarikan klub luar negeri sempat memecah konsentrasi {player} menjelang pertandingan akhir pekan.',
    socialHandle: '@Fabrizio_TransferID',
    socialPost: 'Pemandu bakat top Eropa terlihat di tribun memantau {player} ({club}). Fokus sang pemain mulai diuji!',
  },
  {
    id: 'QEV_017',
    category: 'ACADEMY_YOUTH',
    title: 'Latihan Ekstra Tendangan Bebas',
    condition: 'ANY_WEEK',
    baseAmplitude: 0.35,
    ovrTempDelta: 1,
    newsHeadline: '{player} Habiskan Dua Jam Ekstra Asah Bola Mati di {club}',
    newsBody: 'Dedikasi tinggi ditunjukkan {player} yang tetap bertahan di lapangan latihan setelah rekan-rekannya pulang.',
    socialHandle: '@SetPieceLab',
    socialPost: 'Kerja keras tidak pernah mengkhianati hasil. {player} ({club}) terus mengasah akurasi bola matinya!',
  },
  {
    id: 'QEV_018',
    category: 'ACADEMY_YOUTH',
    title: 'Perpanjangan Kontrak Talenta Inti',
    condition: 'HIGH_TEAM_MORALE',
    baseAmplitude: 0.45,
    moraleDelta: 5,
    harmonyDelta: 3,
    newsHeadline: '{club} Resmi Ikat Masa Depan {player} dengan Kontrak Baru',
    newsBody: 'Manajemen {club} mengamankan komitmen jangka panjang {player} setelah performa impresifnya musim ini.',
    socialHandle: '@OfficialTransfer',
    socialPost: 'RESMI! {player} menandatangani kontrak baru bersama {club}. Proyek jangka panjang makin solid!',
  },
  {
    id: 'QEV_019',
    category: 'ACADEMY_YOUTH',
    title: 'Kecerobohan Aktivitas Media Sosial Pemain Muda',
    condition: 'LOSING_STREAK_2_PLUS',
    baseAmplitude: 0.41,
    moraleDelta: -4,
    harmonyDelta: -2,
    newsHeadline: 'Unggahan {player} di Medsos Picu Polemik di Kalangan Fans {club}',
    newsBody: '{player} segera menghapus unggahan kontroversialnya dan menyampaikan permintaan maaf kepada seluruh pendukung {club}.',
    socialHandle: '@NetizenBola',
    socialPost: 'Waduh, {player} salah pencet like/postingan pas {club} lagi kalah! Kolom komentar langsung diserbu fans.',
  },
  {
    id: 'QEV_020',
    category: 'ACADEMY_YOUTH',
    title: 'Debut Inspiratif di Laga Uji Coba Tertutup',
    condition: 'ANY_WEEK',
    baseAmplitude: 0.34,
    harmonyDelta: 3,
    newsHeadline: 'Skema Kombinasi Cepat {club} Mulus di Laga Latih Tanding',
    newsBody: 'Pelapis dan pemain muda {club} menampilkan aliran bola yang rapi dalam laga tertutup tengah pekan.',
    socialHandle: '@InsideTraining',
    socialPost: 'Kedalaman skuad {club} terlihat menjanjikan usai menang meyakinkan di laga tertutup tengah pekan.',
  },

  // --- 3. TAKTIK, BOCORAN STRATEGI & ANALISIS (QEV_021 - QEV_030) ---
  {
    id: 'QEV_021',
    category: 'TACTICAL_LEAK',
    title: 'Bocoran Papan Taktik ke Media',
    condition: 'HIGH_TACTIC_EXPOSURE',
    baseAmplitude: 0.54,
    exposureDelta: 2,
    harmonyDelta: -3,
    newsHeadline: 'Skema Bola Mati {club} Bocor Jelang Pertandingan Pekan Ini',
    newsBody: 'Media lokal merilis detail susunan latihan tertutup {club}, membuat lawan lebih mudah mengantisipasi rencana permainan mereka.',
    socialHandle: '@LeakBolaEropa',
    socialPost: 'Gawat! Rencana taktik {club} bocor ke publik sehari sebelum pertandingan. Lawan pasti sudah menyiapkan penangkalnya!',
  },
  {
    id: 'QEV_022',
    category: 'TACTICAL_LEAK',
    title: 'Terobosan Video Analisis Lawan',
    condition: 'ANY_WEEK',
    baseAmplitude: 0.38,
    harmonyDelta: 4,
    ovrTempDelta: 1,
    newsHeadline: 'Tim Analis {club} Temukan Celah Pertahanan Lawan Pekan Ini',
    newsBody: 'Departemen analisis data {club} mempresentasikan titik lemah transisi lawan yang siap dieksploitasi.',
    socialHandle: '@DataFootballID',
    socialPost: 'Persiapan detail! Analis {club} membedah habis-habisan celah lini belakang lawan jelang kickoff.',
  },
  {
    id: 'QEV_023',
    category: 'TACTICAL_LEAK',
    title: 'Pola Permainan Terbaca Total',
    condition: 'HIGH_TACTIC_EXPOSURE',
    baseAmplitude: 0.55,
    exposureDelta: 1.5,
    moraleDelta: -3,
    newsHeadline: 'Pengamat Nilai Taktik {club} Terlalu Mudah Ditebak Lawan',
    newsBody: 'Penggunaan pendekatan yang sama berulang pekan membuat para pelatih lawan sudah menghafal jalur umpan utama {club}.',
    socialHandle: '@PunditTaktik',
    socialPost: 'Semua pelatih di liga sudah pegang kunci untuk mematikan taktik monoton {club}. Saatnya variasi!',
  },
  {
    id: 'QEV_024',
    category: 'TACTICAL_LEAK',
    title: 'Otomatisasi Pressing Sempurna',
    condition: 'PURE_CLUB_DNA',
    baseAmplitude: 0.5,
    harmonyDelta: 6,
    exposureDelta: -1.5,
    newsHeadline: 'Sinkronisasi Pressing {club} Tuai Pujian Pengamat Eropa',
    newsBody: 'Keselarasan antara pelatih, formasi, dan DNA klub membuat pergerakan tanpa bola {club} terlihat begitu cair.',
    socialHandle: '@ZonalMarkingID',
    socialPost: 'Menyaksikan transisi {club} minggu ini seperti melihat simfoni. Semua pemain bergerak dalam satu frekuensi!',
  },
  {
    id: 'QEV_025',
    category: 'TACTICAL_LEAK',
    title: 'Kebingungan Peran di Sesi Taktik',
    condition: 'PHILOSOPHY_CLASH',
    baseAmplitude: 0.52,
    harmonyDelta: -5,
    moraleDelta: -3,
    newsHeadline: 'Sesi Latihan Taktik {club} Berlangsung Kaku Akibat Perubahan Skema',
    newsBody: 'Beberapa pemain {club} terlihat kesulitan beradaptasi dengan instruksi posisi yang bertolak belakang dengan karakter tim.',
    socialHandle: '@KabarLatihan',
    socialPost: 'Terlihat jelas pemain {club} masih meraba-raba skema baru yang berlawanan dengan tradisi klub.',
  },
  {
    id: 'QEV_026',
    category: 'TACTICAL_LEAK',
    title: 'Inovasi Latihan Rondo Berkecepatan Tinggi',
    condition: 'HIGH_TEAM_MORALE',
    baseAmplitude: 0.42,
    harmonyDelta: 4,
    newsHeadline: 'Tempo Umpan Satu Sentuhan {club} Meningkat Drastis',
    newsBody: 'Metode latihan rondo bertekanan tinggi yang diterapkan staf pelatih {club} mulai membuahkan ketajaman sirkulasi bola.',
    socialHandle: '@CoachNotebook',
    socialPost: 'Video rondo {club} hari ini viral—25 sentuhan tanpa putus dalam ruang sempit!',
  },
  {
    id: 'QEV_027',
    category: 'TACTICAL_LEAK',
    title: 'Mata-Mata di Pagar Pusat Latihan',
    condition: 'DERBY_WEEK',
    baseAmplitude: 0.48,
    exposureDelta: 1,
    moraleDelta: 2,
    newsHeadline: 'Keamanan Latihan {club} Diperketat Jelang Derbi Panas',
    newsBody: 'Staf keamanan {club} mengusir sosok mencurigakan di sekitar kompleks latihan menjelang laga derbi akhir pekan.',
    socialHandle: '@SpygateFootball',
    socialPost: 'Drama jelang derbi! {club} memperketat penjagaan pusat latihan setelah dugaan aktivitas mata-mata.',
  },
  {
    id: 'QEV_028',
    category: 'TACTICAL_LEAK',
    title: 'Klinik Penyelesaian Akhir Pelatih Striker',
    condition: 'ANY_WEEK',
    baseAmplitude: 0.36,
    ovrTempDelta: 1,
    newsHeadline: 'Barisan Penyerang {club} Diasah Lewat Latihan Penyelesaian Satu Sentuhan',
    newsBody: 'Fokus utama {club} pekan ini adalah meminimalkan peluang emas yang terbuang di dalam kotak penalti.',
    socialHandle: '@StrikerClinic',
    socialPost: 'Lini depan {club} digembleng habis-habisan untuk menuntaskan peluang 24 karat tanpa ragu.',
  },
  {
    id: 'QEV_029',
    category: 'TACTICAL_LEAK',
    title: 'Pertahanan Set-Piece Diperkuat',
    condition: 'LOSING_STREAK_2_PLUS',
    baseAmplitude: 0.45,
    harmonyDelta: 4,
    newsHeadline: '{club} Benahi Organisasi Bola Mati Usai Kebobolan Mudah',
    newsBody: 'Pelatih {club} mendedikasikan sesi khusus untuk memperbaiki koordinasi penjagaan zonasi saat sepak pojok.',
    socialHandle: '@TaktikBertahan',
    socialPost: 'PR utama {club} soal bola mati langsung dibenahi dalam sesi latihan ekstra pekan ini.',
  },
  {
    id: 'QEV_030',
    category: 'TACTICAL_LEAK',
    title: 'Variasi Kejutan Disiapkan di Ruang Taktik',
    condition: 'MID_SEASON_WINDOW',
    baseAmplitude: 0.5,
    exposureDelta: -3,
    harmonyDelta: 3,
    newsHeadline: '{club} Siapkan Evolusi Taktik Segar Memasuki Paruh Kedua Musim',
    newsBody: 'Pembaruan pendekatan taktis di paruh musim membuat lawan kembali kesulitan memetakan kekuatan {club}.',
    socialHandle: '@HalfSeasonReview',
    socialPost: '{club} melakukan penyegaran taktik di paruh musim! Lawan-lawan wajib waspada kejutan baru.',
  },

  // --- 4. MEDIS, KEBUGARAN & FISIOLOGI (QEV_031 - QEV_040) ---
  {
    id: 'QEV_031',
    category: 'MEDICAL_FITNESS',
    title: 'Pemulihan Krioterapi Berjalan Optimal',
    condition: 'FATIGUED_SQUAD',
    baseAmplitude: 0.52,
    staminaDelta: 8,
    newsHeadline: 'Program Pemulihan Cepat Tim Medis {club} Kembalikan Kebugaran Skuad',
    newsBody: 'Terapi pemulihan intensif membantu para pemain inti {club} memulihkan kesegaran otot lebih cepat dari jadwal.',
    socialHandle: '@PhysioRoomID',
    socialPost: 'Kabar baik buat fans {club}: tingkat kebugaran pemain melonjak tajam berkat protokol pemulihan baru!',
  },
  {
    id: 'QEV_032',
    category: 'MEDICAL_FITNESS',
    title: 'Virus Flu Ringan Melanda Ruang Ganti',
    condition: 'RAINY_OR_WINDY_WEEK',
    baseAmplitude: 0.45,
    staminaDelta: -6,
    moraleDelta: -2,
    newsHeadline: 'Cuaca Ekstrem Bikin Beberapa Pemain {club} Alami Penurunan Kondisi',
    newsBody: 'Tim dokter {club} memantau ketat kondisi fisik skuad setelah perubahan suhu mendadak sepanjang pekan.',
    socialHandle: '@KabarMedisLiga',
    socialPost: 'Cuaca dingin dan hujan mulai memakan korban—beberapa pemain {club} dilaporkan kurang fit jelang laga.',
  },
  {
    id: 'QEV_033',
    category: 'MEDICAL_FITNESS',
    title: 'Ketegangan Otot Ringan saat Sprint Latihan',
    condition: 'FATIGUED_SQUAD',
    baseAmplitude: 0.42,
    injureTargetDays: 1,
    newsHeadline: '{player} Menepi Sementara Akibat Ketegangan Otot Ringan',
    newsBody: 'Tim medis {club} memutuskan mengistirahatkan {player} selama satu pertandingan sebagai langkah pencegahan cedera lebih parah.',
    socialHandle: '@InjuryUpdateID',
    socialPost: 'Breaking: {player} ({club}) absen 1 laga karena ketegangan otot saat sesi sprint latihan.',
  },
  {
    id: 'QEV_034',
    category: 'MEDICAL_FITNESS',
    title: 'Puncak Kebugaran Fisik Musim Ini',
    condition: 'UNBEATEN_5_PLUS',
    baseAmplitude: 0.44,
    staminaDelta: 6,
    ovrTempDelta: 1,
    newsHeadline: 'Data GPS Tunjukkan Skuad {club} Berada di Puncak Performa Fisik',
    newsBody: 'Catatan daya jelajah dan kecepatan sprint pemain {club} mencapai titik tertinggi sepanjang musim.',
    socialHandle: '@FitnessMetrics',
    socialPost: 'Mesin diesel {club} sedang panas-panasnya! Angka GPS fisik mereka jadi yang terbaik di liga pekan ini.',
  },
  {
    id: 'QEV_035',
    category: 'MEDICAL_FITNESS',
    title: 'Rehabilitasi Bintang Cedera Lebih Cepat',
    condition: 'INJURY_OR_SUSPENSION_CRISIS',
    baseAmplitude: 0.48,
    moraleDelta: 4,
    staminaDelta: 4,
    newsHeadline: 'Kabar Gembira di Ruang Perawatan {club} Jelang Akhir Pekan',
    newsBody: 'Proses pemulihan pemain yang cedera menunjukkan progres positif dan mengangkat semangat seluruh tim {club}.',
    socialHandle: '@ClubMedical',
    socialPost: 'Suntikan moral besar bagi {club}! Ruang perawatan mulai kosong dan skuad kembali bugar.',
  },
  {
    id: 'QEV_036',
    category: 'MEDICAL_FITNESS',
    title: 'Program Nutrisi & Tidur Terpersonalisasi',
    condition: 'ANY_WEEK',
    baseAmplitude: 0.34,
    staminaDelta: 5,
    newsHeadline: '{club} Terapkan Pemantauan Biometrik Tidur untuk Pemain Inti',
    newsBody: 'Langkah modern departemen performa {club} membantu mengurangi risiko kelelahan otot di babak kedua.',
    socialHandle: '@ModernCoachID',
    socialPost: 'Detail kecil yang berdampak besar: {club} optimalkan kualitas tidur pemain demi menjaga stamina 90 menit.',
  },
  {
    id: 'QEV_037',
    category: 'MEDICAL_FITNESS',
    title: 'Benturan Keras di Sesi Game Internal',
    condition: 'HIGH_TEAM_MORALE',
    baseAmplitude: 0.38,
    staminaDelta: -4,
    moraleDelta: -2,
    newsHeadline: 'Intensitas Latihan {club} Terlalu Panas, Dua Pemain Alami Memar',
    newsBody: 'Semangat kompetitif yang meluap-luap di latihan {club} membuat tim medis harus turun tangan meredam benturan.',
    socialHandle: '@TrainingGround',
    socialPost: 'Latihan {club} berasa final piala! Saking ngototnya, dua pemain sempat dapat perawatan kompres es.',
  },
  {
    id: 'QEV_038',
    category: 'MEDICAL_FITNESS',
    title: 'Pemulihan Spesial Pemain Veteran',
    condition: 'VETERAN_LEADER_IN_SQUAD',
    baseAmplitude: 0.46,
    staminaDelta: 7,
    newsHeadline: 'Jadwal Latihan Khusus Jaga Kesegaran {player} di Usia Matang',
    newsBody: 'Manajemen beban kerja yang cermat membuat {player} tetap siap tempur selama 90 menit penuh bersama {club}.',
    socialHandle: '@AgelessStars',
    socialPost: 'Umur hanyalah angka bagi {player}! Program kebugaran khusus membuatnya tetap bugar membela {club}.',
  },
  {
    id: 'QEV_039',
    category: 'MEDICAL_FITNESS',
    title: 'Perjalanan Tandang Melelahkan',
    condition: 'LATE_SEASON_RUN_IN',
    baseAmplitude: 0.43,
    staminaDelta: -5,
    newsHeadline: 'Keterlambatan Jadwal Perjalanan Ganggu Persiapan {club}',
    newsBody: 'Kendala logistik perjalanan membuat waktu istirahat skuad {club} berkurang menjelang pertandingan krusial.',
    socialHandle: '@LigaTravel',
    socialPost: 'Ujian ekstra buat {club}—perjalanan panjang yang tertunda menguras waktu istirahat pemain.',
  },
  {
    id: 'QEV_040',
    category: 'MEDICAL_FITNESS',
    title: 'Tes Ketahanan Fisik Lolos 100%',
    condition: 'ANY_WEEK',
    baseAmplitude: 0.33,
    staminaDelta: 4,
    moraleDelta: 2,
    newsHeadline: 'Seluruh Pemain {club} Lulus Tes Kebugaran Pra-Pertandingan',
    newsBody: 'Tidak ada keluhan kelelahan berarti di kubu {club} menjelang dimulainya rangkaian laga akhir pekan.',
    socialHandle: '@FitToPlay',
    socialPost: 'Lampu hijau dari tim medis {club}: seluruh mesin siap digas penuh pekan ini!',
  },

  // --- 5. FANATISME SUPORTER & ATMOSFER TRIBUN (QEV_041 - QEV_050) ---
  {
    id: 'QEV_041',
    category: 'SUPPORTER_ULTRA',
    title: 'Koreografi Tifo Raksasa Sedang Disiapkan',
    condition: 'DERBY_WEEK',
    baseAmplitude: 0.58,
    moraleDelta: 6,
    harmonyDelta: 4,
    newsHeadline: 'Kelompok Suporter {club} Siapkan Tifo Spektakuler Penuhi Stadion',
    newsBody: 'Ribuan pendukung {club} bergotong royong menyiapkan koreografi raksasa untuk mengintimidasi mental lawan sejak menit pertama.',
    socialHandle: '@UltraCultureID',
    socialPost: 'Bocoran tifo tribun {club} untuk laga derbi pekan ini bikin merinding! Stadion bakal jadi neraka bagi lawan!',
  },
  {
    id: 'QEV_042',
    category: 'SUPPORTER_ULTRA',
    title: 'Spanduk Protes di Depan Pusat Latihan',
    condition: 'LOSING_STREAK_2_PLUS',
    baseAmplitude: 0.52,
    moraleDelta: -5,
    harmonyDelta: -3,
    newsHeadline: 'Suporter Garis Keras {club} Pasang Spanduk Tuntut Evaluasi',
    newsBody: 'Kekecewaan atas rentetan hasil minor memicu gelombang kritik terbuka dari basis pendukung setia {club}.',
    socialHandle: '@TribunUtara',
    socialPost: 'Suasana memanas di gerbang latihan {club}! Spanduk tuntutan bangkit terbentang pagi ini.',
  },
  {
    id: 'QEV_043',
    category: 'SUPPORTER_ULTRA',
    title: 'Tiket Laga Kandang Ludes dalam 15 Menit',
    condition: 'HIGH_FANATICISM',
    baseAmplitude: 0.48,
    moraleDelta: 4,
    newsHeadline: 'Antusiasme Membludak, Stadion {club} Dipastikan Penuh Sesak',
    newsBody: 'Seluruh tiket pertandingan {club} terjual habis dalam waktu singkat menandai dukungan fanatik luar biasa musim ini.',
    socialHandle: '@BoxOfficeLiga',
    socialPost: 'SOLD OUT dalam 15 menit! Atmosfer stadion {club} akhir pekan ini dipastikan pecah!',
  },
  {
    id: 'QEV_044',
    category: 'SUPPORTER_ULTRA',
    title: 'Aksi Boikot 15 Menit Awal Tribun',
    condition: 'PHILOSOPHY_CLASH',
    baseAmplitude: 0.47,
    moraleDelta: -4,
    harmonyDelta: -4,
    newsHeadline: 'Kelompok Fans {club} Ancam Aksi Diam Protes Gaya Bermain Pragmatis',
    newsBody: 'Suporter tradisional {club} menyuarakan ketidakpuasan terhadap pendekatan permainan yang dinilai mengkhianati filosofi klub.',
    socialHandle: '@CurvaVoice',
    socialPost: 'Fans {club} mulai bersuara keras: "Kami ingin sepak bola sesuai jati diri klub, bukan permainan membosankan!"',
  },
  {
    id: 'QEV_045',
    category: 'SUPPORTER_ULTRA',
    title: 'Ribuan Suporter Padati Sesi Latihan Terbuka',
    condition: 'TOP_4_CONTENDER',
    baseAmplitude: 0.5,
    moraleDelta: 5,
    harmonyDelta: 3,
    newsHeadline: 'Lautan Manusia Iringi Persiapan {club} dalam Perburuan Gelar',
    newsBody: 'Nyanyian dan suar menyala di sesi latihan terbuka {club} sebagai bentuk dukungan penuh menuju tangga juara.',
    socialHandle: '@FanzoneEropa',
    socialPost: 'Gila! 10.000 suporter hadir cuma buat nonton sesi latihan {club}! Energi juara benar-benar menyala!',
  },
  {
    id: 'QEV_046',
    category: 'SUPPORTER_ULTRA',
    title: 'Chant Khusus untuk Pahlawan Pekan Lalu',
    condition: 'WINNING_STREAK_3_PLUS',
    baseAmplitude: 0.44,
    moraleDelta: 4,
    ovrTempDelta: 1,
    newsHeadline: 'Lagu Pujian untuk {player} Menggema di Kalangan Fans {club}',
    newsBody: 'Performa gemilang {player} membuatnya kini memiliki chant khusus yang dinyanyikan ribuan pendukung {club}.',
    socialHandle: '@ChantArchive',
    socialPost: 'Ketika namamu dinyanyikan seisi stadion, kepercayaan diri otomatis naik berlipat. {player} kini jadi idola baru {club}!',
  },
  {
    id: 'QEV_047',
    category: 'SUPPORTER_ULTRA',
    title: 'Konvoi Suporter Tandang Lintas Kota',
    condition: 'HIGH_FANATICISM',
    baseAmplitude: 0.42,
    moraleDelta: 3,
    newsHeadline: 'Ribuan Pendukung {club} Siap Birukan Sektor Tandang Pekan Ini',
    newsBody: 'Kuota tiket tandang {club} ludes terjual demi mengawal tim kesayangan bertarung di markas lawan.',
    socialHandle: '@AwayDaysID',
    socialPost: 'Away days tanpa henti! Sektor tamu bakal bergemuruh oleh nyanyian fans {club} sepanjang 90 menit.',
  },
  {
    id: 'QEV_048',
    category: 'SUPPORTER_ULTRA',
    title: 'Kritik Tajam Terhadap Efektivitas Lini Depan',
    condition: 'ANY_WEEK',
    baseAmplitude: 0.34,
    moraleDelta: -2,
    newsHeadline: 'Forum Pendukung {club} Soroti Banyaknya Peluang Terbuang',
    newsBody: 'Para pengamat dan suporter {club} berharap barisan penyerang tampil lebih klinis di depan gawang.',
    socialHandle: '@ForumFansID',
    socialPost: 'Permainan {club} sudah enak ditonton, tinggal penyelesaian akhirnya yang bikin fans senam jantung tiap pekan.',
  },
  {
    id: 'QEV_049',
    category: 'SUPPORTER_ULTRA',
    title: 'Aksi Solidaritas Sosial Klub & Suporter',
    condition: 'PURE_CLUB_DNA',
    baseAmplitude: 0.43,
    moraleDelta: 4,
    harmonyDelta: 3,
    newsHeadline: 'Pemain & Suporter {club} Bersatu dalam Kegiatan Amal Kota',
    newsBody: 'Kedekatan emosional antara skuad {club} dan komunitas kota semakin mempererat ikatan identitas klub.',
    socialHandle: '@MoreThanFootball',
    socialPost: 'Inilah makna klub sepak bola sejati. Pemain dan fans {club} turun bersama membantu masyarakat lokal.',
  },
  {
    id: 'QEV_050',
    category: 'SUPPORTER_ULTRA',
    title: 'Peringatan Denda Tribun dari Operator Liga',
    condition: 'DERBY_WEEK',
    baseAmplitude: 0.41,
    moraleDelta: -2,
    newsHeadline: '{club} Terima Peringatan Keras Terkait Penggunaan Suar di Tribun',
    newsBody: 'Operator kompetisi mengingatkan klub dan kelompok suporter agar menjaga ketertiban selama pekan derbi berlangsung.',
    socialHandle: '@KomdisLiga',
    socialPost: 'Atmosfer panas boleh, tapi operator liga resmi melayangkan peringatan denda ke {club} soal penyalaan flare.',
  },

  // --- 6. DEWAN DIREKSI, MEDIA & TEKANAN PUBLIK (QEV_051 - QEV_060) ---
  {
    id: 'QEV_051',
    category: 'BOARD_MEDIA',
    title: 'Mosi Kepercayaan Penuh Dewan Direksi',
    condition: 'PURE_CLUB_DNA',
    baseAmplitude: 0.5,
    moraleDelta: 5,
    harmonyDelta: 4,
    newsHeadline: 'Presiden {club} Puji Komitmen Manajer Menjaga Filosofi Klub',
    newsBody: 'Dewan direksi {club} menyatakan kepuasan penuh atas arah permainan yang selaras dengan warisan sejarah klub.',
    socialHandle: '@BoardroomNews',
    socialPost: 'Dukungan penuh dari petinggi {club}! Manajer dipuji karena sukses menjaga kemurnian filosofi permainan tim.',
  },
  {
    id: 'QEV_052',
    category: 'BOARD_MEDIA',
    title: 'Rapat Evaluasi Darurat Petinggi Klub',
    condition: 'RELEGATION_PRESSURE',
    baseAmplitude: 0.55,
    moraleDelta: -5,
    harmonyDelta: -3,
    newsHeadline: 'Posisi Klasemen Kritis, Direksi {club} Tuntut Kebangkitan Segera',
    newsBody: 'Petinggi {club} memanggil staf pelatih untuk mengevaluasi merosotnya posisi tim di tabel klasemen.',
    socialHandle: '@KrisisKlub',
    socialPost: 'Lampu merah menyala di ruang direksi {club}! Posisi klasemen yang melorot memicu rapat darurat pagi ini.',
  },
  {
    id: 'QEV_053',
    category: 'BOARD_MEDIA',
    title: 'Konferensi Pers Panas Manajer',
    condition: 'DERBY_WEEK',
    baseAmplitude: 0.48,
    moraleDelta: 3,
    newsHeadline: 'Pernyataan Tegas Manajer {club} Panaskan Suhu Jelang Derbi',
    newsBody: 'Dalam sesi jumpa pers pra-laga, manajer {club} melontarkan kalimat berapi-api yang langsung menjadi tajuk utama media nasional.',
    socialHandle: '@PressConLive',
    socialPost: 'Kutipan ikonik baru lahir di ruang konferensi pers {club}! Tensi jelang laga langsung naik dua kali lipat!',
  },
  {
    id: 'QEV_054',
    category: 'BOARD_MEDIA',
    title: 'Sorotan Kolom Analisis Media Nasional',
    condition: 'TOP_4_CONTENDER',
    baseAmplitude: 0.45,
    moraleDelta: 3,
    ovrTempDelta: 1,
    newsHeadline: 'Media Nasional Sebut {club} Kandidat Kuat Juara Musim Ini',
    newsBody: 'Konsistensi performa di papan atas membuat {club} kini menjadi pusat perhatian utama seluruh analis sepak bola.',
    socialHandle: '@KoranOlahraga',
    socialPost: 'Tajuk utama pagi ini: {club} tidak lagi sekadar kuda hitam, mereka penantang gelar yang sesungguhnya!',
  },
  {
    id: 'QEV_055',
    category: 'BOARD_MEDIA',
    title: 'Rumor Pergantian Pelatih Berhembus',
    condition: 'LOSING_STREAK_2_PLUS',
    baseAmplitude: 0.49,
    moraleDelta: -4,
    harmonyDelta: -4,
    newsHeadline: 'Media Spekulasi Masa Depan Kursi Kepelatihan {club}',
    newsBody: 'Beberapa media mulai mengaitkan nama pelatih lain dengan kursi panas {club} setelah rangkaian hasil mengecewakan.',
    socialHandle: '@SackRaceID',
    socialPost: 'Rumors beredar kencang di sekitar {club}. Hanya kemenangan di laga berikutnya yang bisa membungkam spekulasi!',
  },
  {
    id: 'QEV_056',
    category: 'BOARD_MEDIA',
    title: 'Dokumenter Eksklusif di Balik Layar Klub',
    condition: 'HIGH_TEAM_MORALE',
    baseAmplitude: 0.38,
    moraleDelta: 3,
    newsHeadline: 'Rilis Dokumenter Perjalanan {club} Dapat Respons Positif Publik',
    newsBody: 'Cuplikan kerja keras pemain {club} di balik layar meningkatkan citra positif dan kebanggaan skuad.',
    socialHandle: '@FootballDocs',
    socialPost: 'Baru nonton cuplikan di balik layar {club}—mentalitas kerja keras tim ini patut diacungi jempol.',
  },
  {
    id: 'QEV_057',
    category: 'BOARD_MEDIA',
    title: 'Bonus Prestasi Tambahan dari Presiden Klub',
    condition: 'LATE_SEASON_RUN_IN',
    baseAmplitude: 0.52,
    moraleDelta: 6,
    newsHeadline: 'Presiden {club} Janjikan Bonus Besar untuk Sapu Bersih Laga Sisa',
    newsBody: 'Manajemen {club} menyiapkan insentif khusus demi memacu motivasi maksimal di fase penentuan musim.',
    socialHandle: '@InsiderLiga',
    socialPost: 'Suntikan motivasi ekstra! Presiden {club} menjanjikan bonus spesial jika target poin pekan ini tercapai.',
  },
  {
    id: 'QEV_058',
    category: 'BOARD_MEDIA',
    title: 'Debat Pundit TV Soal Kualitas Skuad',
    condition: 'ANY_WEEK',
    baseAmplitude: 0.33,
    moraleDelta: 2,
    newsHeadline: 'Skuad {club} Termotivasi Bungkam Kritik Pedas Pundit Televisi',
    newsBody: 'Komentar meremehkan dari mantan pemain di layar kaca justru menjadi bahan bakar motivasi di ruang ganti {club}.',
    socialHandle: '@PunditWatch',
    socialPost: 'Artikel kritik pundit TV kabarnya ditempel di papan ruang ganti {club} sebagai motivasi tambahan!',
  },
  {
    id: 'QEV_059',
    category: 'BOARD_MEDIA',
    title: 'Kunjungan Sponsor Utama ke Pusat Latihan',
    condition: 'ANY_WEEK',
    baseAmplitude: 0.32,
    harmonyDelta: 2,
    newsHeadline: 'Mitra Utama Tegaskan Komitmen Dukungan Jangka Panjang untuk {club}',
    newsBody: 'Stabilitas dukungan komersial menjaga ketenangan operasional {club} sepanjang kompetisi.',
    socialHandle: '@BizFootball',
    socialPost: 'Stabilitas di luar lapangan terjaga: sponsor utama {club} resmi memperpanjang dukungan penuh.',
  },
  {
    id: 'QEV_060',
    category: 'BOARD_MEDIA',
    title: 'Tekanan Jadwal Siaran Prime Time',
    condition: 'TOP_4_CONTENDER',
    baseAmplitude: 0.4,
    moraleDelta: 2,
    newsHeadline: 'Laga {club} Ditetapkan sebagai Pertandingan Utama Siaran Pekan Ini',
    newsBody: 'Sorotan jutaan pemirsa akan tertuju langsung pada duel krusial yang dilakoni {club} akhir pekan ini.',
    socialHandle: '@PrimeTimeBola',
    socialPost: 'Semua mata tertuju ke laga {club} pekan ini! Panggung utama sudah siap.',
  },

  // --- 7. WASIT, KOMITE DISIPLIN & REGULASI (QEV_061 - QEV_070) ---
  {
    id: 'QEV_061',
    category: 'DISCIPLINE_REFEREE',
    title: 'Penunjukan Wasit Tegas Minim Kompromi',
    condition: 'DERBY_WEEK',
    baseAmplitude: 0.52,
    moraleDelta: -1,
    newsHeadline: 'Wasit Berpengalaman Namun Tegas Ditunjuk Pimpin Laga {club}',
    newsBody: 'Operator liga menugaskan pengadil lapangan yang dikenal sangat royal mengeluarkan kartu demi mengendalikan laga panas.',
    socialHandle: '@RefWatchID',
    socialPost: 'Hati-hati tekel telat! Wasit yang memimpin laga {club} pekan ini punya rata-rata 5,4 kartu kuning per laga.',
  },
  {
    id: 'QEV_062',
    category: 'DISCIPLINE_REFEREE',
    title: 'Banding Kartu Ditolak Komite Disiplin',
    condition: 'INJURY_OR_SUSPENSION_CRISIS',
    baseAmplitude: 0.44,
    moraleDelta: -3,
    newsHeadline: 'Komite Disiplin Tolak Permohonan Pengurangan Sanksi {club}',
    newsBody: 'Upaya hukum {club} untuk meringankan hukuman disiplin pemainnya resmi kandas.',
    socialHandle: '@KomdisUpdate',
    socialPost: 'Resmi: banding {club} ditolak mentah-mentah oleh Komite Disiplin liga.',
  },
  {
    id: 'QEV_063',
    category: 'DISCIPLINE_REFEREE',
    title: 'Sanksi Tambahan Akibat Komentar Pedas',
    condition: 'LOSING_STREAK_2_PLUS',
    baseAmplitude: 0.41,
    suspendTarget: true,
    moraleDelta: -3,
    newsHeadline: '{player} Dijatuhi Skorsing 1 Laga Akibat Komentar Pasca-Pertandingan',
    newsBody: 'Komite disiplin menjatuhkan larangan bertanding satu laga kepada {player} karena dianggap mengkritik integritas wasit.',
    socialHandle: '@DisiplinLiga',
    socialPost: 'Apes beruntun bagi {club}! {player} resmi kena skorsing 1 laga gara-gara komentar pedasnya.',
  },
  {
    id: 'QEV_064',
    category: 'DISCIPLINE_REFEREE',
    title: 'Penghargaan Tim Paling Sportif Bulan Ini',
    condition: 'HIGH_TEAM_MORALE',
    baseAmplitude: 0.38,
    harmonyDelta: 3,
    moraleDelta: 3,
    newsHeadline: '{club} Puncaki Klasemen Fair Play Berkat Disiplin Tekel Bersih',
    newsBody: 'Catatan minim kartu dan penghormatan terhadap perangkat pertandingan membuat {club} menuai apresiasi liga.',
    socialHandle: '@FairPlayWatch',
    socialPost: 'Main keras tapi tetap bersih! {club} puncaki klasemen Fair Play bulan ini.',
  },
  {
    id: 'QEV_065',
    category: 'DISCIPLINE_REFEREE',
    title: 'Klarifikasi Resmi VAR atas Insiden Pekan Lalu',
    condition: 'ANY_WEEK',
    baseAmplitude: 0.35,
    moraleDelta: 2,
    newsHeadline: 'Panel VAR Akui Kekeliruan Keputusan yang Merugikan {club}',
    newsBody: 'Badan perwasitan menyampaikan evaluasi resmi terkait insiden penalti/offside yang melibatkan {club} pekan sebelumnya.',
    socialHandle: '@VARCheckID',
    socialPost: 'Terlambat tapi diakui: panel wasit menyatakan keputusan VAR pekan lalu memang merugikan {club}.',
  },
  {
    id: 'QEV_066',
    category: 'DISCIPLINE_REFEREE',
    title: 'Latihan Simulasi Disiplin Kotak Penalti',
    condition: 'ANY_WEEK',
    baseAmplitude: 0.34,
    harmonyDelta: 3,
    newsHeadline: 'Bek {club} Dilatih Hindari Pelanggaran Ceroboh di Kotak Terlarang',
    newsBody: 'Staf pelatih {club} menekankan posisi tangan dan ketenangan tekel untuk menghindari hukuman penalti VAR.',
    socialHandle: '@DefenderLab',
    socialPost: 'Antisipasi VAR ketat: para bek {club} berlatih bertahan dengan tangan di belakang punggung.',
  },
  {
    id: 'QEV_067',
    category: 'DISCIPLINE_REFEREE',
    title: 'Peringatan Akumulasi Kartu untuk Pilar Inti',
    condition: 'LATE_SEASON_RUN_IN',
    baseAmplitude: 0.42,
    moraleDelta: -1,
    newsHeadline: 'Beberapa Pemain Kunci {club} Berada di Ambang Skorsing Akumulasi',
    newsBody: 'Satu kartu kuning lagi akan membuat pemain andalan {club} absen pada laga krusial berikutnya.',
    socialHandle: '@StatKartu',
    socialPost: 'Main di atas tali tipis! Pilar {club} wajib ekstra hati-hati agar tidak kena akumulasi kartu.',
  },
  {
    id: 'QEV_068',
    category: 'DISCIPLINE_REFEREE',
    title: 'Briefing Aturan Baru Offside & Handball',
    condition: 'MID_SEASON_WINDOW',
    baseAmplitude: 0.36,
    harmonyDelta: 2,
    newsHeadline: 'Ofisial Liga Gelar Sosialisasi Teknis di Markas {club}',
    newsBody: 'Para pemain {club} mendapat pembaruan detail interpretasi aturan pertandingan untuk putaran kedua.',
    socialHandle: '@LawsOfTheGame',
    socialPost: 'Skuad {club} dapat penyegaran aturan teknis langsung dari perwakilan komite wasit hari ini.',
  },
  {
    id: 'QEV_069',
    category: 'DISCIPLINE_REFEREE',
    title: 'Denda Keterlambatan Kick-Off Babak Kedua',
    condition: 'ANY_WEEK',
    baseAmplitude: 0.31,
    moraleDelta: -1,
    newsHeadline: '{club} Dapat Teguran Administratif Akibat Terlambat Masuk Lapangan',
    newsBody: 'Diskusi taktik terlalu panjang saat turun minum membuat {club} mendapat peringatan resmi dari pengawas pertandingan.',
    socialHandle: '@MatchdayAdmin',
    socialPost: 'Saking seriusnya briefing taktik di ruang ganti, {club} kena teguran telat keluar lorong babak kedua.',
  },
  {
    id: 'QEV_070',
    category: 'DISCIPLINE_REFEREE',
    title: 'Kapten Dipuji Karena Meredam Kericuhan',
    condition: 'DERBY_WEEK',
    baseAmplitude: 0.44,
    harmonyDelta: 4,
    moraleDelta: 3,
    newsHeadline: 'Kepemimpinan {captain} Selamatkan {club} dari Hujan Kartu',
    newsBody: 'Sikap dewasa {captain} menenangkan rekan-rekannya di tengah provokasi lawan mendapat pujian luas.',
    socialHandle: '@Captain armband',
    socialPost: 'Inilah guna punya kapten berkelas: {captain} sukses mencegah pemain {club} terpancing emosi!',
  },

  // --- 8. PERANG URAT SYARAF & RIVALITAS (QEV_071 - QEV_080) ---
  {
    id: 'QEV_071',
    category: 'RIVAL_MINDGAMES',
    title: 'Perang Urat Syaraf Jelang Laga Klasik',
    condition: 'DERBY_WEEK',
    baseAmplitude: 0.56,
    moraleDelta: 4,
    harmonyDelta: 2,
    newsHeadline: 'Kubu Rival Lempar Psywar, {club} Balas dengan Latihan Tertutup Intens',
    newsBody: 'Pernyataan meremehkan dari kubu lawan justru menyulut api motivasi di seluruh penjuru markas {club}.',
    socialHandle: '@MindGamesFC',
    socialPost: 'Psywar sudah dimulai! Kubu lawan mancing emosi, tapi skuad {club} merespons dengan tatapan tajam di latihan!',
  },
  {
    id: 'QEV_072',
    category: 'RIVAL_MINDGAMES',
    title: 'Reuni Emosional Mantan Pemain',
    condition: 'ANY_WEEK',
    baseAmplitude: 0.4,
    moraleDelta: 3,
    ovrTempDelta: 1,
    newsHeadline: 'Sorotan Khusus Mengarah pada {player} Jelang Hadapi Mantan Klub',
    newsBody: 'Motivasi pembuktian diri menyelimuti {player} yang siap menghadapi tim yang pernah membesarkan namanya.',
    socialHandle: '@ReunionWatch',
    socialPost: 'Hukum mantan selalu mengintai! {player} terlihat ekstra bersemangat jelang duel kontra bekas klubnya.',
  },
  {
    id: 'QEV_073',
    category: 'RIVAL_MINDGAMES',
    title: 'Kegelisahan Rival Menguntungkan Posisi',
    condition: 'TOP_4_CONTENDER',
    baseAmplitude: 0.45,
    moraleDelta: 4,
    newsHeadline: 'Pesaing Papan Atas Terpeleset, Peluang {club} Terbuka Lebar',
    newsBody: 'Kabar tersandungnya rival langsung di klasemen menjadi suntikan energi positif bagi skuad {club}.',
    socialHandle: '@TitleRaceID',
    socialPost: 'Pintu terbuka lebar! Rival terpeleset, kini bola sepenuhnya berada di kaki {club}!',
  },
  {
    id: 'QEV_074',
    category: 'RIVAL_MINDGAMES',
    title: 'Tekanan Mental Kejar-Kejaran Zona Degradasi',
    condition: 'RELEGATION_PRESSURE',
    baseAmplitude: 0.5,
    moraleDelta: -4,
    newsHeadline: 'Kemenangan Tim Pesaing Bawah Perketat Tekanan di Kubu {club}',
    newsBody: 'Margin poin yang menipis membuat setiap pertandingan bagi {club} kini terasa seperti laga hidup-mati.',
    socialHandle: '@SurvivalBattle',
    socialPost: 'Papan bawah memanas! {club} wajib mendulang poin pekan ini jika tak ingin makin terbenam.',
  },
  {
    id: 'QEV_075',
    category: 'RIVAL_MINDGAMES',
    title: 'Pujian Tak Terduga dari Pelatih Lawan',
    condition: 'UNBEATEN_5_PLUS',
    baseAmplitude: 0.41,
    moraleDelta: 2,
    newsHeadline: 'Pelatih Lawan Sebut {club} Tim Paling Sulit Dikalahkan Saat Ini',
    newsBody: 'Pengakuan terbuka dari kubu lawan menegaskan wibawa taktis yang telah dibangun {club}.',
    socialHandle: '@RespectTheGame',
    socialPost: 'Bahkan pelatih lawan pun angkat topi melihat konsistensi {club} dalam beberapa pekan terakhir.',
  },
  {
    id: 'QEV_076',
    category: 'RIVAL_MINDGAMES',
    title: 'Provokasi Media Sosial Akun Resmi Rival',
    condition: 'DERBY_WEEK',
    baseAmplitude: 0.49,
    moraleDelta: 3,
    newsHeadline: 'Unggahan Sindiran Akun Rival Bikin Skuad {club} Geram',
    newsBody: 'Video kompilasi pertemuan lama yang diunggah akun lawan menjadi bahan bakar tambahan bagi para pemain {club}.',
    socialHandle: '@AdminPerang',
    socialPost: 'Admin medsos rival mulai mancing keributan! Pemain {club} kabarnya sudah screenshot unggahan tersebut!',
  },
  {
    id: 'QEV_077',
    category: 'RIVAL_MINDGAMES',
    title: 'Duel Adu Gengsi Dua Top Skor',
    condition: 'TOP_4_CONTENDER',
    baseAmplitude: 0.43,
    ovrTempDelta: 1,
    newsHeadline: 'Penyerang Utama {club} Bertekad Menangkan Duel Ketajaman Pekan Ini',
    newsBody: 'Persaingan memburu Sepatu Emas memacu ketajaman lini depan {club} menjelang bentrokan besar.',
    socialHandle: '@GoldenBootRace',
    socialPost: 'Panggung adu tajam striker terbaik liga! Penyerang {club} dalam mode berburu gol penuh.',
  },
  {
    id: 'QEV_078',
    category: 'RIVAL_MINDGAMES',
    title: 'Bayang-Bayang Kekalahan Telak Masa Lalu',
    condition: 'LOSING_STREAK_2_PLUS',
    baseAmplitude: 0.44,
    moraleDelta: -3,
    harmonyDelta: -2,
    newsHeadline: 'Media Ungkit Kembali Rekor Buruk {club} Jelang Laga Tandang',
    newsBody: 'Narasi negatif sejarah pertemuan sempat membayangi persiapan mental skuad {club}.',
    socialHandle: '@StatistikKelam',
    socialPost: 'Media kembali mengungkit catatan tandang buruk {club}. Saatnya mematahkan kutukan atau kembali terpuruk?',
  },
  {
    id: 'QEV_079',
    category: 'RIVAL_MINDGAMES',
    title: 'Solidaritas Tim Hadapi Kritik Eksternal',
    condition: 'LOW_TEAM_MORALE',
    baseAmplitude: 0.47,
    harmonyDelta: 5,
    moraleDelta: 4,
    newsHeadline: 'Mentalitas "Kami Melawan Dunia" Satukan Skuad {club}',
    newsBody: 'Serangan bertubi-tubi dari pengamat luar justru membuat ruang ganti {club} merapatkan barisan.',
    socialHandle: '@UsAgainstTheWorld',
    socialPost: 'Hati-hati kalau {club} sudah masuk mode "kami melawan dunia"—biasanya tim seperti ini meledak di lapangan!',
  },
  {
    id: 'QEV_080',
    category: 'RIVAL_MINDGAMES',
    title: 'Fokus Dingin Tanpa Terpancing Provokasi',
    condition: 'PURE_CLUB_DNA',
    baseAmplitude: 0.46,
    harmonyDelta: 4,
    moraleDelta: 3,
    newsHeadline: '{club} Tunjukkan Ketenangan Kelas Atas di Tengah Panasnya Persaingan',
    newsBody: 'Alih-alih meladeni perang komentar, {club} memusatkan seluruh energi pada presisi permainan.',
    socialHandle: '@CalmAndClinical',
    socialPost: 'Tidak banyak bicara di media, tapi eksekusi di lapangan latihan {club} terlihat sangat mematikan.',
  },

  // --- 9. CUACA EKSTREM, RUMPUT & LOGISTIK (QEV_081 - QEV_090) ---
  {
    id: 'QEV_081',
    category: 'WEATHER_PITCH',
    title: 'Badai Hujan Guyur Stadion Sepanjang Pekan',
    condition: 'RAINY_OR_WINDY_WEEK',
    baseAmplitude: 0.52,
    staminaDelta: -3,
    newsHeadline: 'Curah Hujan Tinggi Uji Drainase Stadion Jelang Laga {club}',
    newsBody: 'Permukaan lapangan yang berat dan licin diprediksi menguras tenaga ekstra serta menguji kontrol bola pemain {club}.',
    socialHandle: '@CuacaStadion',
    socialPost: 'Siapkan sepatu pul besi! Hujan deras mengguyur kota dan bakal bikin duel fisik laga {club} makin brutal.',
  },
  {
    id: 'QEV_082',
    category: 'WEATHER_PITCH',
    title: 'Peremajaan Karpet Rumput Stadion',
    condition: 'PURE_CLUB_DNA',
    baseAmplitude: 0.44,
    harmonyDelta: 4,
    newsHeadline: 'Kualitas Rumput Stadion {club} Dipuji Terbaik di Kompetisi',
    newsBody: 'Perawatan agronomi modern membuat aliran umpan pendek {club} meluncur mulus tanpa pantulan liar.',
    socialHandle: '@GroundsmanID',
    socialPost: 'Rumput stadion {club} sudah kayak meja biliar! Ideal banget buat permainan umpan cepat satu-dua sentuhan.',
  },
  {
    id: 'QEV_083',
    category: 'WEATHER_PITCH',
    title: 'Angin Kencang Ganggu Latihan Bola Mati',
    condition: 'RAINY_OR_WINDY_WEEK',
    baseAmplitude: 0.43,
    harmonyDelta: -2,
    newsHeadline: 'Hembusan Angin Kencang Paksa {club} Ubah Menu Latihan',
    newsBody: 'Arah angin yang berubah-ubah menyulitkan akurasi umpan lambung jauh dalam persiapan {club}.',
    socialHandle: '@MeteoSport',
    socialPost: 'Angin kencang di kompleks latihan {club} bikin bola melengkung tak terduga. Tendangan gawang bakal jadi ujian!',
  },
  {
    id: 'QEV_084',
    category: 'WEATHER_PITCH',
    title: 'Lapangan Tandang Berlumpur & Tidak Rata',
    condition: 'ANY_WEEK',
    baseAmplitude: 0.35,
    staminaDelta: -4,
    newsHeadline: 'Kondisi Lapangan Berat Menanti {club} di Laga Tandang Pekan Ini',
    newsBody: 'Permukaan rumput yang kurang ideal berpotensi menghambat permainan teknis cepat milik {club}.',
    socialHandle: '@PitchReport',
    socialPost: 'Ujian mental dan fisik: {club} harus bertarung di lapangan berat yang menuntut duel udara dan kerja keras.',
  },
  {
    id: 'QEV_085',
    category: 'WEATHER_PITCH',
    title: 'Gelombang Panas & Kelembapan Tinggi',
    condition: 'FATIGUED_SQUAD',
    baseAmplitude: 0.46,
    staminaDelta: -6,
    newsHeadline: 'Suhu Lembap Tinggi Jadi Tantangan Ekstra Stamina Skuad {club}',
    newsBody: 'Tim nutrisi {club} menyiapkan protokol hidrasi khusus untuk mencegah kram di 20 menit terakhir.',
    socialHandle: '@HydrationLab',
    socialPost: 'Kelembapan udara tinggi pekan ini bakal menguji kedalaman bangku cadangan {club} di babak kedua.',
  },
  {
    id: 'QEV_086',
    category: 'WEATHER_PITCH',
    title: 'Adaptasi Sepatu & Bola Resmi Baru',
    condition: 'MID_SEASON_WINDOW',
    baseAmplitude: 0.38,
    ovrTempDelta: 1,
    newsHeadline: 'Penyerang {club} Cepat Beradaptasi dengan Bola Edisi Musim Dingin',
    newsBody: 'Sesi uji tembakan jarak jauh menunjukkan akurasi tinggi dari para eksekutor {club}.',
    socialHandle: '@GearFootball',
    socialPost: 'Bola edisi baru liga langsung klop dengan kaki-kaki penembak jarak jauh {club}!',
  },
  {
    id: 'QEV_087',
    category: 'WEATHER_PITCH',
    title: 'Lampu Sorot Malam Bangkitkan Magis Stadion',
    condition: 'HIGH_FANATICISM',
    baseAmplitude: 0.45,
    moraleDelta: 4,
    newsHeadline: 'Pertandingan Malam di Bawah Sorot Lampu Selalu Bawa Energi Ekstra bagi {club}',
    newsBody: 'Atmosfer laga malam menciptakan resonansi suara tribun yang melipatgandakan semangat juang pemain {club}.',
    socialHandle: '@NightGameMagic',
    socialPost: 'Lampu sorot stadion + tribun penuh = magis sepak bola malam hari bersama {club}!',
  },
  {
    id: 'QEV_088',
    category: 'WEATHER_PITCH',
    title: 'Pemeliharaan Sistem Pemanas Bawah Tanah',
    condition: 'RAINY_OR_WINDY_WEEK',
    baseAmplitude: 0.36,
    staminaDelta: 3,
    newsHeadline: 'Teknologi Lapangan {club} Jaga Permukaan Tetap Empuk di Tengah Cuaca Dingin',
    newsBody: 'Fasilitas modern stadion mengurangi beban benturan sendi pemain {club} selama pekan cuaca buruk.',
    socialHandle: '@StadiumTech',
    socialPost: 'Fasilitas kelas dunia: pemanas bawah rumput {club} menjaga lapangan tetap prima meski cuaca ekstrem.',
  },
  {
    id: 'QEV_089',
    category: 'WEATHER_PITCH',
    title: 'Gangguan Lalu Lintas Bus Tim Menuju Stadion',
    condition: 'DERBY_WEEK',
    baseAmplitude: 0.42,
    staminaDelta: -2,
    moraleDelta: -2,
    newsHeadline: 'Kemacetan Padat Sempat Hambat Kedatangan Bus Skuad {club}',
    newsBody: 'Waktu pemanasan pra-pertandingan {club} sedikit terpangkas akibat padatnya arus suporter di sekitar stadion.',
    socialHandle: '@MatchdayLive',
    socialPost: 'Bus tim {club} sempat tertahan kerumunan suporter di jalan menuju stadion—pemanasan jadi serba cepat!',
  },
  {
    id: 'QEV_090',
    category: 'WEATHER_PITCH',
    title: 'Cuaca Cerah Sempurna Akhir Pekan',
    condition: 'ANY_WEEK',
    baseAmplitude: 0.32,
    moraleDelta: 2,
    harmonyDelta: 2,
    newsHeadline: 'Langit Cerah dan Suhu Ideal Sambut Laga {club} Pekan Ini',
    newsBody: 'Kondisi cuaca bersahabat menjanjikan pertandingan bertempo tinggi dengan kualitas teknis maksimal.',
    socialHandle: '@WeekendKickoff',
    socialPost: 'Cuaca sempurna untuk sepak bola indah! Tidak ada alasan bagi {club} untuk tidak tampil habis-habisan.',
  },

  // --- 10. MOMEN LANGKA & DINAMIKA SEPAK BOLA (QEV_091 - QEV_100) ---
  {
    id: 'QEV_091',
    category: 'QUANTUM_ANOMALY',
    title: 'Sinergi Telepati Duet Lini Tengah',
    condition: 'UNBEATEN_5_PLUS',
    baseAmplitude: 0.46,
    harmonyDelta: 7,
    ovrTempDelta: 1,
    newsHeadline: 'Telepati Lini Tengah {club} Jadi Fenomena Paling Dibahas Pekan Ini',
    newsBody: 'Koneksi tanpa melihat antar-gelandang {club} menciptakan aliran umpan yang nyaris mustahil dipotong lawan.',
    socialHandle: '@TaktikLigaID',
    socialPost: 'Bukan sekadar taktik, gelandang {club} seperti terhubung lewat telepati murni! Umpan satu sentuhannya tidak masuk akal!',
  },
  {
    id: 'QEV_092',
    category: 'QUANTUM_ANOMALY',
    title: 'Hilang Ritme Usai Jeda Internasional',
    condition: 'ANY_WEEK',
    baseAmplitude: 0.36,
    harmonyDelta: -5,
    staminaDelta: -4,
    newsHeadline: 'Ritme Permainan {club} Terlihat Terputus Usai Pemain Kembali dari Tugas Negara',
    newsBody: 'Perbedaan skema bermain di tim nasional sempat mengaburkan otomatisasi posisi para pemain {club}.',
    socialHandle: '@FIFA_VirusWatch',
    socialPost: 'Efek jeda internasional menghantam {club}: pemain pulang dalam kondisi lelah dan ritme tim sempat buyar.',
  },
  {
    id: 'QEV_093',
    category: 'QUANTUM_ANOMALY',
    title: 'Momen Keajaiban Tak Terduga di Sesi Bola Mati',
    condition: 'LATE_SEASON_RUN_IN',
    baseAmplitude: 0.45,
    ovrTempDelta: 2,
    moraleDelta: 4,
    newsHeadline: 'Inspirasi Taktis Mendadak Bangkitkan Ketajaman {club}',
    newsBody: 'Sebuah variasi serangan tak terduga yang lahir spontan di latihan membuat seluruh skuad {club} tersenyum penuh percaya diri.',
    socialHandle: '@MagicMomentsFC',
    socialPost: 'Ada aura magis di pusat latihan {club} menjelang fase penentuan gelar!',
  },
  {
    id: 'QEV_094',
    category: 'QUANTUM_ANOMALY',
    title: 'Krisis Kepercayaan Diri Striker Utama',
    condition: 'LOW_TEAM_MORALE',
    baseAmplitude: 0.44,
    ovrTempDelta: -2,
    moraleDelta: -4,
    newsHeadline: 'Paceklik Gol Mulai Menghantui Ketajaman {player} di {club}',
    newsBody: 'Setiap peluang yang gagal dikonversi membuat {player} tampak semakin terbebani di depan gawang.',
    socialHandle: '@StrikerWatch',
    socialPost: 'Gawang seperti mengecil di mata {player} ({club}). Butuh satu gol saja untuk memecah kebuntuan mentalnya!',
  },
  {
    id: 'QEV_095',
    category: 'QUANTUM_ANOMALY',
    title: 'Kebangkitan Fenomenal Pemain Terpinggirkan',
    condition: 'INJURY_OR_SUSPENSION_CRISIS',
    baseAmplitude: 0.48,
    ovrTempDelta: 2,
    moraleDelta: 6,
    newsHeadline: '{player} Siap Bayar Kepercayaan Usai Lama Menanti Kesempatan di {club}',
    newsBody: 'Kesempatan tampil akibat absennya pemain inti disambut {player} dengan performa eksplosif di sesi latihan.',
    socialHandle: '@RedemptionArc',
    socialPost: 'Jangan pernah remehkan pemain yang lapar pembuktian! {player} siap menggila bersama {club} pekan ini!',
  },
  {
    id: 'QEV_096',
    category: 'QUANTUM_ANOMALY',
    title: 'Sinkronisasi Total Filosofi & Generasi Baru',
    condition: 'PURE_CLUB_DNA',
    baseAmplitude: 0.47,
    harmonyDelta: 6,
    moraleDelta: 5,
    newsHeadline: '{club} Capai Harmoni Tertinggi antara Identitas Sejarah dan Taktik Modern',
    newsBody: 'Pengamat sepak bola Eropa menyebut {club} sebagai contoh ideal bagaimana DNA klub dihidupkan secara modern.',
    socialHandle: '@TotalFootballLab',
    socialPost: '100% selaras! {club} memadukan warisan sejarah dengan intensitas modern tanpa celah.',
  },
  {
    id: 'QEV_097',
    category: 'QUANTUM_ANOMALY',
    title: 'Kutukan Tiang Gawang di Latihan Penyelesaian',
    condition: 'ANY_WEEK',
    baseAmplitude: 0.31,
    moraleDelta: -2,
    newsHeadline: 'Sesi Latihan Tembakan {club} Diwarnai Tujuh Kali Bola Membentur Tiang',
    newsBody: 'Para pemain {club} hanya bisa tertawa getir melihat akurasi sepakan mereka berulang kali digagalkan mistar.',
    socialHandle: '@PostHitters',
    socialPost: 'Semoga sialnya habis di latihan! Skuad {club} 7 kali kena tiang dalam satu sesi pagi ini.',
  },
  {
    id: 'QEV_098',
    category: 'QUANTUM_ANOMALY',
    title: 'Gelombang Energi Kebangkitan Menjelang Akhir Musim',
    condition: 'LATE_SEASON_RUN_IN',
    baseAmplitude: 0.5,
    staminaDelta: 5,
    moraleDelta: 5,
    harmonyDelta: 4,
    newsHeadline: 'Adrenalin Akhir Musim Hapus Rasa Lelah di Kubu {club}',
    newsBody: 'Memasuki pekan-pekan penentuan, skuad {club} justru menemukan cadangan energi ekstra yang mengejutkan tim medis.',
    socialHandle: '@EndgameFC',
    socialPost: 'Adrenalin mengambil alih kelelahan! {club} berlari seperti baru memulai pekan pertama musim ini!',
  },
  {
    id: 'QEV_099',
    category: 'QUANTUM_ANOMALY',
    title: 'Ketegangan Klasemen Mengguncang Fokus Pertahanan',
    condition: 'RELEGATION_PRESSURE',
    baseAmplitude: 0.48,
    harmonyDelta: -4,
    moraleDelta: -3,
    newsHeadline: 'Tekanan Papan Bawah Bikin Koordinasi Lini Belakang {club} Rawan Panik',
    newsBody: 'Ketakutan membuat kesalahan justru memicu ketegangan komunikasi di antara para bek {club}.',
    socialHandle: '@NervesOfSteel',
    socialPost: 'Dalam pertarungan papan bawah, musuh terbesar {club} saat ini adalah kepanikan mereka sendiri.',
  },
  {
    id: 'QEV_100',
    category: 'QUANTUM_ANOMALY',
    title: 'Malam Penyatuan Takdir Klub & Stadion',
    condition: 'DERBY_WEEK',
    baseAmplitude: 0.54,
    moraleDelta: 6,
    harmonyDelta: 5,
    ovrTempDelta: 1,
    newsHeadline: 'Aura Bersejarah Menyelimuti {club} Menjelang Bentrokan Paling Dinanti',
    newsBody: 'Dari staf perlengkapan, akademi, hingga puluhan ribu suporter, seluruh elemen {club} menyatu dalam satu gelombang energi.',
    socialHandle: '@EpicFootball',
    socialPost: 'Ada malam-malam di mana sepak bola melampaui sekadar olahraga. {club} siap menulis sejarah baru pekan ini!',
  },
];

export type RecentFormCode = 'W' | 'D' | 'L';

export interface QuantumSeasonEventClubInput {
  id: string;
  name: string;
  shortName?: string;
  isGamer?: boolean;
  coach: Coach;
  formation: Formation;
  strategy: Strategy;
  squad: Player[];
  startingXI?: Player[];
  bench?: Player[];
  captainId?: string;
  viceCaptainId?: string;
  recentForm?: Array<RecentFormCode | { result: RecentFormCode }>;
  tacticExposureScore?: number | Record<string, number>;
  leagueRank?: number;
  weeksSinceLastClubEvent?: number;
  opponentClub?: { id: string; name?: string };
}

export interface RollQuantumSeasonEventsParams {
  clubs: QuantumSeasonEventClubInput[];
  matchweek: number;
  totalMatchweeks?: number;
  triggeredEventIds?: Set<string> | string[];
  pitchAndWeather?: MatchPitchAndWeather;
  rng?: () => number;
  aiMaxEventsPerWeek?: number;
}

export interface TriggeredQuantumSeasonEvent {
  eventId: string;
  clubId: string;
  clubName: string;
  isGamer: boolean;
  category: QuantumSeasonEventTemplate['category'];
  condition: QuantumEventConditionKey;
  title: string;
  baseAmplitude: number;
  collapseProbability: number;
  targetPlayerId?: string;
  targetPlayerName?: string;
  captainName: string;
  moraleDelta?: number;
  staminaDelta?: number;
  harmonyDelta?: number;
  ovrTempDelta?: number;
  exposureDelta?: number;
  suspendTarget?: boolean;
  injureTargetDays?: number;
  newsHeadline: string;
  newsBody: string;
  socialHandle: string;
  socialPost: string;
}

export interface RollQuantumSeasonEventsResult {
  matchweek: number;
  gamerEvent: TriggeredQuantumSeasonEvent | null;
  aiEvents: TriggeredQuantumSeasonEvent[];
  allEvents: TriggeredQuantumSeasonEvent[];
  nextTriggeredEventIds: string[];
}

export function computeQuantumEventCollapseProbability(
  baseAmplitude: number,
  weeksSinceLastClubEvent: number
): number {
  const safeWeeks = Math.max(0, weeksSinceLastClubEvent);
  return Math.pow(baseAmplitude, 2) * Math.exp(-0.45 * safeWeeks) * 0.42;
}

function extractRecentFormCodes(
  recentForm?: Array<RecentFormCode | { result: RecentFormCode }>
): RecentFormCode[] {
  if (!recentForm || recentForm.length === 0) return [];
  return recentForm.map((entry) => (typeof entry === 'string' ? entry : entry.result));
}

function resolveClubTacticExposure(
  club: QuantumSeasonEventClubInput
): number {
  if (typeof club.tacticExposureScore === 'number') {
    return club.tacticExposureScore;
  }
  if (club.tacticExposureScore && typeof club.tacticExposureScore === 'object') {
    return club.tacticExposureScore[club.strategy.id] ?? 0;
  }
  return 0;
}

export function evaluateQuantumEventCondition(
  condition: QuantumEventConditionKey,
  club: QuantumSeasonEventClubInput,
  matchweek: number,
  totalMatchweeks = 38,
  pitchAndWeather?: MatchPitchAndWeather
): boolean {
  const squad =
    club.squad && club.squad.length > 0
      ? club.squad
      : [...(club.startingXI ?? []), ...(club.bench ?? [])];
  const starters =
    club.startingXI && club.startingXI.length > 0
      ? club.startingXI
      : squad.slice(0, 11);
  const forms = extractRecentFormCodes(club.recentForm);

  switch (condition) {
    case 'ANY_WEEK':
      return true;
    case 'LOSING_STREAK_2_PLUS': {
      if (forms.length < 2) return false;
      const lastTwo = forms.slice(-2);
      return lastTwo.every((r) => r === 'L');
    }
    case 'WINNING_STREAK_3_PLUS': {
      if (forms.length < 3) return false;
      const lastThree = forms.slice(-3);
      return lastThree.every((r) => r === 'W');
    }
    case 'UNBEATEN_5_PLUS': {
      if (forms.length < 5) return false;
      const lastFive = forms.slice(-5);
      return lastFive.every((r) => r !== 'L');
    }
    case 'LOW_TEAM_MORALE': {
      if (squad.length === 0) return false;
      const avgMorale =
        squad.reduce((sum, p) => sum + (p.morale ?? 65), 0) / squad.length;
      return avgMorale < 58;
    }
    case 'HIGH_TEAM_MORALE': {
      if (squad.length === 0) return false;
      const avgMorale =
        squad.reduce((sum, p) => sum + (p.morale ?? 65), 0) / squad.length;
      return avgMorale >= 74;
    }
    case 'FATIGUED_SQUAD': {
      if (starters.length === 0) return false;
      const avgStamina =
        starters.reduce((sum, p) => sum + (p.stamina ?? 100), 0) / starters.length;
      const tiredCount = squad
        .slice(0, 16)
        .filter((p) => (p.stamina ?? 100) < 68).length;
      return avgStamina < 72 || tiredCount >= 3;
    }
    case 'PHILOSOPHY_CLASH': {
      const evalResult = evaluateClubPhilosophyAlignment({
        clubId: club.id,
        clubName: club.name,
        formation: club.formation,
        strategy: club.strategy,
        coach: club.coach,
      });
      return (
        evalResult.alignmentScore < 48 ||
        evalResult.tier === 'BENTURAN_FILOSOFI' ||
        evalResult.clashWarnings.length > 0
      );
    }
    case 'PURE_CLUB_DNA': {
      const evalResult = evaluateClubPhilosophyAlignment({
        clubId: club.id,
        clubName: club.name,
        formation: club.formation,
        strategy: club.strategy,
        coach: club.coach,
      });
      return evalResult.alignmentScore >= 78;
    }
    case 'DERBY_WEEK': {
      if (!club.opponentClub) return false;
      return evaluateClubRivalry(
        { id: club.id, name: club.name },
        club.opponentClub
      ).isRivalry;
    }
    case 'HIGH_FANATICISM': {
      const profile = getClubSupporterProfile(club.id, club.name);
      return profile.fanaticismIndex >= 86;
    }
    case 'YOUNG_WONDERKID_IN_SQUAD':
      return squad.some((p) => p.age <= 21 && p.baseOvr >= 72);
    case 'VETERAN_LEADER_IN_SQUAD':
      return squad.some(
        (p) => p.age >= 29 && ((p.leadership ?? 70) >= 75 || p.baseOvr >= 78)
      );
    case 'HIGH_TACTIC_EXPOSURE':
      return resolveClubTacticExposure(club) >= 5.5;
    case 'RAINY_OR_WINDY_WEEK':
      return (
        pitchAndWeather?.weather === 'LIGHT_RAIN_SLICK' ||
        pitchAndWeather?.weather === 'HEAVY_DOWNPOUR' ||
        pitchAndWeather?.weather === 'GUSTY_WIND'
      );
    case 'INJURY_OR_SUSPENSION_CRISIS': {
      const unavailableCount = squad.filter(
        (p) =>
          (p.injuredMatchesRemaining ?? p.injuryWeeks ?? 0) > 0 ||
          (p.suspendedMatchesRemaining ?? p.suspendedWeeks ?? 0) > 0
      ).length;
      return unavailableCount >= 2;
    }
    case 'TOP_4_CONTENDER':
      return matchweek >= 4 && (club.leagueRank ?? 10) <= 4;
    case 'RELEGATION_PRESSURE':
      return matchweek >= 4 && (club.leagueRank ?? 10) >= 16;
    case 'MID_SEASON_WINDOW': {
      const midStart = Math.max(12, Math.floor(totalMatchweeks * 0.42));
      const midEnd = Math.min(totalMatchweeks - 8, Math.ceil(totalMatchweeks * 0.62));
      return matchweek >= midStart && matchweek <= midEnd;
    }
    case 'LATE_SEASON_RUN_IN':
      return matchweek >= Math.max(20, totalMatchweeks - 10);
    default:
      return false;
  }
}

function resolveEventTargetPlayer(
  ev: QuantumSeasonEventTemplate,
  club: QuantumSeasonEventClubInput,
  rng: () => number
): Player | undefined {
  const squad =
    club.squad && club.squad.length > 0
      ? club.squad
      : [...(club.startingXI ?? []), ...(club.bench ?? [])];
  if (squad.length === 0) return undefined;

  const starters =
    club.startingXI && club.startingXI.length > 0 ? club.startingXI : squad.slice(0, 11);
  const starterIds = new Set(starters.map((p) => p.id));
  const fitSquad = squad.filter(
    (p) =>
      (p.injuredMatchesRemaining ?? p.injuryWeeks ?? 0) === 0 &&
      (p.suspendedMatchesRemaining ?? p.suspendedWeeks ?? 0) === 0
  );
  const poolBase = fitSquad.length > 0 ? fitSquad : squad;

  if (ev.condition === 'YOUNG_WONDERKID_IN_SQUAD') {
    const young = poolBase
      .filter((p) => p.age <= 21)
      .sort((a, b) => b.baseOvr - a.baseOvr);
    if (young.length > 0) return young[0];
  }

  if (ev.condition === 'VETERAN_LEADER_IN_SQUAD') {
    const vets = poolBase
      .filter((p) => p.age >= 29)
      .sort((a, b) => (b.leadership ?? 70) + b.baseOvr - ((a.leadership ?? 70) + a.baseOvr));
    if (vets.length > 0) return vets[0];
  }

  if (ev.id === 'QEV_002' || ev.id === 'QEV_095') {
    const reserves = poolBase
      .filter((p) => !starterIds.has(p.id) && p.primaryPos !== 'GK')
      .sort((a, b) => b.baseOvr - a.baseOvr);
    if (reserves.length > 0) return reserves[0];
  }

  if (ev.id === 'QEV_017' || ev.id === 'QEV_077' || ev.id === 'QEV_094') {
    const attackers = poolBase
      .filter((p) => ['ST', 'CF', 'LW', 'RW', 'CAM'].includes(p.primaryPos))
      .sort((a, b) => b.baseOvr - a.baseOvr);
    if (attackers.length > 0) return attackers[0];
  }

  if (ev.suspendTarget || ev.injureTargetDays) {
    const activeStarters = starters.filter(
      (p) =>
        (p.injuredMatchesRemaining ?? p.injuryWeeks ?? 0) === 0 &&
        (p.suspendedMatchesRemaining ?? p.suspendedWeeks ?? 0) === 0
    );
    const activePool = activeStarters.length > 0 ? activeStarters : poolBase;
    return activePool[Math.floor(rng() * activePool.length) % activePool.length];
  }

  const topPool = [...poolBase].sort((a, b) => b.baseOvr - a.baseOvr).slice(0, 14);
  return topPool[Math.floor(rng() * topPool.length) % topPool.length];
}

function resolveEventCaptainName(club: QuantumSeasonEventClubInput): string {
  const squad =
    club.squad && club.squad.length > 0
      ? club.squad
      : [...(club.startingXI ?? []), ...(club.bench ?? [])];
  if (squad.length === 0) return `Kapten ${club.name}`;

  const captain = club.captainId
    ? squad.find((p) => p.id === club.captainId)
    : undefined;
  if (captain) return captain.name;

  const vice = club.viceCaptainId
    ? squad.find((p) => p.id === club.viceCaptainId)
    : undefined;
  if (vice) return vice.name;

  const leadershipResult = resolveClubLeadership(squad, club.captainId, club.viceCaptainId);
  if (leadershipResult.activeLeaderName) return leadershipResult.activeLeaderName;

  const bestLeader = [...squad].sort(
    (a, b) => (b.leadership ?? 68) + b.age * 0.4 - ((a.leadership ?? 68) + a.age * 0.4)
  )[0];
  return bestLeader?.name ?? `Kapten ${club.name}`;
}

function applyEventPlaceholders(
  template: string,
  clubName: string,
  playerName: string,
  captainName: string
): string {
  return template
    .replace(/\{club\}/g, clubName)
    .replace(/\{player\}/g, playerName)
    .replace(/\{captain\}/g, captainName);
}

function pickWeightedEventCandidate(
  candidates: Array<{
    event: QuantumSeasonEventTemplate;
    collapseProbability: number;
    selectionWeight: number;
  }>,
  rng: () => number
): {
  event: QuantumSeasonEventTemplate;
  collapseProbability: number;
  selectionWeight: number;
} {
  const totalWeight = candidates.reduce((sum, c) => sum + c.selectionWeight, 0);
  if (totalWeight <= 0) return candidates[0];
  let roll = rng() * totalWeight;
  for (const item of candidates) {
    roll -= item.selectionWeight;
    if (roll <= 0) return item;
  }
  return candidates[candidates.length - 1];
}

function materializeTriggeredQuantumEvent(
  event: QuantumSeasonEventTemplate,
  collapseProbability: number,
  club: QuantumSeasonEventClubInput,
  rng: () => number
): TriggeredQuantumSeasonEvent {
  const targetPlayer = resolveEventTargetPlayer(event, club, rng);
  const playerName = targetPlayer?.name ?? `Pemain Pilar ${club.name}`;
  const captainName = resolveEventCaptainName(club);

  return {
    eventId: event.id,
    clubId: club.id,
    clubName: club.name,
    isGamer: Boolean(club.isGamer),
    category: event.category,
    condition: event.condition,
    title: event.title,
    baseAmplitude: event.baseAmplitude,
    collapseProbability: Number(collapseProbability.toFixed(4)),
    targetPlayerId: targetPlayer?.id,
    targetPlayerName: targetPlayer?.name,
    captainName,
    moraleDelta: event.moraleDelta,
    staminaDelta: event.staminaDelta,
    harmonyDelta: event.harmonyDelta,
    ovrTempDelta: event.ovrTempDelta,
    exposureDelta: event.exposureDelta,
    suspendTarget: event.suspendTarget,
    injureTargetDays: event.injureTargetDays,
    newsHeadline: applyEventPlaceholders(event.newsHeadline, club.name, playerName, captainName),
    newsBody: applyEventPlaceholders(event.newsBody, club.name, playerName, captainName),
    socialHandle: event.socialHandle,
    socialPost: applyEventPlaceholders(event.socialPost, club.name, playerName, captainName),
  };
}

/**
 * Mesin Penyeleksi Kuantum (`rollQuantumSeasonEvents`):
 * - Menyaring kandidat dari `QUANTUM_SEASON_EVENTS_100` sesuai kondisi klub dan belum pernah muncul (`!triggeredEventIds.has(ev.id)`).
 * - Menghitung probabilitas keruntuhan kuantum:
 *   P_collapse = (baseAmplitude)^2 * exp(-0.45 * weeksSinceLastClubEvent) * 0.42
 * - Membatasi ketat:
 *   - Klub gamer: maksimal 1 event per pekan (~35%–45% pekan sepanjang musim).
 *   - 19 klub AI: maksimal 1 hingga 2 event lintas seluruh klub AI per pekan.
 */
export function rollQuantumSeasonEvents(
  params: RollQuantumSeasonEventsParams
): RollQuantumSeasonEventsResult {
  const {
    clubs,
    matchweek,
    totalMatchweeks = 38,
    triggeredEventIds,
    pitchAndWeather,
    rng = Math.random,
    aiMaxEventsPerWeek = 2,
  } = params;

  const triggeredSet =
    triggeredEventIds instanceof Set
      ? new Set(triggeredEventIds)
      : new Set(triggeredEventIds ?? []);

  const buildEligibleCandidates = (club: QuantumSeasonEventClubInput) => {
    const weeksSince = Math.max(0, club.weeksSinceLastClubEvent ?? 2);
    return QUANTUM_SEASON_EVENTS_100.filter(
      (ev) =>
        !triggeredSet.has(ev.id) &&
        evaluateQuantumEventCondition(
          ev.condition,
          club,
          matchweek,
          totalMatchweeks,
          pitchAndWeather
        )
    ).map((ev) => {
      const collapseProbability = computeQuantumEventCollapseProbability(
        ev.baseAmplitude,
        weeksSince
      );
      const conditionPriority = ev.condition === 'ANY_WEEK' ? 0.72 : 1.45;
      const selectionWeight =
        Math.max(0.0001, collapseProbability) * conditionPriority;
      return {
        event: ev,
        collapseProbability,
        selectionWeight,
      };
    });
  };

  let gamerEvent: TriggeredQuantumSeasonEvent | null = null;
  const gamerClub = clubs.find((c) => c.isGamer);

  if (gamerClub) {
    const weeksSince = Math.max(0, gamerClub.weeksSinceLastClubEvent ?? 2);
    const candidates = buildEligibleCandidates(gamerClub);

    if (candidates.length > 0) {
      const picked = pickWeightedEventCandidate(candidates, rng);
      const baseWaveProbability = Math.pow(picked.event.baseAmplitude, 2) * 0.42;
      const specialCandidateRatio = clamp(
        candidates.filter((c) => c.event.condition !== 'ANY_WEEK').length / 6,
        0.2,
        1.2
      );

      // Wavefunction collapse gate calibrated for ~35%-45% gamer season frequency:
      // suppresses consecutive back-to-back weeks (w=0) while recovering coherence at w>=2.
      const coherenceFactor =
        weeksSince === 0 ? 0.16 : weeksSince === 1 ? 0.43 : 0.65;
      const waveCollapseGate = clamp(
        coherenceFactor + baseWaveProbability * 0.35 + specialCandidateRatio * 0.03 - 0.03,
        0.12,
        0.72
      );

      if (rng() < waveCollapseGate) {
        gamerEvent = materializeTriggeredQuantumEvent(
          picked.event,
          picked.collapseProbability,
          gamerClub,
          rng
        );
        triggeredSet.add(picked.event.id);
      }
    }
  }

  // Seleksi maksimal 1 hingga 2 event lintas seluruh klub AI per pekan
  const aiClubs = clubs.filter((c) => !c.isGamer);
  const clampedAiCap = Math.max(0, Math.min(2, aiMaxEventsPerWeek));
  const aiTargetCount =
    clampedAiCap <= 1 ? clampedAiCap : rng() < 0.72 ? 2 : 1;

  const aiPool: Array<{
    club: QuantumSeasonEventClubInput;
    picked: {
      event: QuantumSeasonEventTemplate;
      collapseProbability: number;
      selectionWeight: number;
    };
    aiPriorityScore: number;
  }> = [];

  for (const aiClub of aiClubs) {
    const candidates = buildEligibleCandidates(aiClub);
    if (candidates.length === 0) continue;
    const picked = pickWeightedEventCandidate(candidates, rng);
    const weeksSince = Math.max(0, aiClub.weeksSinceLastClubEvent ?? 2);
    const refractoryFactor = weeksSince === 0 ? 0.25 : weeksSince === 1 ? 0.75 : 1.15;
    const aiPriorityScore =
      Math.pow(picked.event.baseAmplitude, 2) *
      0.42 *
      (picked.event.condition === 'ANY_WEEK' ? 0.85 : 1.35) *
      refractoryFactor *
      (0.6 + rng() * 0.8);

    aiPool.push({
      club: aiClub,
      picked,
      aiPriorityScore,
    });
  }

  aiPool.sort((a, b) => b.aiPriorityScore - a.aiPriorityScore);

  const aiEvents: TriggeredQuantumSeasonEvent[] = [];
  for (const entry of aiPool) {
    if (aiEvents.length >= aiTargetCount) break;
    if (triggeredSet.has(entry.picked.event.id)) {
      const fallbackCandidates = buildEligibleCandidates(entry.club);
      if (fallbackCandidates.length === 0) continue;
      const fallbackPicked = pickWeightedEventCandidate(fallbackCandidates, rng);
      const ev = materializeTriggeredQuantumEvent(
        fallbackPicked.event,
        fallbackPicked.collapseProbability,
        entry.club,
        rng
      );
      triggeredSet.add(fallbackPicked.event.id);
      aiEvents.push(ev);
      continue;
    }

    const ev = materializeTriggeredQuantumEvent(
      entry.picked.event,
      entry.picked.collapseProbability,
      entry.club,
      rng
    );
    triggeredSet.add(entry.picked.event.id);
    aiEvents.push(ev);
  }

  const allEvents = gamerEvent ? [gamerEvent, ...aiEvents] : [...aiEvents];

  return {
    matchweek,
    gamerEvent,
    aiEvents,
    allEvents,
    nextTriggeredEventIds: Array.from(triggeredSet),
  };
}

