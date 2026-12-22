// ============================================================================
// TAHAP 2: 25 REALISTIC PRESS CONFERENCE TEMPLATES (NO MECHANICAL HINTS)
// & HIDDEN POTENTIAL MEDIA SCOUTING SPOTLIGHT ENGINE
// File: src/data/pressAndMediaScoutingEngine.ts
// ============================================================================

import { ClubEntity, DynastyPlayerEntity } from '../types/dynasty';

export type PressSituationTag =
  | 'WIN_DOMINANT'
  | 'WIN_LATE_DRAMA'
  | 'LOSS_UPSET'
  | 'LOSS_BIG_MATCH'
  | 'DRAW_FRUSTRATING'
  | 'DERBY_PRESSURE'
  | 'YOUTH_BREAKOUT'
  | 'INJURY_CRISIS'
  | 'TRANSFER_RUMOR'
  | 'UNBEATEN_STREAK'
  | 'VETERAN_BENCHED'
  | 'BOARD_EXPECTATION'
  | 'GENERAL_POST_MATCH';

export interface PressChoiceOption {
  id: 'A' | 'B' | 'C';
  managerQuote: string; // Murni kutipan realistis tanpa tulisan efek/angka dampak
  tone: 'CALM_ANALYTICAL' | 'PASSIONATE_BOLD' | 'PROTECTIVE_TEAM';
  // Variabel internal tersembunyi
  moraleDelta: number;
  boardDelta: number;
  supporterDelta: number;
  mediaHeadlineTemplate: string; // Ditulis oleh media dalam bahasa dunia nyata
  coachTipNote: string; // Ditambahkan ke tips asisten pelatih
}

export interface PressConferenceTemplate {
  id: string;
  situation: PressSituationTag;
  journalistOutlet: string;
  journalistQuestion: string;
  options: [PressChoiceOption, PressChoiceOption, PressChoiceOption];
}

/**
 * 25 TEMPLATE KONFERENSI PERS REALISTIS (TANPA LABEL DAMPAK PADA PILIHAN JAWABAN)
 */
export const PRESS_CONFERENCE_25_TEMPLATES: PressConferenceTemplate[] = [
  {
    id: 'PC_01',
    situation: 'WIN_DOMINANT',
    journalistOutlet: 'Koran Olahraga Nasional',
    journalistQuestion: 'Tim Anda mendominasi penguasaan bola dan mencetak banyak peluang hari ini. Apakah ini standar permainan yang Anda cari?',
    options: [
      {
        id: 'A',
        managerQuote: 'Para pemain menjalankan instruksi perpindahan bola dengan sangat disiplin, tetapi kami masih bisa lebih rapi di sepertiga akhir.',
        tone: 'CALM_ANALYTICAL',
        moraleDelta: 2,
        boardDelta: 2,
        supporterDelta: 1,
        mediaHeadlineTemplate: '"{coach} Tetap Membumi Usai Kemenangan Meyakinkan {club}"',
        coachTipNote: 'Pendekatan tenang menjaga fokus skuad agar tidak cepat berpuas diri.',
      },
      {
        id: 'B',
        managerQuote: 'Ketika intensitas latihan kami diterjemahkan seperti ini di lapangan, sangat sulit bagi lawan mana pun untuk menghentikan kami.',
        tone: 'PASSIONATE_BOLD',
        moraleDelta: 4,
        boardDelta: 1,
        supporterDelta: 3,
        mediaHeadlineTemplate: '"Pernyataan Tegas {coach}: {club} Kirim Sinyal Bahaya ke Pesaing Liga"',
        coachTipNote: 'Kepercayaan diri ruang ganti dan antusiasme suporter melonjak tajam.',
      },
      {
        id: 'C',
        managerQuote: 'Kredit penuh untuk kerja keras seluruh pemain, termasuk mereka yang menunggu giliran dari bangku cadangan.',
        tone: 'PROTECTIVE_TEAM',
        moraleDelta: 3,
        boardDelta: 1,
        supporterDelta: 2,
        mediaHeadlineTemplate: '"{coach} Puji Kebersamaan Skuad {club} di Balik Tiga Poin Penuh"',
        coachTipNote: 'Pemain pelapis merasa dihargai sehingga keharmonisan tim tetap terjaga.',
      },
    ],
  },
  {
    id: 'PC_02',
    situation: 'WIN_LATE_DRAMA',
    journalistOutlet: 'Tribun Stadion',
    journalistQuestion: 'Gol penentu lahir di menit-menit akhir pertandingan. Apakah Anda sempat khawatir kehilangan poin hari ini?',
    options: [
      {
        id: 'A',
        managerQuote: 'Pertandingan berlangsung sampai peluit panjang. Kami terus menekan karena yakin celah itu pasti terbuka di penghujung laga.',
        tone: 'PASSIONATE_BOLD',
        moraleDelta: 4,
        boardDelta: 2,
        supporterDelta: 4,
        mediaHeadlineTemplate: '"Mentalitas Baja {club} Bungkam Keraguan di Menit Akhir"',
        coachTipNote: 'Kemenangan dramatis mengangkat ikatan emosional antara pemain dan tribun.',
      },
      {
        id: 'B',
        managerQuote: 'Kami memang sedikit terburu-buru di babak pertama, namun perubahan posisi di 20 menit terakhir membuat aliran bola lebih hidup.',
        tone: 'CALM_ANALYTICAL',
        moraleDelta: 2,
        boardDelta: 3,
        supporterDelta: 2,
        mediaHeadlineTemplate: '"Penyesuaian Taktik Babak Kedua {coach} Selamatkan Muka {club}"',
        coachTipNote: 'Direksi mengapresiasi ketajaman pembacaan taktik selama pertandingan.',
      },
      {
        id: 'C',
        managerQuote: 'Yang terpenting adalah karakter para pemain yang menolak menyerah meski sempat menemui jalan buntu.',
        tone: 'PROTECTIVE_TEAM',
        moraleDelta: 3,
        boardDelta: 1,
        supporterDelta: 2,
        mediaHeadlineTemplate: '"{coach} Soroti Karakter Pantang Menyerah Skuad {club}"',
        coachTipNote: 'Daya juang skuad pada menit krusial semakin solid.',
      },
    ],
  },
  {
    id: 'PC_03',
    situation: 'LOSS_UPSET',
    journalistOutlet: 'Warta Sepak Bola',
    journalistQuestion: 'Banyak pihak memprediksi tim Anda menang mudah hari ini, namun hasilnya justru mengecewakan. Apa yang salah?',
    options: [
      {
        id: 'A',
        managerQuote: 'Kami kalah dalam duel-duel kedua dan terlalu lambat mengalirkan bola. Saya bertanggung jawab penuh atas hasil ini.',
        tone: 'PROTECTIVE_TEAM',
        moraleDelta: 1,
        boardDelta: -1,
        supporterDelta: 1,
        mediaHeadlineTemplate: '"{coach} Pasang Badan Atas Kekalahan Mengejutkan {club}"',
        coachTipNote: 'Melindungi pemain di depan media mencegah gejolak di ruang ganti.',
      },
      {
        id: 'B',
        managerQuote: 'Jika Anda tampil tanpa urgensi sejak menit pertama di liga seketat ini, lawan mana pun akan menghukum Anda.',
        tone: 'PASSIONATE_BOLD',
        moraleDelta: -2,
        boardDelta: 1,
        supporterDelta: 2,
        mediaHeadlineTemplate: '"Kritik Pedas {coach} Usai {club} Tumbang dari Tim Kuda Hitam"',
        coachTipNote: 'Teguran terbuka memacu reaksi keras pemain pada sesi latihan berikutnya.',
      },
      {
        id: 'C',
        managerQuote: 'Kami menciptakan cukup peluang untuk membalikkan keadaan, tetapi penyelesaian akhir hari ini jauh di bawah standar kami.',
        tone: 'CALM_ANALYTICAL',
        moraleDelta: 0,
        boardDelta: -1,
        supporterDelta: 0,
        mediaHeadlineTemplate: '"Penyelesaian Akhir Jadi Sorotan {coach} Setelah Hasil Minor {club}"',
        coachTipNote: 'Evaluasi objektif menjaga situasi tetap terkendali tanpa menyalahkan individu.',
      },
    ],
  },
  {
    id: 'PC_04',
    situation: 'LOSS_BIG_MATCH',
    journalistOutlet: 'Jurnal Liga Utama',
    journalistQuestion: 'Kekalahan dari pesaing langsung di papan atas tentu terasa pahit. Seberapa besar pengaruhnya terhadap target musim ini?',
    options: [
      {
        id: 'A',
        managerQuote: 'Perjalanan musim masih panjang dan gelar tidak ditentukan dalam satu sore. Kami akan membalasnya di pertemuan berikutnya.',
        tone: 'CALM_ANALYTICAL',
        moraleDelta: 1,
        boardDelta: 0,
        supporterDelta: 1,
        mediaHeadlineTemplate: '"{coach} Minta {club} Tidak Panik Usai Kalah di Duel Papan Atas"',
        coachTipNote: 'Ketenangan manajer meredam kepanikan setelah laga besar.',
      },
      {
        id: 'B',
        managerQuote: 'Detail-detail kecil membedakan kedua tim hari ini. Kami harus lebih dewasa saat menghadapi tekanan laga besar.',
        tone: 'PROTECTIVE_TEAM',
        moraleDelta: 0,
        boardDelta: 1,
        supporterDelta: 0,
        mediaHeadlineTemplate: '"{coach} Soroti Kedewasaan Bermain {club} di Laga Krusial"',
        coachTipNote: 'Direksi menilai analisis Anda realistis terhadap kekuatan lawan.',
      },
      {
        id: 'C',
        managerQuote: 'Saya tidak suka melihat tim ini bermain terlalu hati-hati. Lain kali kami harus tampil jauh lebih berani.',
        tone: 'PASSIONATE_BOLD',
        moraleDelta: -1,
        boardDelta: -1,
        supporterDelta: 2,
        mediaHeadlineTemplate: '"{coach} Tuntut Keberanian Lebih Besar dari Skuad {club}"',
        coachTipNote: 'Suporter menyukai keberanian Anda, meski beberapa pemain merasa tertekan.',
      },
    ],
  },
  {
    id: 'PC_05',
    situation: 'DRAW_FRUSTRATING',
    journalistOutlet: 'Suara Lapangan',
    journalistQuestion: 'Lawan bertahan sangat dalam sepanjang laga dan Anda hanya membawa pulang satu poin. Apakah taktik Anda kurang variasi?',
    options: [
      {
        id: 'A',
        managerQuote: 'Membongkar blok pertahanan sepuluh pemain membutuhkan kesabaran dan lebar lapangan. Kami kurang cepat memindahkan sisi serangan.',
        tone: 'CALM_ANALYTICAL',
        moraleDelta: 1,
        boardDelta: 1,
        supporterDelta: 1,
        mediaHeadlineTemplate: '"{coach} Bedah Kesulitan {club} Membongkar Pertahanan Rapat Lawan"',
        coachTipNote: 'Penjelasan taktis yang jernih diterima baik oleh pengamat dan direksi.',
      },
      {
        id: 'B',
        managerQuote: 'Hanya satu tim yang berniat bermain sepak bola hari ini, dan itu adalah tim kami.',
        tone: 'PASSIONATE_BOLD',
        moraleDelta: 2,
        boardDelta: -1,
        supporterDelta: 2,
        mediaHeadlineTemplate: '"{coach} Sindir Gaya Bertahan Total Lawan Usai {club} Ditahan Imbang"',
        coachTipNote: 'Pemain merasa dibela, namun media menyoroti komentar pedas Anda.',
      },
      {
        id: 'C',
        managerQuote: 'Ketika tidak bisa menang, hal terpenting adalah tidak membiarkan lawan mencuri gol lewat serangan balik.',
        tone: 'PROTECTIVE_TEAM',
        moraleDelta: 1,
        boardDelta: 0,
        supporterDelta: -1,
        mediaHeadlineTemplate: '"Pendekatan Pragmatis {coach} Amankan Satu Poin bagi {club}"',
        coachTipNote: 'Suporter berharap permainan lebih menyerang di laga kandang berikutnya.',
      },
    ],
  },
  {
    id: 'PC_06',
    situation: 'YOUTH_BREAKOUT',
    journalistOutlet: 'Pemandu Bakat & Media',
    journalistQuestion: 'Pemain muda Anda tampil sangat matang hari ini. Apakah ia sudah siap menjadi pilihan reguler di skuad utama?',
    options: [
      {
        id: 'A',
        managerQuote: 'Bakatnya terlihat jelas, tetapi tugas kami adalah melindunginya dari ekspektasi berlebihan agar ia berkembang selangkah demi selangkah.',
        tone: 'CALM_ANALYTICAL',
        moraleDelta: 2,
        boardDelta: 2,
        supporterDelta: 1,
        mediaHeadlineTemplate: '"{coach} Jaga Kaki Bintang Muda {club} Tetap Menginjak Bumi"',
        coachTipNote: 'Perlindungan media membantu pemain muda berkembang tanpa beban mental.',
      },
      {
        id: 'B',
        managerQuote: 'Jika seorang pemain cukup bagus, usianya tidak relevan. Ia mendapatkan tempatnya lewat kerja keras di latihan.',
        tone: 'PASSIONATE_BOLD',
        moraleDelta: 3,
        boardDelta: 3,
        supporterDelta: 3,
        mediaHeadlineTemplate: '"{coach} Buka Pintu Lebar bagi Generasi Muda {club}"',
        coachTipNote: 'Semangat seluruh pemain muda di Tim Cadangan ikut terangkat.',
      },
      {
        id: 'C',
        managerQuote: 'Para pemain senior di ruang ganti sangat membantu proses adaptasinya di lapangan hari ini.',
        tone: 'PROTECTIVE_TEAM',
        moraleDelta: 3,
        boardDelta: 1,
        supporterDelta: 1,
        mediaHeadlineTemplate: '"{coach} Apresiasi Peran Pemain Senior Bimbing Talenta Muda {club}"',
        coachTipNote: 'Keharmonisan antara pemain senior dan muda semakin erat.',
      },
    ],
  },
  {
    id: 'PC_07',
    situation: 'INJURY_CRISIS',
    journalistOutlet: 'Berita Klub',
    journalistQuestion: 'Beberapa pemain utama harus menepi karena cedera. Apakah kondisi ini memaksa Anda mengubah target bulan ini?',
    options: [
      {
        id: 'A',
        managerQuote: 'Kami tidak pernah mencari alasan di balik daftar cedera. Ini saatnya pemain lain melangkah maju dan membuktikan kualitasnya.',
        tone: 'PASSIONATE_BOLD',
        moraleDelta: 3,
        boardDelta: 2,
        supporterDelta: 2,
        mediaHeadlineTemplate: '"{coach} Tolak Jadikan Badai Cedera Alasan Penurunan Performa {club}"',
        coachTipNote: 'Pemain pelapis termotivasi untuk membuktikan diri saat mendapat kesempatan.',
      },
      {
        id: 'B',
        managerQuote: 'Tim medis bekerja siang malam dan kami akan memanggil beberapa pemain dari Tim Cadangan untuk menjaga keseimbangan rotasi.',
        tone: 'CALM_ANALYTICAL',
        moraleDelta: 1,
        boardDelta: 2,
        supporterDelta: 1,
        mediaHeadlineTemplate: '"{coach} Siapkan Promosi Pemain Tim Cadangan Tambal Lubang Skuad {club}"',
        coachTipNote: 'Memanfaatkan kedalaman Tim Cadangan mencegah kelelahan berantai.',
      },
      {
        id: 'C',
        managerQuote: 'Jadwal pertandingan sangat padat, jadi kami harus pintar mengatur intensitas latihan agar tidak ada lagi pemain yang tumbang.',
        tone: 'PROTECTIVE_TEAM',
        moraleDelta: 2,
        boardDelta: 0,
        supporterDelta: 0,
        mediaHeadlineTemplate: '"{coach} Fokus Pemulihan Fisik di Tengah Padatnya Kalender {club}"',
        coachTipNote: 'Pemain mengapresiasi perhatian Anda terhadap kebugaran mereka.',
      },
    ],
  },
  {
    id: 'PC_08',
    situation: 'TRANSFER_RUMOR',
    journalistOutlet: 'Radar Transfer Eropa',
    journalistQuestion: 'Bursa transfer sedang menjadi pembicaraan hangat. Apakah klub berencana mendatangkan wajah baru dalam waktu dekat?',
    options: [
      {
        id: 'A',
        managerQuote: 'Saya sangat puas dengan komposisi skuad saat ini, meski kami selalu memantau peluang jika ada pemain yang benar-benar meningkatkan kualitas tim.',
        tone: 'CALM_ANALYTICAL',
        moraleDelta: 2,
        boardDelta: 2,
        supporterDelta: 1,
        mediaHeadlineTemplate: '"{coach} Tegaskan {club} Hanya Rekrut Pemain yang Tepat Sasaran"',
        coachTipNote: 'Skuad tetap tenang karena tidak merasa posisinya terancam secara membabi buta.',
      },
      {
        id: 'B',
        managerQuote: 'Kami sudah berdiskusi dengan Presiden Klub mengenai kebutuhan spesifik tim untuk menjaga daya saing hingga akhir musim.',
        tone: 'PROTECTIVE_TEAM',
        moraleDelta: 0,
        boardDelta: 1,
        supporterDelta: 3,
        mediaHeadlineTemplate: '"{coach} dan Manajemen {club} Matangkan Rencana Pergerakan Bursa Transfer"',
        coachTipNote: 'Suporter antusias menantikan kejutan di bursa transfer.',
      },
      {
        id: 'C',
        managerQuote: 'Fokus saya sepenuhnya ada pada pemain yang mengenakan seragam ini di latihan besok pagi, bukan spekulasi surat kabar.',
        tone: 'PASSIONATE_BOLD',
        moraleDelta: 3,
        boardDelta: 1,
        supporterDelta: 1,
        mediaHeadlineTemplate: '"{coach} Tutup Rapat Pintu Spekulasi Transfer di Ruang Ganti {club}"',
        coachTipNote: 'Mengalihkan fokus dari rumor menjaga konsentrasi pertandingan.',
      },
    ],
  },
  {
    id: 'PC_09',
    situation: 'UNBEATEN_STREAK',
    journalistOutlet: 'Statistik & Taktik',
    journalistQuestion: 'Tim Anda belum terkalahkan dalam beberapa pekan terakhir. Bagaimana Anda menjaga fokus pemain agar tidak lengah?',
    options: [
      {
        id: 'A',
        managerQuote: 'Rekor tidak memberi Anda keunggulan 1-0 sebelum sepak mula. Setiap pekan selalu dimulai dari nol.',
        tone: 'CALM_ANALYTICAL',
        moraleDelta: 2,
        boardDelta: 2,
        supporterDelta: 1,
        mediaHeadlineTemplate: '"{coach} Ingatkan Skuad {club} Agar Tidak Terlena Rangkaian Hasil Positif"',
        coachTipNote: 'Pesan realistis menjaga kerendahan hati tim di puncak performa.',
      },
      {
        id: 'B',
        managerQuote: 'Konsistensi ini lahir dari rasa lapar para pemain di setiap sesi latihan. Mereka menikmati tanggung jawab besar ini.',
        tone: 'PASSIONATE_BOLD',
        moraleDelta: 3,
        boardDelta: 2,
        supporterDelta: 3,
        mediaHeadlineTemplate: '"Rasa Lapar Kemenangan Jadi Kunci Laju Impresif {club} Bersama {coach}"',
        coachTipNote: 'Momentum positif semakin terasa di stadion maupun ruang ganti.',
      },
      {
        id: 'C',
        managerQuote: 'Dukungan luar biasa dari tribun kandang maupun tandang memberi energi ekstra saat kaki pemain mulai terasa berat.',
        tone: 'PROTECTIVE_TEAM',
        moraleDelta: 2,
        boardDelta: 1,
        supporterDelta: 4,
        mediaHeadlineTemplate: '"{coach} Persembahkan Laju Tak Terkalahkan {club} untuk Para Suporter"',
        coachTipNote: 'Hubungan dengan basis suporter berada di titik sangat harmonis.',
      },
    ],
  },
  {
    id: 'PC_10',
    situation: 'VETERAN_BENCHED',
    journalistOutlet: 'Kolom Ruang Ganti',
    journalistQuestion: 'Beberapa pemain senior berpengalaman tidak masuk susunan inti akhir-akhir ini. Apakah terjadi ketegangan di ruang ganti?',
    options: [
      {
        id: 'A',
        managerQuote: 'Sama sekali tidak. Di klub besar, persaingan sehat adalah hal wajar dan para pemain senior menunjukkan sikap profesional luar biasa.',
        tone: 'PROTECTIVE_TEAM',
        moraleDelta: 2,
        boardDelta: 1,
        supporterDelta: 1,
        mediaHeadlineTemplate: '"{coach} Bantah Isu Keretakan dan Puji Profesionalisme Pemain Senior {club}"',
        coachTipNote: 'Meredam gosip media menjaga ketenangan pemain senior.',
      },
      {
        id: 'B',
        managerQuote: 'Saya memilih susunan pemain berdasarkan kebutuhan taktik dan kondisi kebugaran terkini, bukan berdasarkan nama besar di punggung.',
        tone: 'PASSIONATE_BOLD',
        moraleDelta: 0,
        boardDelta: 2,
        supporterDelta: 2,
        mediaHeadlineTemplate: '"{coach} Tegaskan Pemilihan Skuad {club} Murni Berdasarkan Performa"',
        coachTipNote: 'Standar meritokrasi jelas bagi seluruh pemain di skuad utama maupun cadangan.',
      },
      {
        id: 'C',
        managerQuote: 'Musim ini masih panjang dan pengalaman mereka akan sangat krusial saat jadwal memasuki fase penentuan.',
        tone: 'CALM_ANALYTICAL',
        moraleDelta: 2,
        boardDelta: 1,
        supporterDelta: 1,
        mediaHeadlineTemplate: '"{coach} Pastikan Peran Penting Pemain Berpengalaman di Fase Akhir Musim"',
        coachTipNote: 'Memberi kepastian peran menjaga motivasi pemain veteran.',
      },
    ],
  },
  {
    id: 'PC_11',
    situation: 'DERBY_PRESSURE',
    journalistOutlet: 'Edisi Khusus Derbi',
    journalistQuestion: 'Atmosfer menjelang laga bergengsi ini terasa sangat panas. Pesan apa yang Anda sampaikan kepada skuad sebelum turun ke lapangan?',
    options: [
      {
        id: 'A',
        managerQuote: 'Bermainlah dengan hati yang panas untuk lambang di dada, tetapi tetap gunakan kepala yang dingin dalam mengambil keputusan.',
        tone: 'CALM_ANALYTICAL',
        moraleDelta: 3,
        boardDelta: 2,
        supporterDelta: 3,
        mediaHeadlineTemplate: '"Pesan Kepala Dingin {coach} Jelang Duel Panas {club}"',
        coachTipNote: 'Keseimbangan emosi membantu pemain menghindari kartu yang tidak perlu.',
      },
      {
        id: 'B',
        managerQuote: 'Pertandingan seperti inilah alasan mengapa kita semua mencintai sepak bola. Kami siap bertarung memperebutkan setiap jengkal lapangan.',
        tone: 'PASSIONATE_BOLD',
        moraleDelta: 4,
        boardDelta: 1,
        supporterDelta: 4,
        mediaHeadlineTemplate: '"{coach} Kobarkan Semangat Tempur {club} Menjelang Laga Bergengsi"',
        coachTipNote: 'Antusiasme suporter dan adrenalin pemain berada di puncak.',
      },
      {
        id: 'C',
        managerQuote: 'Kami menghormati kekuatan lawan, namun kami tahu persis bagaimana menyakiti mereka jika mampu menjaga struktur permainan.',
        tone: 'PROTECTIVE_TEAM',
        moraleDelta: 2,
        boardDelta: 2,
        supporterDelta: 1,
        mediaHeadlineTemplate: '"{coach} Siapkan Rencana Taktik Matang untuk Redam Rival {club}"',
        coachTipNote: 'Fokus taktis mencegah tim terpancing permainan emosional lawan.',
      },
    ],
  },
  {
    id: 'PC_12',
    situation: 'BOARD_EXPECTATION',
    journalistOutlet: 'Bisnis & Sepak Bola',
    journalistQuestion: 'Manajemen klub menaruh ekspektasi tinggi pada proyek Anda musim ini. Apakah Anda merasakan tekanan tambahan dari direksi?',
    options: [
      {
        id: 'A',
        managerQuote: 'Tekanan adalah bagian alami dari pekerjaan ini. Saya dan Presiden Klub memiliki visi yang sejalan mengenai arah perkembangan tim.',
        tone: 'CALM_ANALYTICAL',
        moraleDelta: 1,
        boardDelta: 3,
        supporterDelta: 1,
        mediaHeadlineTemplate: '"{coach} Tegaskan Keselarasan Visi dengan Manajemen {club}"',
        coachTipNote: 'Kepercayaan jajaran direksi menguat berkat komunikasi yang konstruktif.',
      },
      {
        id: 'B',
        managerQuote: 'Kami membangun fondasi yang sehat secara finansial maupun taktik agar klub ini kompetitif tidak hanya hari ini, tetapi bertahun-tahun ke depan.',
        tone: 'PROTECTIVE_TEAM',
        moraleDelta: 1,
        boardDelta: 3,
        supporterDelta: 2,
        mediaHeadlineTemplate: '"{coach} Usung Proyek Jangka Panjang Berkelanjutan di {club}"',
        coachTipNote: 'Visi jangka panjang mendapat apresiasi positif dari manajemen.',
      },
      {
        id: 'C',
        managerQuote: 'Saya menuntut diri saya sendiri lebih keras daripada siapa pun di luar sana. Kami siap menjawab ekspektasi itu di atas rumput.',
        tone: 'PASSIONATE_BOLD',
        moraleDelta: 2,
        boardDelta: 2,
        supporterDelta: 3,
        mediaHeadlineTemplate: '"{coach} Sambut Tantangan Besar Manajemen {club} dengan Percaya Diri"',
        coachTipNote: 'Sikap percaya diri mengangkat moral ruang ganti.',
      },
    ],
  },
  {
    id: 'PC_13',
    situation: 'GENERAL_POST_MATCH',
    journalistOutlet: 'Analisis Taktik',
    journalistQuestion: 'Akurasi operan lini tengah Anda sangat menonjol hari ini. Apakah Anda memang menginstruksikan permainan sabar dari bawah?',
    options: [
      {
        id: 'A',
        managerQuote: 'Ya, ketika kami bisa memancing tekanan lawan dan melepaskan operan vertikal tepat waktu, ruang di belakang bek mereka terbuka lebar.',
        tone: 'CALM_ANALYTICAL',
        moraleDelta: 2,
        boardDelta: 2,
        supporterDelta: 1,
        mediaHeadlineTemplate: '"{coach} Ungkap Kunci Dominasi Sirkulasi Bola Lini Tengah {club}"',
        coachTipNote: 'Pemain tengah semakin percaya diri menjalankan skema bangun serangan.',
      },
      {
        id: 'B',
        managerQuote: 'Kualitas teknis para gelandang kami luar biasa, tetapi mereka juga bekerja keras saat kehilangan bola.',
        tone: 'PROTECTIVE_TEAM',
        moraleDelta: 3,
        boardDelta: 1,
        supporterDelta: 2,
        mediaHeadlineTemplate: '"{coach} Soroti Keseimbangan Kerja Keras dan Teknik Gelandang {club}"',
        coachTipNote: 'Keseimbangan bertahan dan menyerang menjaga stabilitas tim.',
      },
      {
        id: 'C',
        managerQuote: 'Menguasai bola saja tidak cukup jika tidak diakhiri dengan ancaman nyata ke kotak penalti lawan.',
        tone: 'PASSIONATE_BOLD',
        moraleDelta: 1,
        boardDelta: 1,
        supporterDelta: 2,
        mediaHeadlineTemplate: '"{coach} Tuntut Efektivitas Lebih Tajam di Sepertiga Akhir Lapangan"',
        coachTipNote: 'Penyerang mendapat dorongan untuk lebih agresif mencari ruang tembak.',
      },
    ],
  },
  {
    id: 'PC_14',
    situation: 'GENERAL_POST_MATCH',
    journalistOutlet: 'Sorotan Lini Belakang',
    journalistQuestion: 'Pertahanan Anda terlihat sangat rapat dan minim memberi ruang tembak. Bagaimana Anda melatih koordinasi kuartet bek?',
    options: [
      {
        id: 'A',
        managerQuote: 'Bertahan adalah tugas sebelas pemain, dimulai dari cara penyerang pertama kami menutup jalur operan lawan.',
        tone: 'CALM_ANALYTICAL',
        moraleDelta: 2,
        boardDelta: 2,
        supporterDelta: 1,
        mediaHeadlineTemplate: '"{coach} Tekankan Prinsip Pertahanan Kolektif di Balik Kokohnya {club}"',
        coachTipNote: 'Organisasi pertahanan tim menjadi lebih kompak.',
      },
      {
        id: 'B',
        managerQuote: 'Kiper dan lini belakang kami berkomunikasi dengan sangat baik hari ini, terutama saat mengantisipasi bola-bola silang.',
        tone: 'PROTECTIVE_TEAM',
        moraleDelta: 3,
        boardDelta: 1,
        supporterDelta: 2,
        mediaHeadlineTemplate: '"Komunikasi Kiper dan Lini Belakang {club} Tuai Pujian {coach}"',
        coachTipNote: 'Kepercayaan diri penjaga gawang dan bek tengah meningkat.',
      },
      {
        id: 'C',
        managerQuote: 'Clean sheet adalah fondasi utama untuk memenangkan trofi di akhir musim.',
        tone: 'PASSIONATE_BOLD',
        moraleDelta: 2,
        boardDelta: 2,
        supporterDelta: 2,
        mediaHeadlineTemplate: '"{coach}: Pertahanan Solid Adalah Fondasi Ambisi Juara {club}"',
        coachTipNote: 'Disiplin bertahan menjadi identitas kuat tim.',
      },
    ],
  },
  {
    id: 'PC_15',
    situation: 'GENERAL_POST_MATCH',
    journalistOutlet: 'Bintang Lapangan',
    journalistQuestion: 'Penyerang Anda kembali mencatatkan namanya di papan skor. Apa yang membuat ketajamannya begitu konsisten?',
    options: [
      {
        id: 'A',
        managerQuote: 'Ia selalu datang paling awal di sesi latihan penyelesaian akhir dan tidak pernah berhenti bergerak mencari ruang.',
        tone: 'PROTECTIVE_TEAM',
        moraleDelta: 3,
        boardDelta: 1,
        supporterDelta: 2,
        mediaHeadlineTemplate: '"Etos Kerja Latihan Jadi Rahasia Ketajaman Ujung Tombak {club}"',
        coachTipNote: 'Pujian terbuka meningkatkan ketajaman penyerang utama.',
      },
      {
        id: 'B',
        managerQuote: 'Gol-gol itu adalah buah dari pelayanan luar biasa rekan-rekannya dari sisi sayap maupun lini tengah.',
        tone: 'CALM_ANALYTICAL',
        moraleDelta: 3,
        boardDelta: 1,
        supporterDelta: 1,
        mediaHeadlineTemplate: '"{coach} Bagikan Kredit Gol {club} untuk Kolektivitas Seluruh Tim"',
        coachTipNote: 'Rekan setim merasa kontribusi umpan mereka diakui.',
      },
      {
        id: 'C',
        managerQuote: 'Ia punya naluri pembunuh di kotak penalti, dan saya yakin jumlah golnya masih akan terus bertambah.',
        tone: 'PASSIONATE_BOLD',
        moraleDelta: 3,
        boardDelta: 2,
        supporterDelta: 3,
        mediaHeadlineTemplate: '"{coach} Yakin Mesin Gol {club} Belum Mencapai Puncak Ketajamannya"',
        coachTipNote: 'Antusiasme suporter terhadap lini serang semakin tinggi.',
      },
    ],
  },
  {
    id: 'PC_16',
    situation: 'GENERAL_POST_MATCH',
    journalistOutlet: 'Catatan Lapangan',
    journalistQuestion: 'Para pemain sayap Anda sangat agresif melakukan dribble melewati lawan hari ini. Apakah itu bagian dari rencana khusus?',
    options: [
      {
        id: 'A',
        managerQuote: 'Kami memang melihat situasi satu lawan satu di sisi sayap sebagai kunci untuk memecah struktur pertahanan lawan.',
        tone: 'CALM_ANALYTICAL',
        moraleDelta: 2,
        boardDelta: 2,
        supporterDelta: 2,
        mediaHeadlineTemplate: '"{coach} Manfaatkan Keunggulan Duel Sayap untuk Bongkar Pertahanan Lawan"',
        coachTipNote: 'Pemain sayap semakin berani melakukan penetrasi.',
      },
      {
        id: 'B',
        managerQuote: 'Sepak bola juga tentang keberanian mengambil risiko dan menghibur penonton yang hadir di stadion.',
        tone: 'PASSIONATE_BOLD',
        moraleDelta: 2,
        boardDelta: 1,
        supporterDelta: 4,
        mediaHeadlineTemplate: '"Gaya Main Atraktif {club} Bikin Stadion Bergemuruh"',
        coachTipNote: 'Suporter sangat menikmati permainan menyerang yang berani.',
      },
      {
        id: 'C',
        managerQuote: 'Keberanian mereka menggiring bola hanya efektif karena bek sayap kami disiplin menjaga keseimbangan di belakang.',
        tone: 'PROTECTIVE_TEAM',
        moraleDelta: 2,
        boardDelta: 1,
        supporterDelta: 1,
        mediaHeadlineTemplate: '"{coach} Soroti Keseimbangan Serangan Sayap dan Transisi Bertahan {club}"',
        coachTipNote: 'Keseimbangan transisi tim terjaga dengan baik.',
      },
    ],
  },
  {
    id: 'PC_17',
    situation: 'GENERAL_POST_MATCH',
    journalistOutlet: 'Kabar Liga',
    journalistQuestion: 'Anda melakukan beberapa perubahan susunan pemain hari ini. Apakah rotasi ini akan terus berlanjut?',
    options: [
      {
        id: 'A',
        managerQuote: 'Dengan jadwal kompetisi yang panjang, kami membutuhkan seluruh 25 pemain di skuad utama berada dalam ritme bertanding terbaik.',
        tone: 'CALM_ANALYTICAL',
        moraleDelta: 3,
        boardDelta: 2,
        supporterDelta: 1,
        mediaHeadlineTemplate: '"{coach} Maksimalkan Kedalaman 25 Pemain Skuad Utama {club}"',
        coachTipNote: 'Rotasi menjaga kesegaran fisik dan moral pemain pelapis.',
      },
      {
        id: 'B',
        managerQuote: 'Tidak ada pemain yang dijamin tempatnya secara otomatis; semua harus membuktikan kelayakan setiap pekan.',
        tone: 'PASSIONATE_BOLD',
        moraleDelta: 1,
        boardDelta: 2,
        supporterDelta: 2,
        mediaHeadlineTemplate: '"{coach} Ciptakan Persaingan Sehat di Setiap Lini {club}"',
        coachTipNote: 'Intensitas latihan meningkat karena persaingan memperebutkan posisi inti.',
      },
      {
        id: 'C',
        managerQuote: 'Kami juga memantau perkembangan pemain di Tim Cadangan yang menunjukkan performa apik setiap pekannya.',
        tone: 'PROTECTIVE_TEAM',
        moraleDelta: 2,
        boardDelta: 2,
        supporterDelta: 1,
        mediaHeadlineTemplate: '"{coach} Buka Jalur Promosi dari Tim Cadangan ke Skuad Utama {club}"',
        coachTipNote: 'Pemain Tim Cadangan termotivasi tampil maksimal di Liga Cadangan.',
      },
    ],
  },
  {
    id: 'PC_18',
    situation: 'GENERAL_POST_MATCH',
    journalistOutlet: 'Suara Tribun Tandang',
    journalistQuestion: 'Bermain di kandang lawan selalu menyulitkan, tetapi tim Anda tampak sangat tenang di bawah tekanan penonton tuan rumah.',
    options: [
      {
        id: 'A',
        managerQuote: 'Ketenangan saat menguasai bola membuat atmosfer stadion lawan justru berbalik menjadi tekanan bagi mereka sendiri.',
        tone: 'CALM_ANALYTICAL',
        moraleDelta: 2,
        boardDelta: 2,
        supporterDelta: 2,
        mediaHeadlineTemplate: '"Ketenangan Skuad {club} Redam Tekanan Publik Tuan Rumah"',
        coachTipNote: 'Mentalitas tandang skuad semakin matang.',
      },
      {
        id: 'B',
        managerQuote: 'Suporter tandang kami terdengar paling nyaring sepanjang 90 menit; merekalah yang memberi kami tenaga tambahan.',
        tone: 'PROTECTIVE_TEAM',
        moraleDelta: 2,
        boardDelta: 1,
        supporterDelta: 4,
        mediaHeadlineTemplate: '"{coach} Sanjung Dukungan Fanatik Suporter Tandang {club}"',
        coachTipNote: 'Dukungan suporter tandang menguat signifikan.',
      },
      {
        id: 'C',
        managerQuote: 'Kami datang ke sini bukan untuk bertahan, melainkan untuk memaksakan cara bermain kami sendiri.',
        tone: 'PASSIONATE_BOLD',
        moraleDelta: 3,
        boardDelta: 2,
        supporterDelta: 3,
        mediaHeadlineTemplate: '"Mentalitas Pemenang {club} Terbukti di Laga Tandang"',
        coachTipNote: 'Kepercayaan diri skuad meningkat saat menghadapi laga tandang berikutnya.',
      },
    ],
  },
  {
    id: 'PC_19',
    situation: 'GENERAL_POST_MATCH',
    journalistOutlet: 'Jurnal Strategi',
    journalistQuestion: 'Pergantian pemain yang Anda lakukan di babak kedua langsung mengubah alur permainan. Bagaimana Anda membaca momen tersebut?',
    options: [
      {
        id: 'A',
        managerQuote: 'Lawan mulai kelelahan menutup ruang antarlini, sehingga memasukkan tenaga segar dengan kecepatan berbeda adalah langkah logis.',
        tone: 'CALM_ANALYTICAL',
        moraleDelta: 2,
        boardDelta: 3,
        supporterDelta: 2,
        mediaHeadlineTemplate: '"Keputusan Pergantian Pemain {coach} Jadi Titik Balik Laga {club}"',
        coachTipNote: 'Direksi dan pengamat mengapresiasi kejelian manajemen laga.',
      },
      {
        id: 'B',
        managerQuote: 'Pemain yang masuk dari bangku cadangan menunjukkan sikap luar biasa—mereka siap mengubah pertandingan kapan pun dipanggil.',
        tone: 'PROTECTIVE_TEAM',
        moraleDelta: 4,
        boardDelta: 1,
        supporterDelta: 2,
        mediaHeadlineTemplate: '"{coach} Puji Kontribusi Instan Pemain Pengganti {club}"',
        coachTipNote: 'Pemain cadangan merasa peran mereka sangat menentukan kemenangan.',
      },
      {
        id: 'C',
        managerQuote: 'Kami memiliki opsi taktik yang beragam di bangku cadangan untuk merespons skenario apa pun.',
        tone: 'PASSIONATE_BOLD',
        moraleDelta: 2,
        boardDelta: 2,
        supporterDelta: 2,
        mediaHeadlineTemplate: '"Kedalaman Skuad {club} Kembali Jadi Pembeda di Babak Kedua"',
        coachTipNote: 'Fleksibilitas taktik menjadi senjata andalan tim.',
      },
    ],
  },
  {
    id: 'PC_20',
    situation: 'GENERAL_POST_MATCH',
    journalistOutlet: 'Evaluasi Pekan Ini',
    journalistQuestion: 'Banyak pelanggaran terjadi di lini tengah dan wasit mengeluarkan beberapa kartu. Bagaimana penilaian Anda terhadap disiplin tim?',
    options: [
      {
        id: 'A',
        managerQuote: 'Kami harus tetap agresif dalam merebut bola, tetapi lebih cerdas membaca waktu tekel agar tidak merugikan tim.',
        tone: 'CALM_ANALYTICAL',
        moraleDelta: 1,
        boardDelta: 2,
        supporterDelta: 1,
        mediaHeadlineTemplate: '"{coach} Ingatkan Skuad {club} Jaga Keseimbangan Agresivitas dan Disiplin"',
        coachTipNote: 'Pengingat disiplin membantu menekan risiko akumulasi kartu.',
      },
      {
        id: 'B',
        managerQuote: 'Sepak bola adalah olahraga kontak fisik. Saya tidak akan meminta pemain saya menarik kaki dari duel yang adil.',
        tone: 'PASSIONATE_BOLD',
        moraleDelta: 3,
        boardDelta: -1,
        supporterDelta: 3,
        mediaHeadlineTemplate: '"{coach} Bela Gaya Main Keras Skuad {club}"',
        coachTipNote: 'Pemain menyukai pembelaan Anda, meski wasit dan direksi mewaspadai kartu.',
      },
      {
        id: 'C',
        managerQuote: 'Tensi pertandingan memang tinggi, namun saya senang para pemain tetap fokus pada permainan hingga akhir.',
        tone: 'PROTECTIVE_TEAM',
        moraleDelta: 2,
        boardDelta: 1,
        supporterDelta: 1,
        mediaHeadlineTemplate: '"{coach} Apresiasi Kendali Emosi Pemain {club} di Laga Keras"',
        coachTipNote: 'Stabilitas emosi ruang ganti tetap terjaga.',
      },
    ],
  },
  {
    id: 'PC_21',
    situation: 'GENERAL_POST_MATCH',
    journalistOutlet: 'Bola Dunia',
    journalistQuestion: 'Bagaimana Anda melihat kekompakan para pemain yang juga membela tim nasional yang sama di skuad Anda?',
    options: [
      {
        id: 'A',
        managerQuote: 'Pemahaman alami yang sudah terbangun di level tim nasional memang membantu aliran kombinasi mereka di lapangan.',
        tone: 'CALM_ANALYTICAL',
        moraleDelta: 2,
        boardDelta: 1,
        supporterDelta: 2,
        mediaHeadlineTemplate: '"{coach} Akui Koneksi Timnas Percepat Harmonisasi Permainan {club}"',
        coachTipNote: 'Koneksi antar-pemain senegara memperhalus transisi umpan.',
      },
      {
        id: 'B',
        managerQuote: 'Begitu mengenakan seragam klub ini, semua pemain berbicara dalam bahasa sepak bola yang sama tanpa memandang paspor.',
        tone: 'PROTECTIVE_TEAM',
        moraleDelta: 3,
        boardDelta: 2,
        supporterDelta: 2,
        mediaHeadlineTemplate: '"{coach} Satukan Beragam Latar Belakang Skuad {club} dalam Satu Identitas"',
        coachTipNote: 'Seluruh pemain dari berbagai negara merasa diterima setara.',
      },
      {
        id: 'C',
        managerQuote: 'Kami selalu mendukung pemain kami tampil membela negaranya karena pengalaman internasional membuat mereka kembali lebih matang.',
        tone: 'PASSIONATE_BOLD',
        moraleDelta: 2,
        boardDelta: 2,
        supporterDelta: 1,
        mediaHeadlineTemplate: '"{coach} Dukung Penuh Kiprah Internasional Para Penggawa {club}"',
        coachTipNote: 'Hubungan baik dengan pemain internasional terjaga positif.',
      },
    ],
  },
  {
    id: 'PC_22',
    situation: 'GENERAL_POST_MATCH',
    journalistOutlet: 'Laporan Tengah Musim',
    journalistQuestion: 'Memasuki fase krusial musim ini, aspek apa yang menjadi prioritas utama Anda di sesi latihan pekan depan?',
    options: [
      {
        id: 'A',
        managerQuote: 'Ketajaman transisi setelah merebut bola dan konsentrasi pada situasi bola mati akan menjadi fokus utama kami.',
        tone: 'CALM_ANALYTICAL',
        moraleDelta: 1,
        boardDelta: 2,
        supporterDelta: 1,
        mediaHeadlineTemplate: '"{coach} Fokuskan Latihan {club} pada Transisi Cepat dan Bola Mati"',
        coachTipNote: 'Persiapan taktik terarah meningkatkan efisiensi latihan.',
      },
      {
        id: 'B',
        managerQuote: 'Pemulihan kebugaran adalah kunci. Kami ingin memastikan setiap pemain kembali bugar seratus persen.',
        tone: 'PROTECTIVE_TEAM',
        moraleDelta: 2,
        boardDelta: 1,
        supporterDelta: 1,
        mediaHeadlineTemplate: '"{coach} Prioritaskan Kesegaran Fisik Skuad {club} Jelang Jadwal Padat"',
        coachTipNote: 'Manajemen beban latihan mengurangi risiko cedera otot.',
      },
      {
        id: 'C',
        managerQuote: 'Kami ingin meningkatkan tempo permainan sejak menit awal agar lawan langsung berada di bawah tekanan.',
        tone: 'PASSIONATE_BOLD',
        moraleDelta: 2,
        boardDelta: 1,
        supporterDelta: 3,
        mediaHeadlineTemplate: '"{coach} Siapkan Permainan Tempo Tinggi untuk Laga Berikutnya"',
        coachTipNote: 'Suporter menantikan permainan agresif sejak peluit awal.',
      },
    ],
  },
  {
    id: 'PC_23',
    situation: 'GENERAL_POST_MATCH',
    journalistOutlet: 'Panggung Kompetisi',
    journalistQuestion: 'Beberapa pengamat menilai tim Anda terlalu bergantung pada satu atau dua pemain kunci. Bagaimana tanggapan Anda?',
    options: [
      {
        id: 'A',
        managerQuote: 'Setiap tim memiliki pemain pembeda, tetapi gol dan peluang lahir karena struktur tim menempatkan mereka di posisi terbaik.',
        tone: 'CALM_ANALYTICAL',
        moraleDelta: 2,
        boardDelta: 2,
        supporterDelta: 1,
        mediaHeadlineTemplate: '"{coach} Bela Struktur Kolektif {club} dari Tudingan Ketergantungan Individu"',
        coachTipNote: 'Penjelasan sistemik menjaga kepercayaan diri seluruh lini.',
      },
      {
        id: 'B',
        managerQuote: 'Lihatlah distribusi gol dan assist kami musim ini—ancaman datang dari berbagai lini, bukan satu orang saja.',
        tone: 'PASSIONATE_BOLD',
        moraleDelta: 3,
        boardDelta: 1,
        supporterDelta: 2,
        mediaHeadlineTemplate: '"{coach} Patahkan Anggapan {club} Hanya Bertumpu pada Satu Bintang"',
        coachTipNote: 'Pemain lini kedua terdorong lebih aktif membantu serangan.',
      },
      {
        id: 'C',
        managerQuote: 'Para pemain bintang kami bekerja sama kerasnya dengan pemain lain dalam bertahan; itulah yang membuat tim ini solid.',
        tone: 'PROTECTIVE_TEAM',
        moraleDelta: 2,
        boardDelta: 1,
        supporterDelta: 1,
        mediaHeadlineTemplate: '"{coach} Soroti Etos Kerja Tanpa Bola Para Pemain Bintang {club}"',
        coachTipNote: 'Solidaritas antara pemain bintang dan pelapis semakin kuat.',
      },
    ],
  },
  {
    id: 'PC_24',
    situation: 'GENERAL_POST_MATCH',
    journalistOutlet: 'Suara Akademi & Cadangan',
    journalistQuestion: 'Tim Cadangan Anda tampil impresif di kompetisi mereka pekan ini. Adakah nama yang berpeluang segera naik ke skuad utama?',
    options: [
      {
        id: 'A',
        managerQuote: 'Saya memantau langsung setiap laporan pertandingan Tim Cadangan. Pintu skuad utama selalu terbuka bagi yang konsisten.',
        tone: 'CALM_ANALYTICAL',
        moraleDelta: 2,
        boardDelta: 2,
        supporterDelta: 2,
        mediaHeadlineTemplate: '"{coach} Pantau Ketat Performa Pemain Tim Cadangan {club}"',
        coachTipNote: 'Pemain di Liga Cadangan termotivasi menjaga konsistensi rating.',
      },
      {
        id: 'B',
        managerQuote: 'Beberapa pemain muda menunjukkan perkembangan pesat dan sudah berlatih bersama tim utama pekan ini.',
        tone: 'PASSIONATE_BOLD',
        moraleDelta: 3,
        boardDelta: 3,
        supporterDelta: 3,
        mediaHeadlineTemplate: '"{coach} Beri Sinyal Promosi bagi Bintang Muda Tim Cadangan {club}"',
        coachTipNote: 'Direksi dan suporter menyambut antusias pembinaan pemain muda.',
      },
      {
        id: 'C',
        managerQuote: 'Liga Cadangan adalah tempat terbaik bagi mereka mengasah mental bertanding sebelum menghadapi tekanan level tertinggi.',
        tone: 'PROTECTIVE_TEAM',
        moraleDelta: 2,
        boardDelta: 1,
        supporterDelta: 1,
        mediaHeadlineTemplate: '"{coach} Nilai Liga Cadangan Jadi Kawah Candradimuka Ideal Pemain Muda"',
        coachTipNote: 'Proses pematangan pemain berjalan bertahap tanpa tekanan berlebih.',
      },
    ],
  },
  {
    id: 'PC_25',
    situation: 'GENERAL_POST_MATCH',
    journalistOutlet: 'Penutup Pekan',
    journalistQuestion: 'Sebagai penutup, apa pesan utama Anda kepada para suporter menjelang rangkaian pertandingan berikutnya?',
    options: [
      {
        id: 'A',
        managerQuote: 'Teruslah berdiri di belakang tim ini. Bersama-sama kita akan melewati setiap tantangan hingga akhir musim.',
        tone: 'PROTECTIVE_TEAM',
        moraleDelta: 2,
        boardDelta: 1,
        supporterDelta: 4,
        mediaHeadlineTemplate: '"{coach} Ajak Suporter {club} Jaga Persatuan Jelang Fase Krusial"',
        coachTipNote: 'Dukungan stadion menjadi modal berharga di laga kandang.',
      },
      {
        id: 'B',
        managerQuote: 'Kami berjanji akan selalu tampil dengan determinasi penuh dan tidak pernah menghemat tenaga di lapangan.',
        tone: 'PASSIONATE_BOLD',
        moraleDelta: 3,
        boardDelta: 2,
        supporterDelta: 3,
        mediaHeadlineTemplate: '"Janji Totalitas {coach} untuk Publik {club}"',
        coachTipNote: 'Komitmen tinggi memicu semangat juang seluruh skuad.',
      },
      {
        id: 'C',
        managerQuote: 'Kami fokus mempersiapkan satu pertandingan demi satu pertandingan dengan kerja keras dan ketenangan.',
        tone: 'CALM_ANALYTICAL',
        moraleDelta: 2,
        boardDelta: 2,
        supporterDelta: 1,
        mediaHeadlineTemplate: '"{coach} Usung Pendekatan Selangkah Demi Selangkah Bersama {club}"',
        coachTipNote: 'Fokus jangka pendek menjaga stabilitas performa mingguan.',
      },
    ],
  },
];

/**
 * 2. PEMILIH TEMPLATE KONFERENSI PERS SESUAI KONTEKS PERTANDINGAN
 */
export function selectContextualPressTemplate(params: {
  goalsFor: number;
  goalsAgainst: number;
  isBigMatchOrDerby: boolean;
  hasYoungStarter: boolean;
  injuredCount: number;
  isTransferWindowOpen: boolean;
  seed: number;
}): PressConferenceTemplate {
  const {
    goalsFor,
    goalsAgainst,
    isBigMatchOrDerby,
    hasYoungStarter,
    injuredCount,
    isTransferWindowOpen,
    seed,
  } = params;

  const preferredTags: PressSituationTag[] = ['GENERAL_POST_MATCH'];

  if (goalsFor - goalsAgainst >= 3) preferredTags.unshift('WIN_DOMINANT');
  else if (goalsFor > goalsAgainst && goalsFor - goalsAgainst === 1)
    preferredTags.unshift('WIN_LATE_DRAMA');
  else if (goalsAgainst - goalsFor >= 2) preferredTags.unshift('LOSS_UPSET');
  else if (goalsFor < goalsAgainst && isBigMatchOrDerby)
    preferredTags.unshift('LOSS_BIG_MATCH');
  else if (goalsFor === goalsAgainst) preferredTags.unshift('DRAW_FRUSTRATING');

  if (isBigMatchOrDerby) preferredTags.unshift('DERBY_PRESSURE');
  if (hasYoungStarter) preferredTags.unshift('YOUTH_BREAKOUT');
  if (injuredCount >= 3) preferredTags.unshift('INJURY_CRISIS');
  if (isTransferWindowOpen) preferredTags.unshift('TRANSFER_RUMOR');

  const topTag = preferredTags[0];
  const matching = PRESS_CONFERENCE_25_TEMPLATES.filter(
    (t) => t.situation === topTag || t.situation === 'GENERAL_POST_MATCH'
  );

  return matching[Math.abs(seed) % matching.length];
}

/**
 * 3. ULASAN MEDIA OTOMATIS UNTUK POTENSI TERSEMBUNYI PEMAIN MUDA
 * (Tanpa pernah membuka angka potensi mentah di antarmuka)
 */
export interface MediaScoutingSpotlight {
  id: string;
  headline: string;
  detail: string;
  playerId: string;
  playerName: string;
  clubName: string;
}

export function generateYouthPotentialMediaSpotlights(params: {
  clubs: ClubEntity[];
  weekLabel: string;
}): MediaScoutingSpotlight[] {
  const { clubs, weekLabel } = params;
  const spotlights: MediaScoutingSpotlight[] = [];

  for (const club of clubs) {
    const allYoungPlayers: DynastyPlayerEntity[] = [
      ...club.roster,
      ...(club.reserveAcademyRoster ?? []),
    ].filter((p) => p.age <= 21);

    for (const youth of allYoungPlayers) {
      const hiddenGap = youth.potential - youth.overall;
      const mainRating = youth.seasonStats?.averageRating ?? 6.5;
      const resRating = youth.reserveStats?.averageRating ?? 6.5;
      const bestRecentRating = Math.max(mainRating, resRating);
      const totalApps =
        (youth.seasonStats?.appearances ?? 0) +
        (youth.reserveStats?.appearances ?? 0);

      // Media menyoroti pemain muda yang punya potensi besar atau tampil menonjol
      if (
        (youth.potential >= 85 && totalApps >= 2) ||
        (hiddenGap >= 14 && bestRecentRating >= 6.9)
      ) {
        const isGenerational = youth.potential >= 87;
        spotlights.push({
          id: `scout_media_${youth.id}_${weekLabel}`,
          playerId: youth.id,
          playerName: youth.name,
          clubName: club.name,
          headline: isGenerational
            ? `Sorotan Pemandu Bakat: ${youth.name} (${youth.age} thn) Disebut Bakat Langka Milik ${club.name}`
            : `Ulasan Media: Kematangan Bermain ${youth.name} (${youth.primaryPosition}) Curi Perhatian Pengamat`,
          detail: isGenerational
            ? `Laporan pemandu bakat independen menilai ${youth.name} memiliki langit-langit perkembangan luar biasa jika terus mendapat menit bermain reguler.`
            : `Penampilan konsisten ${youth.name} (${youth.age} tahun) bersama ${club.name} membuatnya diprediksi segera menjadi pilar penting masa depan.`,
        });
      }
    }
  }

  return spotlights.slice(0, 6);
}
