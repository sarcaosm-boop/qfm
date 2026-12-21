// src/data/autoTips100.ts
// ============================================================================
// 100 AUTO-TIPS FLASH NEWS — RAHASIA SISTEM DALAM BAHASA MANAJER SEPAK BOLA
// ============================================================================

export type AutoTipCategory =
  | 'TAKTIK & FORMASI'
  | 'FISIK & PERGANTIAN'
  | 'MENTAL & CHEMISTRY'
  | 'DNA KLUB & SUPORTER'
  | 'BOLA MATI & MUSIM';

export interface ManagerAutoTip {
  id: string;
  category: AutoTipCategory;
  badge: string;
  text: string;
}

export const MANAGER_AUTO_TIPS_100: ManagerAutoTip[] = [
  // --- 1. TAKTIK & FORMASI (TIP_001 - TIP_025) ---
  {
    id: 'TIP_001',
    category: 'TAKTIK & FORMASI',
    badge: 'INFO TAKTIK',
    text: 'Penguasaan bola di atas 58% tidak lagi menambah peluang gol otomatis—pastikan ada eksekutor tajam di kotak penalti.',
  },
  {
    id: 'TIP_002',
    category: 'TAKTIK & FORMASI',
    badge: 'BEDAH PERTAHANAN',
    text: 'Melawan Park the Bus atau Catenaccio memangkas ketajaman tembakan hingga 22%, kecuali rata-rata visi penyerang Anda di atas 85.',
  },
  {
    id: 'TIP_003',
    category: 'TAKTIK & FORMASI',
    badge: 'KEUNGGULAN FORMASI',
    text: 'Formasi 3 bek seperti 3-5-2 dan 3-6-1 sangat efektif meredam 4-4-2 klasik dengan keunggulan penguasaan jalur tengah.',
  },
  {
    id: 'TIP_004',
    category: 'TAKTIK & FORMASI',
    badge: 'KEUNGGULAN FORMASI',
    text: 'Formasi 4-3-3 unggul menekan 4-4-2 (+5%), tetapi sering kesulitan membongkar rapatnya lima bek milik 5-4-1 (-5%).',
  },
  {
    id: 'TIP_005',
    category: 'TAKTIK & FORMASI',
    badge: 'KEUNGGULAN FORMASI',
    text: 'Gunakan 3-4-3 saat menghadapi lawan berformasi 4-4-2 Diamond atau 4-3-2-1 untuk mengeksploitasi ruang lebar sayap.',
  },
  {
    id: 'TIP_006',
    category: 'TAKTIK & FORMASI',
    badge: 'PERINGATAN ANALIS',
    text: 'Memakai filosofi bermain yang sama terus-menerus membuat pola serangan Anda makin mudah dibaca pelatih lawan tiap pekannya.',
  },
  {
    id: 'TIP_007',
    category: 'TAKTIK & FORMASI',
    badge: 'VARIASI STRATEGI',
    text: 'Mengistirahatkan satu taktik selama 1–2 pekan memulihkan kembali efek kejutan strategi tersebut saat dipakai lagi.',
  },
  {
    id: 'TIP_008',
    category: 'TAKTIK & FORMASI',
    badge: 'SINERGI PELATIH',
    text: 'Pelatih dengan filosofi identik memberi dorongan performa +6%, satu keluarga taktik +2%, tapi filosofi bertolak belakang memotong -7%.',
  },
  {
    id: 'TIP_009',
    category: 'TAKTIK & FORMASI',
    badge: 'FLEKSIBILITAS SKUAD',
    text: 'Menurunkan minimal 2 pemain serbabisa (punya 2+ posisi sekunder) memperlancar transisi menyerang-bertahan secara otomatis.',
  },
  {
    id: 'TIP_010',
    category: 'TAKTIK & FORMASI',
    badge: 'JEBAKAN OFFSIDE',
    text: 'Taktik High-Line Offside memaksa lawan lebih sering terjebak offside, tetapi butuh bek tengah dengan kecepatan lari tinggi.',
  },
  {
    id: 'TIP_011',
    category: 'TAKTIK & FORMASI',
    badge: 'SERANGAN BALIK',
    text: 'Taktik Counter-Attack tidak butuh penguasaan bola tinggi—fokuskan pada penyerang berkecepatan dan penyelesaian akhir tinggi.',
  },
  {
    id: 'TIP_012',
    category: 'TAKTIK & FORMASI',
    badge: 'DOMINASI TENGAH',
    text: 'Overload Midfield sangat ampuh mematikan gaya bermain Wing Play lawan dengan memutus suplai bola ke sisi lapangan.',
  },
  {
    id: 'TIP_013',
    category: 'TAKTIK & FORMASI',
    badge: 'PRESSING TINGGI',
    text: 'Gegenpressing memaksa bek lawan panik dan salah umpan sejak di area pertahanan sendiri, tetapi menguras stamina paling besar.',
  },
  {
    id: 'TIP_014',
    category: 'TAKTIK & FORMASI',
    badge: 'TEMBOK LIMA BEK',
    text: 'Formasi 5-3-2 dan 5-4-1 efektif meredam trisula penyerang 4-3-3 berkat perlindungan ganda di area half-space.',
  },
  {
    id: 'TIP_015',
    category: 'TAKTIK & FORMASI',
    badge: 'UMPAN JAUH',
    text: 'Taktik Long Ball efektif menembus garis pertahanan tinggi lawan, namun akurasinya menurun jika bertanding saat angin kencang.',
  },
  {
    id: 'TIP_016',
    category: 'TAKTIK & FORMASI',
    badge: 'SERANGAN SAYAP',
    text: 'Wing Play memaksimalkan jumlah tendangan sudut dan umpan silang berbahaya bila didukung bek sayap berstamina prima.',
  },
  {
    id: 'TIP_017',
    category: 'TAKTIK & FORMASI',
    badge: 'JANGKAR LINI TENGAH',
    text: 'Formasi 4-1-4-1 sangat kokoh menghadapi 4-2-2-2 dan 4-4-2 karena gelandang jangkar menutup ruang tembak di depan kotak penalti.',
  },
  {
    id: 'TIP_018',
    category: 'TAKTIK & FORMASI',
    badge: 'INDIKATOR POSISI',
    text: 'Pemain dengan indikator posisi kuning terkena penalti performa -6%, sedangkan indikator merah memangkas kontribusinya hingga -15%.',
  },
  {
    id: 'TIP_019',
    category: 'TAKTIK & FORMASI',
    badge: 'POSISI KIPER',
    text: 'Menempatkan pemain non-kiper di bawah mistar atau kiper di posisi outfield langsung memicu penalti performa maksimal (-15%).',
  },
  {
    id: 'TIP_020',
    category: 'TAKTIK & FORMASI',
    badge: 'BATAS AMAN TIM',
    text: 'Meski taktik dan posisi sedang krisis, sistem menjaga batas aman performa tim minimal di angka 78% agar skor tetap realistis.',
  },
  {
    id: 'TIP_021',
    category: 'TAKTIK & FORMASI',
    badge: 'RITME 90 MENIT',
    text: 'Distribusi peluang gol terbagi dalam tiga fase laga: 42% di babak pertama, 30% di menit 46–70, dan 28% di 20 menit terakhir.',
  },
  {
    id: 'TIP_022',
    category: 'TAKTIK & FORMASI',
    badge: 'PERTAHANAN GERENDEL',
    text: 'Catenaccio memberi bobot 34% pada atribut tekel dan penempatan posisi bertahan untuk meredam tim yang agresif menyerang.',
  },
  {
    id: 'TIP_023',
    category: 'TAKTIK & FORMASI',
    badge: 'SEPAK BOLA TOTAL',
    text: 'Total Football menuntut pemain yang merata dalam kemampuan umpan (24%), visi bermain (20%), dan ketahanan fisik (20%).',
  },
  {
    id: 'TIP_024',
    category: 'TAKTIK & FORMASI',
    badge: 'KEUNGGULAN FORMASI',
    text: 'Formasi 3-1-4-2 unggul menghadapi 4-4-2 (+5%) berkat kehadiran satu gelandang bertahan bebas di belakang empat gelandang.',
  },
  {
    id: 'TIP_025',
    category: 'TAKTIK & FORMASI',
    badge: 'PENYEGARAN PARUH MUSIM',
    text: 'Melakukan penyesuaian taktik memasuki paruh kedua musim membantu menghapus catatan analisis lawan terhadap tim Anda.',
  },

  // --- 2. FISIK & PERGANTIAN (TIP_026 - TIP_045) ---
  {
    id: 'TIP_026',
    category: 'FISIK & PERGANTIAN',
    badge: 'KEBUGARAN VETERAN',
    text: 'Skuad dengan rata-rata usia di atas 26,5 tahun akan mengalami penurunan fisik tajam setelah menit ke-70 jika memakai pressing tinggi (>65%).',
  },
  {
    id: 'TIP_027',
    category: 'FISIK & PERGANTIAN',
    badge: 'JENDELA EMAS SUB',
    text: 'Melakukan pergantian pemain di menit 65–75 memulihkan hingga 55% penurunan stamina tim pada 20 menit terakhir.',
  },
  {
    id: 'TIP_028',
    category: 'FISIK & PERGANTIAN',
    badge: 'SUPER-SUB',
    text: 'Pemain pengganti yang masuk mulai menit ke-55 ke atas mendapat dorongan kesegaran fisik (dorongan performa setara +1.2 poin) menghadapi bek yang lelah.',
  },
  {
    id: 'TIP_029',
    category: 'FISIK & PERGANTIAN',
    badge: 'WAKTU PERGANTIAN',
    text: 'Pergantian pemain sebelum turun minum (menit 12–45) tidak memicu bonus kaki segar babak kedua—simpan pergantian taktis untuk menit 65+.',
  },
  {
    id: 'TIP_030',
    category: 'FISIK & PERGANTIAN',
    badge: 'KETENANGAN SENIOR',
    text: 'Skuad berpengalaman (usia rata-rata 28,5+ tahun) dengan tempo terkendali (intensitas ≤72%) mendapat bonus +8% ketajaman gol di menit 71–90+.',
  },
  {
    id: 'TIP_031',
    category: 'FISIK & PERGANTIAN',
    badge: 'MANAJEMEN USIA',
    text: 'Pemain berusia 32 tahun ke atas mengalami penurunan performa lebih cepat di akhir laga saat staminanya turun di bawah 65%.',
  },
  {
    id: 'TIP_032',
    category: 'FISIK & PERGANTIAN',
    badge: 'PASCA-CEDERA BERAT',
    text: 'Pemain yang baru sembuh dari cedera berat butuh 1 pertandingan pemulihan ritme dengan kondisi awal maksimal 80% stamina.',
  },
  {
    id: 'TIP_033',
    category: 'FISIK & PERGANTIAN',
    badge: 'CUACA LEMBAP',
    text: 'Pertandingan dalam cuaca hangat dan lembap menguras stamina pemain 14% lebih cepat dibanding cuaca cerah normal.',
  },
  {
    id: 'TIP_034',
    category: 'FISIK & PERGANTIAN',
    badge: 'JANGAN OVER-ROTASI',
    text: 'Mengganti 5 starter atau lebih sekaligus sambil mengubah taktik akan membekukan kekompakan tim selama satu pekan penuh.',
  },
  {
    id: 'TIP_035',
    category: 'FISIK & PERGANTIAN',
    badge: 'ZONA BAHAYA LELAH',
    text: 'Pemain dengan stamina di bawah 46% di penghujung laga sangat rentan melakukan kesalahan umpan atau pelanggaran ceroboh.',
  },
  {
    id: 'TIP_036',
    category: 'FISIK & PERGANTIAN',
    badge: 'ROTASI PINTAR',
    text: 'Istirahatkan starter yang staminanya di bawah 74% sebelum laga besar agar tim tidak kehabisan bensin di menit 75 ke atas.',
  },
  {
    id: 'TIP_037',
    category: 'FISIK & PERGANTIAN',
    badge: 'LAPANGAN BASAH',
    text: 'Hujan deras membuat bola meluncur lebih cepat: tembakan jarak jauh 7% lebih berbahaya, namun akurasi umpan pendek sedikit menurun.',
  },
  {
    id: 'TIP_038',
    category: 'FISIK & PERGANTIAN',
    badge: 'TIM MEDIS KLUB',
    text: 'Protokol pemulihan tim medis di tengah pekan sesekali mampu memulihkan kebugaran skuad secara mengejutkan.',
  },
  {
    id: 'TIP_039',
    category: 'FISIK & PERGANTIAN',
    badge: 'KESEIMBANGAN ROTASI',
    text: 'Merotasi 2 hingga 3 pemain per pekan adalah cara paling aman menjaga kebugaran tanpa merusak ritme permainan.',
  },
  {
    id: 'TIP_040',
    category: 'FISIK & PERGANTIAN',
    badge: 'PERJALANAN TANDANG',
    text: 'Jadwal tandang jarak jauh di pekan-pekan akhir musim dapat memangkas kesegaran fisik awal tim sebelum kickoff.',
  },
  {
    id: 'TIP_041',
    category: 'FISIK & PERGANTIAN',
    badge: 'KESIAPAN KIPER',
    text: 'Penjaga gawang dengan stamina penuh memiliki refleks penyelamatan lebih konsisten saat menghadapi gempuran bertubi-tubi.',
  },
  {
    id: 'TIP_042',
    category: 'FISIK & PERGANTIAN',
    badge: 'PEMULIHAN MUDA',
    text: 'Pemain berusia 21 tahun ke bawah memulihkan stamina antarpekan lebih cepat dibanding pemain senior.',
  },
  {
    id: 'TIP_043',
    category: 'FISIK & PERGANTIAN',
    badge: 'KEJENUHAN MENTAL',
    text: 'Memaksakan 11 starter yang sama tanpa henti selama 5 pekan berturut-turut dapat memicu kelelahan mental di ruang ganti.',
  },
  {
    id: 'TIP_044',
    category: 'FISIK & PERGANTIAN',
    badge: 'DUA PERGANTIAN KUNCI',
    text: 'Memasukkan 2 pemain segar di rentang menit 66–70 adalah titik paling ideal untuk mengamankan keunggulan di 20 menit akhir.',
  },
  {
    id: 'TIP_045',
    category: 'FISIK & PERGANTIAN',
    badge: 'KONDISI AWAL XI',
    text: 'Stamina setiap starter langsung memengaruhi kekuatan tim di lapangan sejak detik pertama peluit kickoff dibunyikan.',
  },

  // --- 3. MENTAL & CHEMISTRY (TIP_046 - TIP_065) ---
  {
    id: 'TIP_046',
    category: 'MENTAL & CHEMISTRY',
    badge: 'CHEMISTRY DUET',
    text: 'Menurunkan pasangan pemain di lini yang sama (duet bek tengah, poros gelandang, atau sisi sayap) 3 pekan beruntun membuka bonus sinergi duet.',
  },
  {
    id: 'TIP_047',
    category: 'MENTAL & CHEMISTRY',
    badge: 'EFEK DOMINO POSITIF',
    text: 'Saat salah satu dari pasangan duet yang sudah padu mencetak gol atau meraih rating 8.0+, pasangannya ikut mendapat dorongan performa.',
  },
  {
    id: 'TIP_048',
    category: 'MENTAL & CHEMISTRY',
    badge: 'EFEK DOMINO NEGATIF',
    text: 'Jika salah satu dari pasangan duet terkena kartu merah atau blunder, fokus dan ketenangan pasangannya di lini tersebut ikut goyah.',
  },
  {
    id: 'TIP_049',
    category: 'MENTAL & CHEMISTRY',
    badge: 'MENIT KRITIS 78+',
    text: 'Memasuki menit ke-78 ke atas saat skor imbang atau selisih 1 gol, tekanan pertandingan membelah mental pemain secara drastis.',
  },
  {
    id: 'TIP_050',
    category: 'MENTAL & CHEMISTRY',
    badge: 'MENTAL BAJA SENIOR',
    text: 'Di momen kritis menit 78+, kapten berjiwa pemimpin (Leadership ≥80) atau pemain senior bermoral tinggi tampil 15% lebih tajam.',
  },
  {
    id: 'TIP_051',
    category: 'MENTAL & CHEMISTRY',
    badge: 'DEMAM PANGGUNG MUDA',
    text: 'Di momen kritis menit 78+, pemain muda (≤21 tahun) dengan moral di bawah 62 rentan gugup dan membuang peluang emas.',
  },
  {
    id: 'TIP_052',
    category: 'MENTAL & CHEMISTRY',
    badge: 'PENGARUH KAPTEN',
    text: 'Keberadaan Kapten utama di lapangan memangkas peluang blunder rekan setim sebesar 25% dan meredam potensi keributan sebesar 30%.',
  },
  {
    id: 'TIP_053',
    category: 'MENTAL & CHEMISTRY',
    badge: 'WAKIL KAPTEN',
    text: 'Selalu tetapkan Wakil Kapten berjiwa pemimpin agar tim tetap punya komando lapangan saat Kapten utama absen atau diganti.',
  },
  {
    id: 'TIP_054',
    category: 'MENTAL & CHEMISTRY',
    badge: 'IKATAN SKUAD',
    text: 'Kesamaan kebangsaan dan riwayat mantan klub antarpemain di Starting XI secara alami meningkatkan kekompakan tim.',
  },
  {
    id: 'TIP_055',
    category: 'MENTAL & CHEMISTRY',
    badge: 'PENYEBAB BLUNDER',
    text: 'Blunder fatal tidak terjadi acak—hanya muncul jika pemain kelelahan, bermoral rendah, salah posisi, atau tertekan derbi tandang.',
  },
  {
    id: 'TIP_056',
    category: 'MENTAL & CHEMISTRY',
    badge: 'MISI BALAS DENDAM',
    text: 'Kekalahan pada pertemuan sebelumnya menyalakan motivasi balas dendam yang meningkatkan intensitas duel tim pada laga berikutnya.',
  },
  {
    id: 'TIP_057',
    category: 'MENTAL & CHEMISTRY',
    badge: 'BINTANG CADANGAN',
    text: 'Pemain ber-OVR tinggi (≥82) yang terlalu lama dicadangkan saat tim menang beruntun bisa memicu friksi kecil di ruang ganti.',
  },
  {
    id: 'TIP_058',
    category: 'MENTAL & CHEMISTRY',
    badge: 'MORAL SKUAD',
    text: 'Moral rata-rata tim di bawah 50 menurunkan ketenangan penyelesaian akhir dan meningkatkan risiko salah umpan di area berbahaya.',
  },
  {
    id: 'TIP_059',
    category: 'MENTAL & CHEMISTRY',
    badge: 'KEBANGKITAN TIM',
    text: 'Saat tim mengalami 2 kekalahan beruntun, kapten senior berpeluang menggelar pertemuan ruang ganti yang memulihkan moral skuad.',
  },
  {
    id: 'TIP_060',
    category: 'MENTAL & CHEMISTRY',
    badge: 'PROTEKSI WONDERKID',
    text: 'Sorotan media berlebihan pada talenta muda terkadang membuat performanya turun sesaat sebelum kembali matang.',
  },
  {
    id: 'TIP_061',
    category: 'MENTAL & CHEMISTRY',
    badge: 'REKOR TAK TERKALAHKAN',
    text: 'Melewati 5 pertandingan tanpa terkalahkan melambungkan kepercayaan diri dan daya jelajah seluruh pemain di lapangan.',
  },
  {
    id: 'TIP_062',
    category: 'MENTAL & CHEMISTRY',
    badge: 'AURA LEGENDA',
    text: 'Kunjungan legenda klub ke pusat latihan menyuntikkan semangat tambahan bagi skuad yang setia pada filosofi klub.',
  },
  {
    id: 'TIP_063',
    category: 'MENTAL & CHEMISTRY',
    badge: 'SOLIDARITAS KRISIS',
    text: 'Kritik pedas dari pengamat televisi sering memicu mentalitas "kami melawan dunia" yang justru menyatukan ruang ganti.',
  },
  {
    id: 'TIP_064',
    category: 'MENTAL & CHEMISTRY',
    badge: 'PEMBUKTIAN PELAPIS',
    text: 'Pemain cadangan yang jarang tampil sering bermain eksplosif saat dipercaya mengisi posisi pemain inti yang cedera atau diskors.',
  },
  {
    id: 'TIP_065',
    category: 'MENTAL & CHEMISTRY',
    badge: 'REDAM KARTU DERBI',
    text: 'Kapten dengan kepemimpinan tinggi sering mencegah rekan setimnya terpancing provokasi lawan sehingga terhindar dari kartu merah.',
  },

  // --- 4. DNA KLUB & SUPORTER (TIP_066 - TIP_082) ---
  {
    id: 'TIP_066',
    category: 'DNA KLUB & SUPORTER',
    badge: 'KEKUATAN DNA KLUB',
    text: 'Memakai taktik dan formasi yang selaras dengan DNA klub memberi bonus performa +3% di kandang dan memperkuat dukungan tribun.',
  },
  {
    id: 'TIP_067',
    category: 'DNA KLUB & SUPORTER',
    badge: 'BENTURAN FILOSOFI',
    text: 'Memaksakan gaya bermain yang bertentangan dengan DNA klub memangkas kekompakan tim (-4%) dan memicu kegelisahan suporter.',
  },
  {
    id: 'TIP_068',
    category: 'DNA KLUB & SUPORTER',
    badge: 'ENERGI TRIBUN',
    text: 'Fanatisme suporter menyumbang 5% bobot langsung pada kekuatan efektif tim setiap kali bertanding di stadion kandang.',
  },
  {
    id: 'TIP_069',
    category: 'DNA KLUB & SUPORTER',
    badge: 'NAIKKAN FANATISME',
    text: 'Kemenangan di kandang dengan gaya bermain sesuai DNA klub mendongkrak fanatisme suporter hingga +3 poin.',
  },
  {
    id: 'TIP_070',
    category: 'DNA KLUB & SUPORTER',
    badge: 'RISIKO PROTES FANS',
    text: 'Kekalahan di kandang dengan taktik yang melenceng dari DNA klub dapat menggerus fanatisme suporter hingga -4 poin.',
  },
  {
    id: 'TIP_071',
    category: 'DNA KLUB & SUPORTER',
    badge: 'TENSI DERBI',
    text: 'Laga derbi meningkatkan faktor kejutan dan tensi pertandingan secara drastis—tim papan bawah pun bisa menumbangkan raksasa.',
  },
  {
    id: 'TIP_072',
    category: 'DNA KLUB & SUPORTER',
    badge: 'DERBI KETAT',
    text: 'Pada laga derbi dengan kekuatan berimbang (selisih OVR di bawah 3.5), ruang tembak terkunci rapat sehingga skor cenderung tipis.',
  },
  {
    id: 'TIP_073',
    category: 'DNA KLUB & SUPORTER',
    badge: 'TIFO SPEKTAKULER',
    text: 'Koreografi tifo raksasa dari kelompok suporter saat pekan derbi memberi suntikan moral dan kekompakan sebelum kickoff.',
  },
  {
    id: 'TIP_074',
    category: 'DNA KLUB & SUPORTER',
    badge: 'BOCORAN TAKTIK',
    text: 'Jika taktik Anda terlalu lama tidak divariasikan, media lokal bisa membocorkan skema bola mati tim ke publik jelang laga.',
  },
  {
    id: 'TIP_075',
    category: 'DNA KLUB & SUPORTER',
    badge: 'HALL OF FAME',
    text: 'Kemenangan telak dengan selisih 4 gol atau lebih otomatis diabadikan sebagai rekor bersejarah di Hall of Fame klub.',
  },
  {
    id: 'TIP_076',
    category: 'DNA KLUB & SUPORTER',
    badge: 'LEGENDA PERTANDINGAN',
    text: 'Pemain yang mencetak hat-trick atau meraih rating 9.6 ke atas langsung masuk daftar penampilan terbaik di Hall of Fame.',
  },
  {
    id: 'TIP_077',
    category: 'DNA KLUB & SUPORTER',
    badge: 'SOROTAN PAPAN ATAS',
    text: 'Berada di posisi 4 besar mengundang sorotan media nasional yang mendongkrak motivasi skuad dalam perburuan gelar.',
  },
  {
    id: 'TIP_078',
    category: 'DNA KLUB & SUPORTER',
    badge: 'BAHAN BAKAR KRITIK',
    text: 'Komentar meremehkan dari pundit TV sering berubah menjadi motivasi tambahan bagi pemain di ruang ganti.',
  },
  {
    id: 'TIP_079',
    category: 'DNA KLUB & SUPORTER',
    badge: 'DUKUNGAN DIREKSI',
    text: 'Dewan direksi memberikan mosi kepercayaan penuh apabila manajer konsisten menjaga warisan filosofi permainan klub.',
  },
  {
    id: 'TIP_080',
    category: 'DNA KLUB & SUPORTER',
    badge: 'PERANG URAT SYARAF',
    text: 'Psywar kubu rival menjelang laga klasik menaikkan intensitas duel fisik dan pelanggaran sejak menit pertama.',
  },
  {
    id: 'TIP_081',
    category: 'DNA KLUB & SUPORTER',
    badge: 'MAGIS LAGA MALAM',
    text: 'Pertandingan malam hari di bawah lampu sorot stadion yang penuh sesak memperkuat tekanan mental bagi tim tamu.',
  },
  {
    id: 'TIP_082',
    category: 'DNA KLUB & SUPORTER',
    badge: 'SOROTAN MEDIA PEKANAN',
    text: 'Setelah laga usai, portal berita dan linimasa medsos merangkum seluruh kejadian penting dari klub Anda maupun 19 rival liga.',
  },

  // --- 5. BOLA MATI & MUSIM (TIP_083 - TIP_100) ---
  {
    id: 'TIP_083',
    category: 'BOLA MATI & MUSIM',
    badge: 'SENJATA BOLA MATI',
    text: 'Peluang gol bola mati (sepak pojok, tendangan bebas, penalti) dihitung terpisah dari serangan terbuka berdasarkan duel udara.',
  },
  {
    id: 'TIP_084',
    category: 'BOLA MATI & MUSIM',
    badge: 'DOMINASI UDARA',
    text: 'Tim dengan rata-rata kemampuan sundulan (Heading) lebih unggul jauh lebih mematikan saat memaksimalkan sepak pojok.',
  },
  {
    id: 'TIP_085',
    category: 'BOLA MATI & MUSIM',
    badge: 'EKSEKUSI PENALTI',
    text: 'Tendangan penalti menyumbang bobot peluang gol yang sangat tinggi—pastikan penyerang paling tenang berada di lapangan.',
  },
  {
    id: 'TIP_086',
    category: 'BOLA MATI & MUSIM',
    badge: 'DAMPAK KARTU MERAH',
    text: 'Kartu merah langsung memangkas 26% kekuatan tim selama sisa menit pertandingan berikutnya.',
  },
  {
    id: 'TIP_087',
    category: 'BOLA MATI & MUSIM',
    badge: 'WAKTU KARTU MERAH',
    text: 'Kartu merah di menit ke-88 tidak merusak dominasi 88 menit sebelumnya—pengaruhnya dihitung proporsional terhadap sisa waktu.',
  },
  {
    id: 'TIP_088',
    category: 'BOLA MATI & MUSIM',
    badge: 'AKURASI SAVE KIPER',
    text: 'Jumlah penyelamatan kiper selalu sinkron dengan total tembakan tepat sasaran lawan dikurangi gol yang bersarang.',
  },
  {
    id: 'TIP_089',
    category: 'BOLA MATI & MUSIM',
    badge: 'BONUS NIRBOBOL KIPER',
    text: 'Kiper yang mencatatkan clean sheet dengan bermain minimal 60 menit otomatis meraih bonus rating +0.45.',
  },
  {
    id: 'TIP_090',
    category: 'BOLA MATI & MUSIM',
    badge: 'BONUS NIRBOBOL BEK',
    text: 'Bek yang menjaga pertahanan tetap nirbobol minimal 60 menit mendapat dorongan rating +0.40 di akhir pertandingan.',
  },
  {
    id: 'TIP_091',
    category: 'BOLA MATI & MUSIM',
    badge: 'MAN OF THE MATCH',
    text: 'Gol penentu, assist krusial, tekel bersih, dan penyelamatan penting menjadi penentu utama peraih Man of the Match.',
  },
  {
    id: 'TIP_092',
    category: 'BOLA MATI & MUSIM',
    badge: 'SYARAT PENGHARGAAN',
    text: 'Untuk meraih Pemain Terbaik Musim Ini atau Sarung Tangan Emas, pemain wajib tampil minimal di 60% laga (23 dari 38 pekan).',
  },
  {
    id: 'TIP_093',
    category: 'BOLA MATI & MUSIM',
    badge: 'PEMAIN MUDA TERBAIK',
    text: 'Gelar Pemain Muda Terbaik Musim Ini hanya berlaku untuk pemain berusia maksimal 21 tahun dengan minimal 19 penampilan.',
  },
  {
    id: 'TIP_094',
    category: 'BOLA MATI & MUSIM',
    badge: 'SEPATU EMAS & ASSIST',
    text: 'Penghargaan Top Skor dan Raja Assist dihitung murni dari total gol dan assist terbanyak sepanjang 38 pekan kompetisi.',
  },
  {
    id: 'TIP_095',
    category: 'BOLA MATI & MUSIM',
    badge: 'TIE-BREAKER TOP SKOR',
    text: 'Jika dua penyerang mengoleksi jumlah gol sama di akhir musim, pemenang Sepatu Emas ditentukan oleh assist terbanyak lalu efisiensi menit.',
  },
  {
    id: 'TIP_096',
    category: 'BOLA MATI & MUSIM',
    badge: 'BATAS GAJI LIGA',
    text: 'Selama total beban gaji di bawah Batas Gaji Liga (€85M), Anda bebas merekrut pemain bebas transfer baru tanpa batasan pengecualian.',
  },
  {
    id: 'TIP_097',
    category: 'BOLA MATI & MUSIM',
    badge: 'HAK LOYALITAS KLUB',
    text: 'Pemain yang bertahan minimal 2 musim memicu Hak Loyalitas Klub, sehingga klub boleh memperpanjang kontraknya meski sudah melewati Batas Gaji Liga.',
  },
  {
    id: 'TIP_098',
    category: 'BOLA MATI & MUSIM',
    badge: 'REKRUTMEN PEMAIN MUDA',
    text: 'Manfaatkan 40 prospek muda di bursa pemain muda setiap akhir musim untuk mendapat talenta berpotensi tinggi dengan gaji awal yang hemat.',
  },
  {
    id: 'TIP_099',
    category: 'BOLA MATI & MUSIM',
    badge: 'PENGECUALIAN GAJI',
    text: 'Jika ruang gaji habis namun masih di bawah Batas Zona Pajak I (€112M), gunakan Slot Pengecualian Gaji (€7,5M) untuk menambah pemain kunci.',
  },
  {
    id: 'TIP_100',
    category: 'BOLA MATI & MUSIM',
    badge: 'PAJAK KEMEWAHAN GAJI',
    text: 'Menembus garis Pajak Kemewahan Gaji (€100M) memicu denda 1,5x untuk setiap €1M kelebihan di akhir musim—pantau tiket kandang dan hadiah klasemen agar kas tetap sehat.',
  },
];
