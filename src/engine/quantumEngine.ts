// src/engine/quantumEngine.ts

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

export function evaluateRivalryMatchImpact(params: {
  rivalry: ClubRivalryInfo;
  homeAvgOvr: number;
  awayAvgOvr: number;
  homeAvgAggression: number;
  awayAvgAggression: number;
  homeStrategyId: string;
  awayStrategyId: string;
  tightScoreAt60?: boolean;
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
  } = params;

  const ovrDiff = Number(Math.abs(homeAvgOvr - awayAvgOvr).toFixed(2));
  const combinedAvgAggression = Number(
    ((homeAvgAggression + awayAvgAggression) / 2).toFixed(1)
  );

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
    (combinedAvgAggression >= 68 || extremeStyleClash || tightScoreAt60);

  const reasons: string[] = [];
  if (isGrittyDeadlock) {
    reasons.push(
      `selisih kualitas kedua Starting XI sangat tipis (${ovrDiff.toFixed(1)} poin) di laga sarat gengsi`
    );
  }
  if (isHighCardWarzone) {
    if (combinedAvgAggression >= 68) {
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

  const shotVolumeMultiplier = isGrittyDeadlock ? 0.83 : 1.0;

  const foulMultiplier = isHighCardWarzone
    ? Number(
        clamp(
          1.35 +
            (rivalry.intensity === 'HISTORIC_DERBY' ? 0.1 : 0.05) +
            (extremeStyleClash ? 0.05 : 0) +
            (tightScoreAt60 ? 0.05 : 0),
          1.35,
          1.55
        ).toFixed(2)
      )
    : 1.0;

  const yellowCardMultiplier = isHighCardWarzone
    ? Number(
        clamp(
          1.7 +
            (rivalry.intensity === 'HISTORIC_DERBY' ? 0.25 : 0.12) +
            (extremeStyleClash ? 0.15 : 0) +
            (combinedAvgAggression >= 72 ? 0.1 : 0),
          1.7,
          2.2
        ).toFixed(2)
      )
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
    secondYellowChanceBonus: isHighCardWarzone ? 0.22 : 0,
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
  primaryPos: PositionCode;
  secondaryPos: PositionCode | null;
  baseOvr: number;
  ovrProgress?: number;
  form: number;
  morale?: number;
  weeksAtClub?: number;
  stamina: number;
  aggression?: number;
  tmYellowCards?: number;
  tmRedCards?: number;
  tmMatchesPlayed?: number;
  yellowCards: number;
  suspendedWeeks: number;
  injuryWeeks: number;
  seasonApps: number;
  seasonMinutes?: number;
  seasonSubsOn?: number;
  seasonGoals: number;
  seasonAssists: number;
  seasonCleanSheets: number;
  seasonConceded: number;
  seasonSaves: number;
  seasonKeyDuelsWon: number;
  seasonMotmCount: number;
  seasonYellowCards?: number;
  seasonRedCards: number;
  seasonH2hDeltaSum: number;
  seasonRatingSum?: number;
  seasonOvrDelta?: number;
  careerApps?: number;
  careerGoals?: number;
  careerAssists?: number;
  careerCleanSheets?: number;
  careerMotm?: number;
  careerAwards: CareerAwards;
}

export interface Coach {
  id: string;
  name: string;
  nationality: string;
  age: number;
  rating: number;
  preferredFormations: string[];
  preferredTactic: string;
  aggressionRating?: number;
  formationMastery?: Record<string, number>;
  tacticMastery?: Record<string, number>;
  formationUsageCount?: Record<string, number>;
  tacticUsageCount?: Record<string, number>;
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
  selectedFormationIds?: string[]; // Pilihan langsung maksimal 3 formasi (tanpa gacha)
  selectedTacticIds?: string[]; // Pilihan langsung maksimal 2 taktik (tanpa gacha)
  startingXI: Player[];
  bench?: Player[];
  consecutiveStrategyWeeks?: number;
  captainId?: string;
  viceCaptainId?: string;
}

// Validasi pemilihan langsung 3 formasi & 2 taktik tanpa sistem gacha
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
  | 'HARD_TACKLE';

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
    | 'HARD_TACKLE';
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
  yellowCard: boolean;
  redCard: boolean;
  ownGoals: number;
  harmonyScore: number;
  moraleBefore: number;
  moraleAfter: number;
  matchRating: number;
  ovrDelta: number;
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

export interface GoalEvent {
  minute: number;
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
  playerId: string;
  playerName: string;
  teamId: string;
  type: 'YELLOW_CARD' | 'RED_CARD' | 'INJURY';
  injurySource?: 'OPPONENT_FOUL' | 'MATCH_STRAIN';
  causedByTeamId?: string;
  injuryWeeks?: number;
  isSecondYellow?: boolean;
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
  minute: number;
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
    | 'CARD'
    | 'SUBSTITUTION'
    | 'HALFTIME'
    | 'FULLTIME';
  badge: string;
  headline: string;
  commentary: string;
  runningHomeGoals: number;
  runningAwayGoals: number;
  isHighlight: boolean;
}

export interface ThreePhaseMatchBroadcast {
  phase1PreMatch: {
    kicker: string;
    headline: string;
    stadiumAtmosphere: string;
    rivalryStory: string;
    tacticalAndPhilosophyPreview: string;
    keyPlayersSpotlight: string;
  };
  phase2LiveMatch: {
    broadcastTitle: string;
    entries: LiveCommentaryEntry[];
  };
  phase3PostMatch: {
    newspaperKicker: string;
    newspaperHeadline: string;
    subHeadline: string;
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
  staminaDrainApplied: {
    home: number;
    away: number;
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

const POSITION_COMPATIBILITY: Record<PositionCode, PositionCode[]> = {
  GK: ['GK'],
  CB: ['CB', 'CDM', 'LB', 'RB'],
  LB: ['LB', 'CB', 'LW', 'CDM'],
  RB: ['RB', 'CB', 'RW', 'CDM'],
  CDM: ['CDM', 'CM', 'CB'],
  CM: ['CM', 'CDM', 'CAM'],
  CAM: ['CAM', 'CM', 'CF', 'LW', 'RW'],
  LW: ['LW', 'CF', 'CAM', 'ST', 'RW'],
  RW: ['RW', 'CF', 'CAM', 'ST', 'LW'],
  CF: ['CF', 'ST', 'CAM', 'LW', 'RW'],
  ST: ['ST', 'CF', 'LW', 'RW'],
};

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
}): ClubSetup {
  const { club, fullRoster, allFormations, allStrategies, isAiControlled } = params;

  let chosenFormation = club.formation;
  let chosenStrategy = club.strategy;

  if (isAiControlled && allFormations.length > 0 && allStrategies.length > 0) {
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
      const aScore =
        getCoachTacticMastery(club.coach, a.id) +
        (a.idealFormations.includes(chosenFormation.id) ? 8 : 0) -
        (a.id === 'wing_play' && !chosenFormation.hasWingPresence ? 18 : 0) +
        (philProfile.coreTactics.includes(a.id) ? 10 : 0) -
        (philProfile.tabooTactics.includes(a.id) ? 16 : 0);
      const bScore =
        getCoachTacticMastery(club.coach, b.id) +
        (b.idealFormations.includes(chosenFormation.id) ? 8 : 0) -
        (b.id === 'wing_play' && !chosenFormation.hasWingPresence ? 18 : 0) +
        (philProfile.coreTactics.includes(b.id) ? 10 : 0) -
        (philProfile.tabooTactics.includes(b.id) ? 16 : 0);
      return bScore - aScore;
    });
    chosenStrategy = compatibleStrategies[0] ?? club.strategy;
  }

  const eligibleRoster = fullRoster.filter(
    (p) =>
      p.originClubId !== 'academy' &&
      (p.injuryWeeks ?? 0) <= 0 &&
      (p.suspendedWeeks ?? 0) <= 0
  );

  const usedIds = new Set<string>();
  const selectedXI: Player[] = new Array(chosenFormation.slots.length);

  const slotOrder = chosenFormation.slots
    .map((slot, idx) => ({ slot, idx }))
    .sort((a, b) =>
      a.slot.pos === 'GK' ? -1 : b.slot.pos === 'GK' ? 1 : a.idx - b.idx
    );

  for (const { slot, idx } of slotOrder) {
    // Jika gamer memasang starter secara manual (meski staminanya rendah), pertahankan agar sistem pergantian awal laga bekerja
    if (!isAiControlled && club.startingXI[idx]) {
      const preset = eligibleRoster.find((p) => p.id === club.startingXI[idx].id);
      if (preset && !usedIds.has(preset.id)) {
        selectedXI[idx] = preset;
        usedIds.add(preset.id);
        continue;
      }
    }

    const compat = POSITION_COMPATIBILITY[slot.pos] ?? [slot.pos];
    const candidates = eligibleRoster.filter((p) => !usedIds.has(p.id));
    if (candidates.length === 0) continue;

    let bestPlayer = candidates[0];
    let bestScore = -9999;

    for (const p of candidates) {
      let posFit = 0.58;
      if (p.primaryPos === slot.pos) posFit = 1.0;
      else if (p.secondaryPos === slot.pos) posFit = 0.91;
      else if (compat.includes(p.primaryPos)) posFit = 0.78;
      else if (slot.pos === 'GK' || p.primaryPos === 'GK') posFit = 0.25;

      const staminaPenalty = p.stamina < 65 ? (65 - p.stamina) * 0.55 : 0;
      const score =
        p.baseOvr * posFit +
        (p.stamina - 75) * 0.18 -
        staminaPenalty +
        (p.form ?? 0) * 1.4 +
        ((p.morale ?? 68) - 68) * 0.08;

      if (score > bestScore) {
        bestScore = score;
        bestPlayer = p;
      }
    }

    selectedXI[idx] = bestPlayer;
    usedIds.add(bestPlayer.id);
  }

  const finalXI = selectedXI.filter(Boolean);

  const bench = eligibleRoster
    .filter((p) => !usedIds.has(p.id))
    .sort((a, b) => b.baseOvr + b.stamina * 0.15 - (a.baseOvr + a.stamina * 0.15))
    .slice(0, 12);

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
  } else if (player.secondaryPos === assignedPos) {
    harmony += 7;
  } else {
    harmony -= 11;
  }

  harmony += Math.min(10, sameClubCount * 2.5) + Math.min(6, sameNationCount * 1.5);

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
  philosophyEval?: ClubPhilosophyEvaluation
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

  return formation.slots.map((slot, idx) => {
    const player = normalizedXI[idx];
    const assignedPos = slot.pos;

    let positionMultiplier = 0.62;
    if (player.primaryPos === assignedPos) {
      positionMultiplier = 1.0;
    } else if (player.secondaryPos === assignedPos) {
      positionMultiplier = 0.9;
    }

    const staminaNorm = clamp(player.stamina, 0, 100) / 100;
    const staminaMultiplier = 0.52 + 0.48 * Math.pow(staminaNorm, 1.15);

    let sameClubCount = 0;
    let sameNationCount = 0;
    for (let j = 0; j < 11; j++) {
      if (j === idx) continue;
      const teammate = normalizedXI[j];
      if (
        player.originClubId !== 'academy' &&
        teammate.originClubId === player.originClubId
      ) {
        sameClubCount++;
      }
      if (
        player.nationality !== 'Local' &&
        teammate.nationality === player.nationality
      ) {
        sameNationCount++;
      }
    }

    const clubSynergy = Math.min(6, sameClubCount * 2);
    const nationSynergy = Math.min(3, sameNationCount * 1);
    const synergyBonus = clubSynergy + nationSynergy;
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
    const harmonyScore = Math.round(
      clamp(baseHarmonyScore + (philosophyEval?.harmonyMod ?? 0), 22, 98)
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

    const effectiveOvr =
      player.baseOvr * positionMultiplier * staminaMultiplier +
      synergyBonus * 0.5 +
      formBonus +
      leadershipOvrBoost +
      harmonyOvrMod +
      moraleOvrMod +
      supporterOvrMod +
      (philosophyEval?.ovrMod ?? 0);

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
    };
  });
}

export function evaluateTacticalTriangle(
  coach: Coach,
  formation: Formation,
  strategy: Strategy,
  quantumMatrix: QuantumMatrix,
  philosophyEval?: ClubPhilosophyEvaluation
): {
  effectiveCoachRating: number;
  coachMultiplier: number;
  phaseShiftRad: number;
  formationMastery: number;
  tacticMastery: number;
} {
  const fMastery = getCoachFormationMastery(coach, formation.id);
  const tMastery = getCoachTacticMastery(coach, strategy.id);
  const avgMastery = (fMastery + tMastery) / 2;

  const coachMultiplier = clamp(0.68 + (avgMastery / 100) * 0.36, 0.75, 1.04);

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

  return {
    effectiveCoachRating: coach.rating * coachMultiplier,
    coachMultiplier,
    phaseShiftRad: coachPhaseShift + harmonyShift + (philosophyEval?.phaseShiftMod ?? 0),
    formationMastery: fMastery,
    tacticMastery: tMastery,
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

  const pool = roleFiltered.length > 0 ? roleFiltered : available;
  const compatList = POSITION_COMPATIBILITY[targetPos] ?? [targetPos];

  let bestPlayer = pool[0];
  let bestScore = -999;

  for (const p of pool) {
    let posFit = 0.55;
    if (p.primaryPos === targetPos) posFit = 1.0;
    else if (p.secondaryPos === targetPos) posFit = 0.92;
    else if (compatList.includes(p.primaryPos)) posFit = 0.8;

    const score =
      p.baseOvr * posFit +
      (p.stamina - 70) * 0.28 +
      (p.form ?? 0) * 1.5 +
      ((p.morale ?? 68) - 68) * 0.1;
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
  const stamMult =
    0.52 + 0.48 * Math.pow(clamp(replacement.stamina, 0, 100) / 100, 1.15);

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
        s.player.stamina <= 68 &&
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
      70
    );
    if (!replacement) continue;

    const st = tiredStarter.player.stamina;
    let minRange = 35;
    let maxRange = 45;
    if (st < 52) {
      minRange = 12;
      maxRange = 22;
    } else if (st <= 61) {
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
      const projectedStaminaAt60 = s.player.stamina - club.strategy.staminaDrain * 0.65;
      const hasYellow = teamEvents.some(
        (e) => e.playerId === s.player.id && e.type === 'YELLOW_CARD'
      );
      const fatigueNeed =
        (projectedStaminaAt60 < 68 ? (68 - projectedStaminaAt60) * 1.4 : 0) +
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
      candidate.projectedStaminaAt60 < 68 ? 'FATIGUE' : 'TACTICAL';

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

function getActiveSlotsAtMinute(
  participants: EvaluatedPlayerSlot[],
  minute: number
): EvaluatedPlayerSlot[] {
  const active = participants.filter(
    (s) => s.enteredMinute <= minute && minute <= s.exitedMinute
  );
  return active.length > 0 ? active : participants.slice(0, 11);
}

export function selectQuantumGoalScorer(
  activeXI: EvaluatedPlayerSlot[],
  fermiTemp: number,
  minute = 45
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
    return fermiOccupancy * roleMult;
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
    scoreContext = `memecah kebuntuan dan membawa ${scoringClub.shortName} unggul ${scoreAfterGoal}`;
  } else if (teamNew === oppNew) {
    scoreContext = `menyamakan kedudukan menjadi ${scoreAfterGoal}`;
  } else if (teamPrev === oppPrev && teamNew > oppNew) {
    scoreContext = `membalikkan keadaan dan membawa ${scoringClub.shortName} memimpin ${scoreAfterGoal}`;
  } else if (teamNew - oppNew >= 2) {
    scoreContext = `memperlebar jarak keunggulan ${scoringClub.shortName} menjadi ${scoreAfterGoal}`;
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
        `${timeTag} Salah komunikasi di kotak penalti membuat sundulan antisipasi ${scorerName} meluncur masuk ke gawang ${defendingClub.shortName}, gol bunuh diri yang ${scoreContext}.`,
      ]),
    };
  }

  if (isPenalty) {
    const foulerName = concedingDefenderSlot?.player.name;
    const foulDetail =
      foulerName && assistName
        ? `Wasit menunjuk titik putih setelah ${foulerName} melanggar ${assistName} di kotak terlarang.`
        : foulerName
        ? `Pelanggaran keras ${foulerName} di area terlarang berbuah hadiah penalti bagi ${scoringClub.shortName}.`
        : `Wasit menghadiahi penalti setelah bek ${defendingClub.shortName} menjatuhkan penyerang lawan.`;

    return {
      goalType: 'PENALTY',
      goalTypeLabel: 'Penalti',
      assistType: assistName ? `Dilanggar (${assistName})` : 'Eksekusi Titik Putih',
      narrative: pickRandom([
        `${timeTag} ${foulDetail} ${scorerName}${subTag} maju sebagai eksekutor dan mengarahkan bola dengan tenang ke pojok gawang, ${scoreContext}.`,
        `${timeTag} ${foulDetail} Sepakan penalti keras ${scorerName}${subTag} gagal dibaca kiper ${defendingClub.shortName} dan ${scoreContext}.`,
      ]),
    };
  }

  if (isQuantumTunneling) {
    return {
      goalType: 'LONG_RANGE_SCREAMER',
      goalTypeLabel: 'Tembakan Jarak Jauh',
      assistType: assistName ? `Sodoran ${assistName}` : 'Spekulasi Jarak Jauh',
      narrative: pickRandom([
        `${timeTag} Spekulasi spektakuler! Dari luar kotak penalti, ${scorerName}${subTag}${assistName ? ` menerima sodoran ${assistName} lalu` : ''} melepaskan tembakan roket jarak jauh yang menghujam sudut atas gawang ${defendingClub.shortName}, ${scoreContext}.`,
        `${timeTag} Gol kejutan dari jarak 25 meter! Tembakan keras ${scorerName}${subTag} membelah padatnya pertahanan ${defendingClub.shortName} dan ${scoreContext}.`,
      ]),
    };
  }

  if (['CB', 'LB', 'RB'].includes(scorerSlot.assignedPos)) {
    return {
      goalType: 'SET_PIECE_SCRAMBLE',
      goalTypeLabel: 'Bola Mati',
      assistType: assistName ? `Sepak Pojok ${assistName}` : 'Umpan Bola Mati',
      narrative: pickRandom([
        `${timeTag} Skema sepak pojok berjalan sempurna! ${assistName ? `Umpan lambung terukur ${assistName}` : 'Bola mati ke tiang jauh'} disambut tandukan bertenaga ${scorerName}${subTag} yang ${scoreContext}.`,
        `${timeTag} Memenangi duel udara di tengah kemelut depan gawang ${defendingClub.shortName}, ${scorerName}${subTag} menyambar bola mati dan ${scoreContext}.`,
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

  if (!assistSlot && isWingerOrCam && scorerSlot.effectiveOvr >= 80 && rollTech < 0.16) {
    return {
      goalType: 'FREE_KICK_DIRECT',
      goalTypeLabel: 'Tendangan Bebas',
      assistType: 'Bola Mati Langsung',
      narrative: pickRandom([
        `${timeTag} Eksekusi tendangan bebas kelas dunia! ${scorerName}${subTag} melepaskan sepakan melengkung melewati pagar betis ${defendingClub.shortName} yang bersarang mulus di pojok gawang, ${scoreContext}.`,
        `${timeTag} Dari jarak ideal di depan kotak penalti, tendangan bebas terukur ${scorerName}${subTag} tak mampu dijangkau kiper ${defendingClub.shortName} dan ${scoreContext}.`,
      ]),
    };
  }

  if (isHighFormDribbler && rollTech < 0.28) {
    return {
      goalType: 'SOLO_DRIBBLE',
      goalTypeLabel: 'Aksi Dribble Individu',
      assistType: assistName ? `Umpan Awal ${assistName}` : 'Aksi Individu',
      narrative: pickRandom([
        `${timeTag} Aksi individu memukau! ${scorerName}${subTag}${assistName ? ` menerima bola dari ${assistName},` : ''} melewati dua kawalan bek ${defendingClub.shortName} lewat gerakan tipu lincah sebelum menaklukkan kiper dari jarak dekat, ${scoreContext}.`,
        `${timeTag} Tusukan solo dari ${scorerName}${subTag} mengobrak-abrik pertahanan ${defendingClub.shortName}! Setelah mengecoh bek terakhir, ia menceploskan bola dengan dingin dan ${scoreContext}.`,
      ]),
    };
  }

  if (fromFlank && rollTech < 0.56) {
    return {
      goalType: 'HEADER',
      goalTypeLabel: 'Heading / Sundulan',
      assistType: assistName ? `Umpan Silang ${assistName}` : 'Umpan Lambung Sayap',
      narrative: pickRandom([
        `${timeTag} Umpan silang memanjakan dari sisi sayap! ${assistName ? `${assistName} mengirim bola lambung akurat yang` : 'Bola kiriman ke jantung pertahanan'} disambut sundulan tajam ${scorerName}${subTag} ke tiang jauh, ${scoreContext}.`,
        `${timeTag} Melompat paling tinggi di kotak penalti ${defendingClub.shortName}, ${scorerName}${subTag} menanduk umpan silang${assistName ? ` ${assistName}` : ''} dengan akurat dan ${scoreContext}.`,
      ]),
    };
  }

  if (fromFlank && assistSlot && rollTech >= 0.56 && rollTech < 0.8) {
    return {
      goalType: 'TAP_IN_CUTBACK',
      goalTypeLabel: 'Cutback Tap-In',
      assistType: `Umpan Tarik ${assistName}`,
      narrative: pickRandom([
        `${timeTag} Penetrasi hingga garis akhir! ${assistName} mengirim umpan tarik (cutback) mendatar yang disontek mudah oleh ${scorerName}${subTag} di depan gawang kosong, ${scoreContext}.`,
        `${timeTag} Kombinasi sayap cepat dibongkar lewat umpan mendatar ${assistName} kepada ${scorerName}${subTag} yang berdiri bebas untuk melakukan tap-in klinis, ${scoreContext}.`,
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
        `${timeTag} Transisi serangan balik secepat kilat! ${assistName ? `Umpan terobosan jauh ${assistName} membelah garis tinggi ${defendingClub.shortName}, membuat ${scorerName}${subTag}` : `${scorerName}${subTag} berlari sendirian menembus ruang kosong dan`} menaklukkan kiper dalam duel satu lawan satu, ${scoreContext}.`,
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
        `${timeTag} Penyelesaian akrobatik! Menyambut bola pantul di kotak penalti${assistName ? ` kiriman ${assistName}` : ''}, ${scorerName}${subTag} melepaskan tendangan voli first-time yang menghujam jala ${defendingClub.shortName}, ${scoreContext}.`,
        `${timeTag} Tanpa mengontrol bola lebih dulu, ${scorerName}${subTag} menyambar umpan${assistName ? ` ${assistName}` : ''} dengan sepakan voli keras yang ${scoreContext}.`,
      ]),
    };
  }

  return {
    goalType: 'PLACING_FINESSE',
    goalTypeLabel: 'Tembakan Placing',
    assistType: assistName ? `Umpan Terobosan ${assistName}` : 'Ruang Tembak Kotak Penalti',
    narrative: pickRandom([
      `${timeTag} Penyelesaian penuh perhitungan! ${assistName ? `Menerima umpan matang ${assistName} di tepi kotak penalti,` : 'Menemukan ruang tembak ideal,'} ${scorerName}${subTag} melepaskan tembakan placing melengkung ke tiang jauh yang tak terjangkau kiper ${defendingClub.shortName}, ${scoreContext}.`,
      `${timeTag} Aliran bola rapi ${scoringClub.shortName} diakhiri dengan sepakan placing mendatar nan terarah dari ${scorerName}${subTag}${assistName ? ` hasil kerja sama dengan ${assistName}` : ''}, ${scoreContext}.`,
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
  } = params;

  const p = slot.player;
  if (p.originClubId === 'academy' || minutesPlayed < 15) return 0;

  const minuteFactor = clamp(minutesPlayed / 90, 0.2, 1.0);
  const ratingDiff = slot.matchRating - 6.0;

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
      const saveContribution = Math.min(3.0, gkSaves * 0.38);
      const concededPenalty = teamGoalsAgainst * 0.48;
      const cleanSheetBonus =
        teamGoalsAgainst === 0 ? (gkSaves >= 2 ? 0.65 : 0.25) : 0;
      rating +=
        saveContribution -
        concededPenalty +
        cleanSheetBonus +
        harmonyRatingMod +
        moraleRatingMod +
        (teamWon ? 0.22 : teamDrew ? 0.05 : -0.1);
    } else if (['CB', 'LB', 'RB'].includes(slot.assignedPos)) {
      const duelMod = clamp(slot.h2hDelta * 0.085, -0.95, 0.9) * timeWeight;
      const cleanSheetMod =
        (teamGoalsAgainst === 0 ? 0.55 : -teamGoalsAgainst * 0.22) * timeWeight;
      rating +=
        duelMod +
        cleanSheetMod +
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
      rating +=
        duelMod +
        controlMod +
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
  }
): DisciplineInjuryEvent[] {
  const events: DisciplineInjuryEvent[] = [];
  const temp = strategy.quantumParams.fermiTemp;
  const leaderDisciplineDamping = 1 - leadership.leadershipLevel * 0.16;

  const oppAggroExcess = (opponentAggression.overallAggression - 55) / 45;
  const ownAggroFactor = ownAggression.overallAggression / 55;
  const yellowMult = rivalryMod?.yellowCardMultiplier ?? 1.0;
  const isWarzone = Boolean(rivalryMod?.isHighCardWarzone);
  const secondYellowBonus = rivalryMod?.secondYellowChanceBonus ?? 0;

  for (const slot of evaluatedXI) {
    const p = slot.player;
    if (p.originClubId === 'academy') continue;

    const fatigue = 100 - clamp(p.stamina, 0, 100);
    const duelPressure = slot.h2hDelta < -2 ? Math.abs(slot.h2hDelta) * 0.7 : 0;

    const isExposedOutfield = slot.assignedPos !== 'GK';
    const tackleContactRisk = isExposedOutfield
      ? Math.max(
          0.004,
          0.013 + oppAggroExcess * 0.018 + (isWarzone ? 0.008 : 0)
        )
      : 0.003;
    const muscleFatigueRisk =
      (1 / (safeExp((66 - (fatigue + duelPressure)) / (temp * 6)) + 1)) * 0.065;

    const totalInjuryProb = clamp(
      tackleContactRisk + muscleFatigueRisk,
      0.01,
      0.13
    );

    if (Math.random() < totalInjuryProb) {
      const weeks = Math.floor(Math.random() * 2) + 1;
      const minute = Math.floor(Math.random() * 78) + 8;
      const causedByFoul =
        isExposedOutfield &&
        Math.random() < tackleContactRisk / Math.max(0.001, totalInjuryProb);

      events.push({
        minute,
        playerId: p.id,
        playerName: p.name,
        teamId,
        type: 'INJURY',
        injurySource: causedByFoul ? 'OPPONENT_FOUL' : 'MATCH_STRAIN',
        causedByTeamId: causedByFoul ? opponentClubId : undefined,
        injuryWeeks: weeks,
        suspendedNextWeek: false,
      });
    }

    const aggroBoost =
      (slot.aggressionFactor - 1.0) * 22 +
      (ownAggression.overallAggression - 55) * 0.45;
    const aggroEnergy =
      68 - (fatigue * 0.3 + duelPressure * 0.8 + (temp - 1) * 12 + aggroBoost);
    const cardOccupancy = 1 / (safeExp(aggroEnergy / 12) + 1);

    const warzoneBaseCardBonus = isWarzone && isExposedOutfield ? 0.17 * slot.aggressionFactor : 0;
    const cardTriggerProb = clamp(
      cardOccupancy *
        0.2 *
        slot.aggressionFactor *
        Math.pow(ownAggroFactor, 0.65) *
        yellowMult +
        warzoneBaseCardBonus,
      0,
      0.55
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
        events.push({
          minute,
          playerId: p.id,
          playerName: p.name,
          teamId,
          type: 'RED_CARD',
          isSecondYellow: false,
          suspendedNextWeek: true,
        });
      } else {
        const willSuspend = (p.yellowCards + 1) % 5 === 0;
        events.push({
          minute,
          playerId: p.id,
          playerName: p.name,
          teamId,
          type: 'YELLOW_CARD',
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
          events.push({
            minute: secondMin,
            playerId: p.id,
            playerName: p.name,
            teamId,
            type: 'RED_CARD',
            isSecondYellow: true,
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
  recoveryMap: Record<string, number>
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

  for (const slot of participants) {
    const p = slot.player;
    if (p.originClubId === 'academy') continue;

    const minutesPlayed = Math.max(1, slot.exitedMinute - slot.enteredMinute);
    const minuteFraction = clamp(minutesPlayed / 90, 0.1, 1.0);

    const baseMatchExertion = 10.5 + strategy.staminaDrain * 0.48;
    const roleLoad = posExertionMod[slot.assignedPos] ?? 1.0;
    const ageFatigueFactor =
      p.age >= 33 ? 1.24 : p.age >= 30 ? 1.12 : p.age <= 22 ? 0.92 : 1.0;
    const duelExtraDrain =
      slot.h2hDelta < -2.5 ? clamp(Math.abs(slot.h2hDelta) * 0.35, 0, 3.5) : 0;

    const matchExertion =
      (baseMatchExertion * roleLoad * ageFatigueFactor + duelExtraDrain) *
        minuteFraction +
      sampleGaussian(0.8);

    const weeklyRecoveryWhilePlaying =
      p.age >= 32 ? 7.5 : p.age <= 23 ? 10.5 : 9.0;

    const netDelta = Math.round(
      clamp(matchExertion - weeklyRecoveryWhilePlaying, -6, 16)
    );

    lossMap[p.id] = netDelta;
    recoveryMap[p.id] = netDelta < 0 ? Math.abs(netDelta) : 0;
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
  } = params;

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
    oppCoachMult: number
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

    const shotMult = rivalryImpact?.shotVolumeMultiplier ?? 1.0;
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

    const strikerAccuracyProb = clamp(
      0.32 +
        (avgAttOvr - avgOppDefOvr) * 0.0055 +
        (avgAttStamina - 75) * 0.0015 +
        (avgHarmony - 65) * 0.002 +
        (avgMorale - 68) * 0.0014 +
        avgAttForm * 0.012,
      0.16,
      0.55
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
      awayCoachMultiplier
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
      homeCoachMultiplier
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

  // 1. GREAT_SAVE from actual shotsOnTarget - regularGoals (GK saves)
  const totalGreatSavesNeeded =
    (homeGkSaves >= 2 ? (homeGkSaves >= 5 ? 2 : 1) : 0) +
    (awayGkSaves >= 2 ? (awayGkSaves >= 5 ? 2 : 1) : 0);

  const pushSave = (
    defClub: ClubSetup,
    gk: EvaluatedPlayerSlot | undefined,
    attPool: EvaluatedPlayerSlot[]
  ) => {
    const shooter = pickPlayer(attPool, 'penyerang lawan');
    const gkName = gk?.player.name ?? `Kiper ${defClub.shortName}`;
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
      title: `${minute}' Penyelamatan Refleks (${defClub.shortName})`,
      narrative: pickRandom([
        `Menit ${minute}': Penyelamatan refleks luar biasa dari ${gkName} (${defClub.shortName})! Ia terbang menepis sepakan pojok atas ${shooter.player.name} yang tampak nyaris masuk.`,
        `Menit ${minute}': ${gkName} menjadi tembok bagi ${defClub.shortName} setelah mementahkan tembakan jarak dekat ${shooter.player.name} lewat refleks kaki gemilang.`,
        `Menit ${minute}': Aksi heroik ${gkName} (${defClub.shortName})! Bola melengkung ${shooter.player.name} berhasil ditepis tipis ke luar lapangan.`,
      ]),
    });
  };

  if (homeGkSaves >= 2) pushSave(home, homeGk, awayAtt);
  if (homeGkSaves >= 5) pushSave(home, homeGk, awayAtt);
  if (awayGkSaves >= 2) pushSave(away, awayGk, homeAtt);
  if (awayGkSaves >= 5) pushSave(away, awayGk, homeAtt);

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
      title: `${minute}' Peluang Emas Gagal (${attClub.shortName})`,
      narrative: pickRandom([
        `Menit ${minute}': Peluang emas terbuang! ${missPlayer.player.name} (${attClub.shortName}) tinggal berhadapan satu lawan satu dengan ${gkName}, namun sepakannya melebar tipis di sisi gawang.`,
        `Menit ${minute}': Sundulan bebas ${missPlayer.player.name} (${attClub.shortName}) tepat di muka gawang justru melambung tipis di atas mistar—momen yang membuat bangku cadangan memegang kepala.`,
        `Menit ${minute}': Umpan tarik matang ke jantung pertahanan gagal disambut sempurna oleh ${missPlayer.player.name} (${attClub.shortName}) saat gawang sudah terbuka.`,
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
      title: `${minute}' Menghantam Tiang (${club.shortName})`,
      narrative: pickRandom([
        `Menit ${minute}': NYARIS! Tembakan keras ${shooter.player.name} (${club.shortName}) menghantam mistar gawang dengan dentuman keras sebelum memantul keluar lapangan.`,
        `Menit ${minute}': Dewi fortuna belum berpihak kepada ${club.shortName}—sepakan mendatar ${shooter.player.name} hanya membentur tiang gawang bagian dalam!`,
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
      title: `${minute}' Tekel Keras (${defClub.shortName})`,
      narrative: pickRandom([
        `Menit ${minute}': Tekel keras ${tackler.player.name} (${defClub.shortName}) memutus serangan balik cepat ${victim.player.name} (${oppClub.shortName}) dan langsung memicu ketegangan antarpemain.`,
        `Menit ${minute}': Duel panas di area krusial! ${tackler.player.name} (${defClub.shortName}) menjatuhkan ${victim.player.name} (${oppClub.shortName}) dengan sapuan agresif yang memaksa wasit memberi peringatan keras.`,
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
        title: `${minute}' Tekel Taktis (${home.shortName})`,
        narrative: `Menit ${minute}': Pelanggaran taktis ${tackler.player.name} (${home.shortName}) menghentikan laju ${victim.player.name} (${away.shortName}) di lini tengah.`,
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
          `Di bawah gemuruh pendukung setia di ${stadium}, pertarungan ${home.shortName} melawan ${away.shortName} berlangsung dengan ritme yang menguras emosi.`,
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
    const teamShort = g.teamId === home.id ? home.shortName : away.shortName;
    timeline.push({
      minute: g.minute,
      category: 'GOAL',
      teamId: g.teamId,
      icon: '⚽',
      title: `${g.minute}' GOL (${teamShort}) — ${g.scorerName} [${g.goalTypeLabel}]`,
      narrative: g.narrative,
    });
  }

  for (const sub of substitutions) {
    const teamShort = sub.teamId === home.id ? home.shortName : away.shortName;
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
          ? `${sub.minute}' Pergantian Babak Pertama (${teamShort})`
          : `${sub.minute}' Pergantian (${teamShort})`,
      narrative,
    });
  }

  for (const ev of events) {
    const teamShort = ev.teamId === home.id ? home.shortName : away.shortName;
    const oppShort = ev.teamId === home.id ? away.shortName : home.shortName;
    if (ev.type === 'RED_CARD') {
      timeline.push({
        minute: ev.minute,
        category: 'CARD',
        teamId: ev.teamId,
        icon: '🟥',
        title: `${ev.minute}' Kartu Merah (${teamShort})`,
        narrative: `Menit ${ev.minute}': Wasit mengacungkan kartu merah langsung kepada ${ev.playerName} (${teamShort})!`,
      });
    } else if (ev.type === 'YELLOW_CARD') {
      timeline.push({
        minute: ev.minute,
        category: 'CARD',
        teamId: ev.teamId,
        icon: '🟨',
        title: `${ev.minute}' Kartu Kuning (${teamShort})`,
        narrative: `Menit ${ev.minute}': ${ev.playerName} (${teamShort}) diganjar kartu kuning akibat pelanggaran keras.`,
      });
    } else if (ev.type === 'INJURY') {
      const causeText =
        ev.injurySource === 'OPPONENT_FOUL'
          ? `usai menerima tekel keras pemain ${oppShort}`
          : `akibat ketegangan otot di tengah intensitas laga`;
      timeline.push({
        minute: ev.minute,
        category: 'INJURY',
        teamId: ev.teamId,
        icon: '🚑',
        title: `${ev.minute}' Cedera (${teamShort})`,
        narrative: `Menit ${ev.minute}': ${ev.playerName} (${teamShort}) mengalami cedera ${causeText} dan diperkirakan menepi ${ev.injuryWeeks ?? 1} pekan.`,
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
    CARD: 2,
    INJURY: 3,
    WOODWORK: 4,
    GREAT_SAVE: 5,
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
      summary: `Tensi rivalitas benar-benar meledak di lapangan dengan total ${matchStats.home.fouls + matchStats.away.fouls} pelanggaran, ${totalYellow} kartu kuning, dan ${totalRed} kartu merah${redEvent && redClub ? `, termasuk pengusiran ${redEvent.playerName} (${redClub.shortName}) di menit ke-${redEvent.minute}` : ''}.`,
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
    const gkName = gkSlot?.player.name ?? `Kiper ${wallClub.shortName}`;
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
      summary: `Kontribusi ${genSpotlight.role} dari ${genSpotlight.label} ${genSpotlight.name} pada menit ke-${genSpotlight.minute} menjadi sorotan utama laga ${home.shortName} kontra ${away.shortName}.`,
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
        headline: `Ketenangan ${gkSlot?.player.name ?? `Kiper ${gkClub.shortName}`} Jaga Gawang ${gkClub.shortName}`,
        summary: `${gkSlot?.player.name ?? `Penjaga gawang ${gkClub.shortName}`} mencatatkan ${saves} penyelamatan penting untuk membantu ${gkClub.name} menjaga keseimbangan di pertandingan ini.`,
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
          headline: `${youngestSlot.player.name} (${youngestSlot.player.age} Tahun) Tampil Berani di Laga ${home.shortName} vs ${away.shortName}`,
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
        summary: `Duel taktis antara arahan ${home.coach.name} dan ${away.coach.name} mewarnai setiap pergantian fase sepanjang laga ${home.shortName} vs ${away.shortName}.`,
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
  rivalryImpact?: RivalryMatchImpact;
  spotlightHooks?: MatchSpotlightHook[];
  homePhilosophy: ClubPhilosophyEvaluation;
  awayPhilosophy: ClubPhilosophyEvaluation;
  editorial: DynamicPostMatchEditorial;
  motmName: string;
  motmRating: number;
  motmPlayerId?: string;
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
        `${home.shortName} vs ${away.shortName}: Benturan Keras Menanti dalam Edisi Panas ${rivalry.rivalryName}`,
      ])
    : rivalryImpact.isGrittyDeadlock
      ? pickFresh('p1h', [
          `Catur Taktik Ketat di ${rivalry.rivalryName}: ${home.name} dan ${away.name} Berjarak Tipis`,
          `Minim Ruang di ${stadium}! ${home.shortName} Kontra ${away.shortName} Berpotensi Ditentukan Satu Momen`,
        ])
      : rivalry.intensity === 'HISTORIC_DERBY'
        ? pickFresh('p1h', [
            `${rivalry.rivalryName} Membara: ${home.name} Siap Meladeni ${away.name} di ${stadium}`,
            `Harga Diri Dipertaruhkan! ${home.shortName} dan ${away.shortName} Bentrok dalam ${rivalry.rivalryName}`,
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
                  `Ujian Konsistensi Pekan Ini: ${home.shortName} Tantang ${away.shortName} di ${stadium}`,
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

  const rivalryStory = `${rivalry.isRivalry ? `${rivalry.rivalryName} — ` : ''}${rivalry.preMatchStory}${tensionClause}`;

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
        return `${s.player.name}${capTag} [${s.assignedPos}]`;
      })
      .join(' dan ');
  };

  const keyPlayersSpotlight = `Sorotan kamera tertuju pada ${pickKeySpotlightPlayers(homeEvaluatedXI)} sebagai motor utama ${home.name}, beradu tajam dengan ${pickKeySpotlightPlayers(awayEvaluatedXI)} yang menjadi tumpuan ${away.name} dalam memecah kebuntuan.`;

  // =========================================================================
  // FASE 2: JALANNYA PERTANDINGAN (MULTI-VARIASI & SADAR KONTEKS LIVE)
  // =========================================================================
  const broadcastTitle = rivalry.isRivalry
    ? `SIARAN LANGSUNG ${rivalry.rivalryName.toUpperCase()}: ${home.shortName} vs ${away.shortName}`
    : `SIARAN LANGSUNG: ${home.shortName} vs ${away.shortName} — ${stadium}`;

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
    scoringTeamId?: string;
    isCardType?: 'YELLOW' | 'RED' | 'SECOND_YELLOW';
    badge: string;
    headline: string;
    baseCommentary: string;
    isHighlight: boolean;
  }

  const rawItems: RawBroadcastItem[] = [];

  for (const g of goals) {
    const isHomeScoring = g.teamId === home.id;
    const teamShort = isHomeScoring ? home.shortName : away.shortName;
    const teamName = isHomeScoring ? home.name : away.name;
    const oppShort = isHomeScoring ? away.shortName : home.shortName;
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

    const assistPhrase = g.assistName
      ? ` meneruskan umpan matang ${g.assistName}`
      : '';

    let baseCommentary = g.narrative;
    if (g.isOwnGoal) {
      baseCommentary = pickFresh('goal_og', [
        `Petaka di kotak penalti! Sapuan yang tak sempurna dari ${g.scorerName} justru mengarah ke gawang sendiri dan menguntungkan ${teamName}.`,
        `Nasib malang menimpa lini belakang ${oppShort}! Bola pantul mengenai ${g.scorerName} sebelum bergulir melewati garis gawang.`,
        `Kesalahpahaman fatal di area pertahanan berujung gol bunuh diri dari ${g.scorerName}. ${teamName} mendapat berkah tak terduga!`,
        `Momen horor bagi ${oppShort} — upaya memotong umpan silang malah berubah menjadi gol bunuh diri oleh ${g.scorerName}.`,
      ]);
    } else if (g.isPenalty) {
      baseCommentary = pickFresh('goal_pen', [
        `Dingin bak es! ${g.scorerName} mengirim kiper ${oppShort} ke arah yang salah dari titik putih!`,
        `Tekanan stadion tak menggoyahkan ${g.scorerName} — eksekusi kerasnya menghujam sudut atas gawang ${oppShort}!`,
        `Tanpa ampun dari jarak sebelas meter! ${g.scorerName} menuntaskan hadiah penalti dengan penuh ketenangan.`,
        `Kiper ${oppShort} sudah membaca arah bola, namun sepakan terukur ${g.scorerName} terlalu tajam untuk dijangkau!`,
      ]);
    } else if (
      g.goalType === 'LONG_RANGE_SCREAMER' ||
      g.goalType === 'FREE_KICK_DIRECT'
    ) {
      baseCommentary = pickFresh('goal_long', [
        `Spekulasi luar biasa dari luar kotak penalti! ${g.scorerName}${assistPhrase} melepaskan roket melengkung yang tak terjangkau kiper ${oppShort}!`,
        `Tembakan geledek! Dari jarak jauh, ${g.scorerName} menghajar bola sekuat tenaga hingga mengoyak jala atas ${oppShort}!`,
        `Gol berkelas dunia! Tak ada yang menduga ${g.scorerName} akan menembak dari jarak sejauh itu—kiper ${oppShort} hanya terdiam terpaku!`,
        `Dentuman dahsyat menghujam sudut sempit! ${g.scorerName} mempersembahkan momen magis yang langsung membuat seisi ${stadium} bergemuruh!`,
        `Satu sentuhan untuk mengontrol, satu ayunan kaki mematikan! Sepakan jarak jauh ${g.scorerName} mengubah jalannya laga!`,
      ]);
    } else if (g.goalType === 'COUNTER_ATTACK' || g.goalType === 'SOLO_DRIBBLE') {
      baseCommentary = pickFresh('goal_counter', [
        `Transisi secepat kilat! ${teamName} memanfaatkan garis belakang ${oppShort} yang kosong sebelum ${g.scorerName}${assistPhrase} menuntaskannya dengan klinis!`,
        `Aksi solo dan kecepatan luar biasa! ${g.scorerName} melesat meninggalkan kawalan bek ${oppShort} dan menceploskan bola ke pojok bawah!`,
        `Hukuman fatal bagi pertahanan yang terlalu naik! Dari serangan balik tiga sentuhan, ${g.scorerName}${assistPhrase} mencatatkan namanya di papan skor!`,
        `Begitu tajam saat menyerang balik! ${g.scorerName} menusuk ruang terbuka tanpa ampun sebelum menaklukkan kiper ${oppShort} dalam duel satu lawan satu!`,
        `Dari bertahan menjadi merayakan dalam hitungan detik! Skema kilat ${teamName} diakhiri penyelesaian dingin oleh ${g.scorerName}!`,
      ]);
    } else if (g.goalType === 'HEADER' || g.goalType === 'SET_PIECE_SCRAMBLE') {
      baseCommentary = pickFresh('goal_header', [
        `Unggul mutlak di udara! ${g.scorerName} melompat paling tinggi${assistPhrase} dan menghunjamkan sundulan keras ke tiang jauh!`,
        `Tandukan mematikan! Duel udara di jantung kotak penalti dimenangkan sempurna oleh ${g.scorerName} untuk merobek jala ${oppShort}!`,
        `Kerja sama bola udara yang rapi! Bola melambung disambar sundulan terarah ${g.scorerName} tanpa mampu dihentikan barisan belakang ${oppShort}!`,
        `Timing lompatan sempurna! ${g.scorerName} menyelinap di antara dua bek tengah dan mengarahkan sundulan tajam melewati garis gawang!`,
        `Kemelut udara di depan mulut gawang berakhir manis bagi ${teamName} setelah ${g.scorerName} bereaksi paling cepat!`,
      ]);
    } else {
      baseCommentary = pickFresh('goal_gen', [
        `Kombinasi memukau! ${g.scorerName}${assistPhrase} melepaskan sepakan terarah yang menghujam pojok gawang ${oppShort}!`,
        `Naluri gol yang tajam! Mendapat ruang sedikit saja di kotak penalti, ${g.scorerName} langsung menghukum kelengahan ${oppShort}!`,
        `Penyelesaian berkelas! Bola datar ${g.scorerName}${assistPhrase} melewati hadangan bek dan mengecoh penjaga gawang ${oppShort}!`,
        `Serangan tersusun rapi berbuah manis! ${g.scorerName} berada di posisi tepat pada waktu tepat untuk menggetarkan jala lawan!`,
        `Tanpa banyak berpikir, ${g.scorerName}${assistPhrase} menyambar umpan di area berbahaya dan membuat papan skor langsung bergerak!`,
      ]);
    }

    rawItems.push({
      minute: g.minute,
      priority: 1,
      eventType: 'GOAL',
      teamId: g.teamId,
      playerId: g.scorerId,
      playerName: g.scorerName,
      scoringTeamId: g.teamId,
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
      me.type !== 'HARD_TACKLE'
    ) {
      continue;
    }
    const teamShort = me.teamId === home.id ? home.shortName : away.shortName;
    const oppShort = me.teamId === home.id ? away.shortName : home.shortName;
    const actor = me.playerName ?? 'pemain';
    const oppActor = me.opponentPlayerName ?? `pemain ${oppShort}`;

    const badge =
      me.type === 'WOODWORK'
        ? 'TIANG GAWANG!'
        : me.type === 'GREAT_SAVE'
          ? 'PENYELAMATAN'
          : me.type === 'BIG_CHANCE_MISSED'
            ? 'NYARIS GOL!'
            : 'TEKEL KERAS';
    const priority =
      me.type === 'WOODWORK'
        ? 3
        : me.type === 'GREAT_SAVE'
          ? 4
          : me.type === 'BIG_CHANCE_MISSED'
            ? 5
            : 6;

    let baseCommentary = me.narrative;
    if (me.type === 'BIG_CHANCE_MISSED') {
      baseCommentary = pickFresh('miss', [
        `Peluang emas menguap begitu saja! ${actor} (${teamShort}) berdiri cukup bebas di muka gawang ${oppShort}, namun sepakannya malah melebar tipis!`,
        `Oh, tidak percaya! Umpan matang sudah membuka ruang tembak ideal, tetapi penyelesaian akhir ${actor} (${teamShort}) justru melambung di atas mistar!`,
        `Staf pelatih ${teamShort} serentak memegang kepala! ${actor} gagal memaksimalkan kesempatan emas yang seharusnya bisa mengubah papan skor.`,
        `Tipis sekali! Tembakan mendatar ${actor} (${teamShort}) meluncur sejengkal di samping tiang gawang ${oppActor} — peluang besar terbuang!`,
        `Kans terbaik ${teamShort} sejauh ini kandas setelah sentuhan terakhir ${actor} kurang tenang di bawah tekanan bek lawan.`,
      ]);
    } else if (me.type === 'GREAT_SAVE') {
      baseCommentary = pickFresh('save', [
        `Refleks luar biasa dari ${actor}! Kiper ${teamShort} terbang menyamping menepis sepakan mematikan ${oppActor} keluar lapangan!`,
        `Tangan ajaib! Tembakan jarak dekat ${oppActor} tampak pasti menjadi gol, namun ${actor} (${teamShort}) bereaksi dalam sekejap untuk mementahkannya!`,
        `Penyelamatan kelas atas! ${actor} membaca arah bola melengkung ${oppActor} dan membloknya dengan ujung jari!`,
        `${actor} benar-benar menjadi tembok di bawah mistar ${teamShort} — satu lagi ancaman berbahaya dari ${oppActor} berhasil dipatahkan dengan refleks kaki brilian!`,
        `Aksi heroik ${actor} menjaga asa ${teamShort}! Sorakan lega langsung meledak usai tepisan krusial terhadap upaya ${oppActor}.`,
      ]);
    } else if (me.type === 'WOODWORK') {
      baseCommentary = pickFresh('wood', [
        `Dentuman keras di tiang gawang! Tembakan ${actor} (${teamShort}) sudah tak terjangkau kiper, namun si kulit bundar memantul keluar!`,
        `Dewi fortuna benar-benar menguji ${teamShort}! Sepakan keras ${actor} membentur mistar atas dan gagal menjadi gol!`,
        `Nyaris mengguncang seisi ${stadium}! Bola hasil tembakan melengkung ${actor} (${teamShort}) cuma mencium sisi dalam tiang gawang!`,
        `Hanya beberapa sentimeter dari gol indah! Upaya ${actor} (${teamShort}) mentah oleh kerasnya kayu gawang ${oppShort}.`,
      ]);
    } else if (me.type === 'HARD_TACKLE') {
      baseCommentary = pickFresh('tackle', [
        `Duel keras di lapangan tengah! ${actor} (${teamShort}) melancarkan sapuan agresif yang langsung menjatuhkan ${oppActor} (${oppShort})!`,
        `Tekel brutal namun penuh determinasi! ${actor} (${teamShort}) memutus alur serangan ${oppActor} sehingga kedua tim sempat bersitegang sejenak.`,
        `Atmosfer memanas! Pelanggaran telat ${actor} (${teamShort}) terhadap ${oppActor} membuat peluit wasit berbunyi nyaring disertai sorakan protes dari tribun.`,
        `Adu fisik tanpa kompromi! ${actor} (${teamShort}) menghentikan laju ${oppActor} dengan dorongan bahu keras yang langsung mengundang peringatan wasit.`,
        `Benturan keras terjadi di area krusial! ${actor} (${teamShort}) tak mau kalah duel dengan ${oppActor} (${oppShort}) meski risikonya kartu di saku wasit.`,
      ]);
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
      isHighlight: true,
    });
  }

  for (const ev of events) {
    const teamShort = ev.teamId === home.id ? home.shortName : away.shortName;
    const oppShort = ev.teamId === home.id ? away.shortName : home.shortName;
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
          baseCommentary: pickFresh('red_2y', [
            `Petaka ganda bagi ${teamShort}! Sudah mengantongi kartu kuning sebelumnya, ${ev.playerName} kembali melakukan pelanggaran ceroboh dan langsung diusir wasit!`,
            `Tak bisa mengelak! Wasit merogoh kartu kuning kedua lalu kartu merah untuk ${ev.playerName} (${teamShort}) — sebuah kelalaian mahal di tengah laga panas!`,
            `Malam berakhir lebih cepat untuk ${ev.playerName}! Setelah berulang kali terpancing duel keras, ia menerima kartu kuning kedua dan meninggalkan ${teamShort} dengan sepuluh pemain.`,
            `Risiko tinggi yang berujung petaka! Pelatih ${teamShort} tampak murka di pinggir lapangan saat ${ev.playerName} berjalan tertunduk keluar usai kartu kuning kedua.`,
          ]),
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
          baseCommentary: pickFresh('red_str', [
            `Drama besar mengguncang ${stadium}! Tanpa keraguan, wasit mencabut kartu merah langsung untuk ${ev.playerName} (${teamShort}) usai tekel berbahaya!`,
            `Keseimbangan laga runtuh seketika! ${ev.playerName} (${teamShort}) harus mandi lebih cepat setelah diusir wasit akibat tindakan tidak sportif!`,
            `Tribun ${stadium} meledak! Keputusan tegas kartu merah langsung dijatuhkan kepada ${ev.playerName} — kini ${teamShort} dipaksa bertahan dengan sepuluh pemain!`,
            `Insiden keras tak terampuni! Wasit berdiri tegas menunjuk lorong ruang ganti untuk ${ev.playerName} (${teamShort}).`,
          ]),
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
        baseCommentary: pickFresh('yellow', [
          `Wasit menulis nama ${ev.playerName} (${teamShort}) ke dalam buku catatan usai menjatuhkan lawan secara terlambat${ev.suspendedNextWeek ? ' — sekaligus berbuah skors untuk laga berikutnya!' : '.'}`,
          `Peringatan keras berbentuk kartu kuning bagi ${ev.playerName} (${teamShort}) setelah menarik kaus pemain ${oppShort} demi menghentikan transisi cepat.`,
          `Emosi yang harus segera diredam! ${ev.playerName} (${teamShort}) diganjar kartu kuning akibat protes dan pelanggaran berulang di sektor tengah.`,
          `Pelanggaran taktis yang harus dibayar mahal — ${ev.playerName} (${teamShort}) kini harus bermain jauh lebih hati-hati di sisa pertandingan.`,
          `Kaki terlambat sepersekian detik! ${ev.playerName} (${teamShort}) mengganjal pergerakan ${oppShort} dan tak bisa menghindari kartu kuning dari wasit.`,
        ]),
        isHighlight: Boolean(ev.suspendedNextWeek || rivalryImpact.isHighCardWarzone),
      });
    } else if (ev.type === 'INJURY') {
      const cause =
        ev.injurySource === 'OPPONENT_FOUL'
          ? `usai berbenturan keras dengan pemain ${oppShort}`
          : 'akibat ketegangan otot di tengah tempo tinggi pertandingan';
      rawItems.push({
        minute: ev.minute,
        priority: 6,
        eventType: 'HARD_TACKLE',
        teamId: ev.teamId,
        playerId: ev.playerId,
        playerName: ev.playerName,
        badge: 'CEDERA',
        headline: `Momen Cemas: ${ev.playerName} (${teamShort}) Terkapar`,
        baseCommentary: `Tim medis bergegas masuk ke lapangan! ${ev.playerName} (${teamShort}) mengalami cedera ${cause} dan terancam menepi sekitar ${ev.injuryWeeks ?? 1} pekan.`,
        isHighlight: true,
      });
    }
  }

  for (const sub of substitutions) {
    const teamShort = sub.teamId === home.id ? home.shortName : away.shortName;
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
      badge,
      headline,
      baseCommentary,
      isHighlight: isFirstHalf || sub.reason === 'INJURY',
    });
  }

  rawItems.sort((a, b) => {
    if (a.minute !== b.minute) return a.minute - b.minute;
    return a.priority - b.priority;
  });

  const liveEntries: LiveCommentaryEntry[] = [];
  let runningHome = 0;
  let runningAway = 0;
  let lastRoughMinute = -99;
  const bookedPlayerIds = new Set<string>();
  const sentOffTeamIds = new Set<string>();
  const missedCountByTeam: Record<string, number> = {
    [home.id]: 0,
    [away.id]: 0,
  };

  // Kickoff
  liveEntries.push({
    minute: 1,
    periodLabel: 'BABAK PERTAMA',
    eventType: 'KICKOFF',
    badge: 'KICKOFF',
    headline: `Peluit Pertama di ${stadium}!`,
    commentary: rivalryImpact.isHighCardWarzone
      ? `${rivalry.rivalryName} resmi meledak di ${stadium}! Sejak detik pertama, kedua tim langsung memburu bola dengan intensitas tinggi di bawah tatapan wasit yang ketat.`
      : rivalry.isRivalry
        ? `${rivalry.rivalryName} resmi dimulai! ${stadium} meledak dengan sorakan saat bola pertama digulirkan antara ${home.name} dan ${away.name}.`
        : `Pertandingan resmi bergulir di ${stadium}! ${home.name} langsung mendapat dorongan penuh dari tribun menghadapi perlawanan ${away.name}.`,
    runningHomeGoals: 0,
    runningAwayGoals: 0,
    isHighlight: true,
  });

  const firstHalfItems = rawItems.filter((it) => it.minute <= 45);
  const secondHalfItems = rawItems.filter((it) => it.minute > 45);

  const pushRawItem = (it: RawBroadcastItem) => {
    const contextAddons: string[] = [];

    if (it.eventType === 'GOAL' && it.scoringTeamId) {
      if (it.scoringTeamId === home.id) {
        runningHome += 1;
      } else {
        runningAway += 1;
      }
      contextAddons.push(
        `Papan skor di menit ke-${it.minute} kini menunjukkan ${home.shortName} ${runningHome}-${runningAway} ${away.shortName}!`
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
            'Luar biasa! Meski bermain pincang dengan sepuluh pemain, mereka justru sanggup menggetarkan jala lawan!'
          );
        }
      }
    }

    // Track consecutive rough fouls/cards
    if (it.eventType === 'HARD_TACKLE' || it.eventType === 'CARD') {
      if (it.minute - lastRoughMinute <= 11 && lastRoughMinute >= 0) {
        contextAddons.push(
          'Tensi laga benar-benar mendidih—pelanggaran keras terjadi beruntun dalam beberapa menit terakhir!'
        );
      }
      lastRoughMinute = it.minute;
    }

    // Track already-booked player tension
    if (
      it.playerId &&
      it.eventType === 'HARD_TACKLE' &&
      bookedPlayerIds.has(it.playerId)
    ) {
      contextAddons.push(
        `Peringatan besar untuk ${it.playerName ?? 'pemain itu'} karena ia sudah mengantongi kartu kuning—satu kesalahan lagi bisa berujung kartu merah!`
      );
    }

    if (it.isCardType === 'YELLOW' && it.playerId) {
      bookedPlayerIds.add(it.playerId);
    }
    if (
      (it.isCardType === 'RED' || it.isCardType === 'SECOND_YELLOW') &&
      it.teamId
    ) {
      sentOffTeamIds.add(it.teamId);
      contextAddons.push(
        'Tempo pertandingan dipastikan berubah total mulai momen ini dengan ruang yang makin terbuka lebar.'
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
          `Rasa frustrasi mulai terasa! Meski mendominasi ${teamPoss}% penguasaan bola, peluang emas yang terus terbuang bisa menjadi bumerang (skor masih ${runningHome}-${runningAway}).`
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
      if (
        it.eventType === 'GREAT_SAVE' &&
        sentOffTeamIds.has(it.teamId)
      ) {
        contextAddons.push(
          'Bermain dengan sepuluh orang memaksa penjaga gawang bekerja ekstra keras menahan gempuran beruntun!'
        );
      } else if (
        it.eventType === 'WOODWORK' &&
        sentOffTeamIds.has(oppId)
      ) {
        contextAddons.push(
          'Gelombang tekanan terhadap sepuluh pemain lawan semakin tak terbendung.'
        );
      }
    }

    const fullCommentary =
      contextAddons.length > 0
        ? `${it.baseCommentary} ${contextAddons.join(' ')}`
        : it.baseCommentary;

    liveEntries.push({
      minute: it.minute,
      periodLabel: getPeriodLabel(it.minute),
      eventType: it.eventType,
      badge: it.badge,
      headline: it.headline,
      commentary: fullCommentary,
      runningHomeGoals: runningHome,
      runningAwayGoals: runningAway,
      isHighlight: it.isHighlight,
    });
  };

  for (const it of firstHalfItems) {
    pushRawItem(it);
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
          ? `Turun Minum: ${home.shortName} Unggul Sementara ${runningHome}-${runningAway}`
          : `Turun Minum: ${away.shortName} Memimpin Kejutan ${runningHome}-${runningAway}`;

  const htCommentary =
    htGoalsCount === 0
      ? `Babak pertama tuntas tanpa gol di ${stadium}. Meski papan skor masih 0-0, kedua tim sudah menciptakan ${htChancesCount} momen berbahaya${htCardsCount > 0 ? ` dan duel panas yang membuahkan ${htCardsCount} kartu` : ''}${htSubsCount > 0 ? ` serta ${htSubsCount} pergantian cepat di babak pertama` : ''}.${sentOffTeamIds.size > 0 ? ' Bermain dengan ketimpangan jumlah pemain dipastikan membuat babak kedua berlangsung jauh lebih terbuka.' : ''}`
      : `Paruh pertama yang penuh drama resmi berakhir dengan kedudukan ${home.shortName} ${runningHome}-${runningAway} ${away.shortName}. Tercatat ${htGoalsCount} gol tercipta disertai ${htChancesCount} peluang atau aksi kiper krusial${htCardsCount > 0 ? ` dan ${htCardsCount} kartu dari wasit` : ''}. Babak kedua dipastikan makin membara!`;

  liveEntries.push({
    minute: 45,
    periodLabel: 'TURUN MINUM',
    eventType: 'HALFTIME',
    badge: 'TURUN MINUM',
    headline: htHeadline,
    commentary: htCommentary,
    runningHomeGoals: runningHome,
    runningAwayGoals: runningAway,
    isHighlight: true,
  });

  for (const it of secondHalfItems) {
    pushRawItem(it);
  }

  // Peluit panjang (Fulltime) — selalu cocok dengan skor akhir simulasi
  const lastEventMin = rawItems.length > 0 ? rawItems[rawItems.length - 1].minute : 90;
  const fullTimeMinute = Math.max(90, lastEventMin);
  const fullTimeHeadline =
    outcome === 'DRAW'
      ? `Peluit Panjang! Skor Akhir Imbang ${home.shortName} ${homeGoals}-${awayGoals} ${away.shortName}`
      : `Peluit Panjang! ${winner?.name} Menang ${homeGoals}-${awayGoals} Atas ${loser?.name}`;

  liveEntries.push({
    minute: fullTimeMinute,
    periodLabel: 'MASA INJURY TIME',
    eventType: 'FULLTIME',
    badge: 'PELUIT PANJANG',
    headline: fullTimeHeadline,
    commentary: `${supporterAtmosphere.postMatch}${topHook ? ` Sorotan utama malam ini: ${topHook.summary}` : ''}`,
    runningHomeGoals: homeGoals,
    runningAwayGoals: awayGoals,
    isHighlight: true,
  });

  // =========================================================================
  // FASE 3: PASCA-PERTANDINGAN (DISETIR OLEH 2 SPOTLIGHT HOOK TERATAS)
  // =========================================================================
  const newspaperKicker = topHook
    ? `${rivalry.isRivalry ? `${rivalry.rivalryName.toUpperCase()} · ` : ''}${topHook.headlineTag}`
    : rivalry.intensity === 'HISTORIC_DERBY'
      ? `EDISI KHUSUS ${rivalry.rivalryName.toUpperCase()}`
      : 'LAPORAN UTAMA LIGA';

  const newspaperHeadline = topHook
    ? topHook.headline
    : totalGoals === 0
      ? `Buntu di ${stadium}: ${home.name} dan ${away.name} Berbagi Angka Tanpa Gol`
      : outcome === 'HOME_WIN'
        ? `${home.name} Berjaya di ${stadium}, Tundukkan ${away.name} ${homeGoals}-${awayGoals}`
        : outcome === 'AWAY_WIN'
          ? `Kejutan Tandang! ${away.name} Bungkam ${stadium} dengan Kemenangan ${homeGoals}-${awayGoals}`
          : `Berbagi Poin Sengit: ${home.name} Tahan Imbang ${away.name} ${homeGoals}-${awayGoals}`;

  const subHeadline = secondHook
    ? `${secondHook.summary} (${home.shortName} ${homeGoals}-${awayGoals} ${away.shortName} · Penguasaan ${matchStats.home.possession}%–${matchStats.away.possession}% · Bintang Laga: ${motmName} ${motmRating.toFixed(1)})`
    : `${home.shortName} ${homeGoals}-${awayGoals} ${away.shortName} di ${stadium} · Penguasaan ${matchStats.home.possession}%–${matchStats.away.possession}%, Tembakan ${matchStats.home.shots}–${matchStats.away.shots}, Penyelamatan ${matchStats.home.saves}–${matchStats.away.saves} · Bintang Laga: ${motmName} (${motmRating.toFixed(1)}).`;

  const leadParagraph = topHook
    ? `${topHook.summary} ${editorial.opening}`
    : editorial.opening;

  const hookBodyParagraph = secondHook
    ? `Tak hanya itu, cerita lain yang turut menentukan jalannya pertandingan datang dari babak ${secondHook.headlineTag.toLowerCase()}: ${secondHook.summary}${spotlightHooks[2] ? ` Sementara itu, catatan penting ketiga datang dari sorotan ${spotlightHooks[2].headlineTag.toLowerCase()} — ${spotlightHooks[2].summary}` : ''}`
    : editorial.turningPoint;

  const statsBodyParagraph = `Di atas kertas statistik, ${home.shortName} mencatat ${matchStats.home.possession}% penguasaan bola dengan ${matchStats.home.shots} tembakan (${matchStats.home.shotsOnTarget} tepat sasaran) dan ${matchStats.home.saves} penyelamatan kiper, sementara ${away.shortName} membalas lewat ${matchStats.away.shots} percobaan (${matchStats.away.shotsOnTarget} mengarah ke gawang) serta ${matchStats.away.saves} tepisan. Intensitas fisik laga turut tercermin dari ${matchStats.home.fouls}–${matchStats.away.fouls} pelanggaran, ${matchStats.home.yellowCards + matchStats.away.yellowCards} kartu kuning, ${matchStats.home.redCards + matchStats.away.redCards} kartu merah, dan ${substitutions.length} pergantian pemain.`;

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
      tacticalAndPhilosophyPreview,
      keyPlayersSpotlight,
    },
    phase2LiveMatch: {
      broadcastTitle,
      entries: liveEntries,
    },
    phase3PostMatch: {
      newspaperKicker,
      newspaperHeadline,
      subHeadline,
      leadParagraph,
      bodyParagraphs,
      supporterReaction,
      tacticalVerdict,
      motmSummary,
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
        : `${rivalry.rivalryName} Milik ${winner?.name}! ${home.shortName} ${homeGoals}-${awayGoals} ${away.shortName}`;
  } else if (outcome === 'DRAW') {
    if (homeGoals === 0) {
      headline = pickRandom([
        `Pertahanan Baja! ${home.name} dan ${away.name} Berbagi Angka Tanpa Gol`,
        `Buntu di Depan Gawang, Duel ${home.shortName} vs ${away.shortName} Berakhir Kacamata`,
        `Disiplin Lini Belakang Redam Semua Peluang ${home.name} dan ${away.name}`,
      ]);
    } else if (homeGoals >= 3) {
      headline = pickRandom([
        `Hujan Gol! Drama ${homeGoals}-${awayGoals} Warnai Duel Sengit ${home.name} Kontra ${away.name}`,
        `Adu Serang Terbuka Tanpa Henti, ${home.shortName} dan ${away.shortName} Imbang ${homeGoals}-${awayGoals}`,
      ]);
    } else {
      headline = pickRandom([
        `Sama Kuat! ${home.name} dan ${away.name} Harus Puas Bermain Imbang ${homeGoals}-${awayGoals}`,
        `Duel Berimbang di Lapangan Tengah Berakhir ${homeGoals}-${awayGoals}`,
        `Poin Terbagi Adil Usai Pertarungan Ketat ${home.shortName} Melawan ${away.shortName}`,
      ]);
    }
  } else if (winner && loser) {
    const winnerPoss =
      outcome === 'HOME_WIN' ? matchStats.home.possession : matchStats.away.possession;

    if (winnerPoss <= 41) {
      headline = pickRandom([
        `Serangan Balik Mematikan! ${winner.name} Tumbangkan ${loser.name} ${homeGoals}-${awayGoals} Meski Kalah Penguasaan Bola`,
        `Efisiensi Tingkat Tinggi: ${winner.shortName} Curi Kemenangan ${homeGoals}-${awayGoals} dengan ${winnerPoss}% Penguasaan Bola`,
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
        `Didorong Fanatisme ${supporterImpact.homeProfile.ultrasGroup}, ${home.shortName} Taklukkan ${away.shortName} ${homeGoals}-${awayGoals}`,
      ]);
    } else {
      headline = pickRandom([
        `${home.name} Amankan Tiga Poin Berharga Usai Tekuk ${away.name} ${homeGoals}-${awayGoals}`,
        `Kemenangan Tipis Nan Krusial Diraih ${home.shortName} Atas ${away.shortName}`,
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

  const summary = `${supporterAtmosphere.preMatch} ${home.shortName} mencatatkan ${matchStats.home.possession}% penguasaan bola dengan ${matchStats.home.shots} tembakan (${matchStats.home.shotsOnTarget} tepat sasaran), sementara ${away.shortName} membalas lewat ${matchStats.away.shots} tembakan (${matchStats.away.shotsOnTarget} tepat sasaran) di laga yang dikuasai ${dominantTeamName} pada ${zoneDesc}. ${supporterAtmosphere.postMatch} ⭐ Man of the Match: ${motmName} (${motmRating.toFixed(1)}).`;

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
// SIMULASI PERTANDINGAN UTAMA
// ============================================================================

export function simulateQuantumMatch(
  home: ClubSetup,
  away: ClubSetup,
  quantumMatrix: QuantumMatrix
): MatchSimulationResult {
  const supporterImpact = computeMatchSupporterImpact({
    homeClubId: home.id,
    homeClubName: home.name,
    awayClubId: away.id,
    awayClubName: away.name,
  });

  const rivalry = evaluateClubRivalry(
    { id: home.id, name: home.name },
    { id: away.id, name: away.name }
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
    homePhilosophy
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
    awayPhilosophy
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

  const homeTacticEval = evaluateTacticalTriangle(
    home.coach,
    home.formation,
    home.strategy,
    quantumMatrix,
    homePhilosophy
  );
  const awayTacticEval = evaluateTacticalTriangle(
    away.coach,
    away.formation,
    away.strategy,
    quantumMatrix,
    awayPhilosophy
  );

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
  const homeAggression: ClubAggressionProfile = rivalry.isRivalry
    ? {
        ...baseHomeAggression,
        overallAggression: clamp(
          baseHomeAggression.overallAggression + rivalry.aggressionBoost,
          20,
          99
        ),
      }
    : baseHomeAggression;
  const awayAggression: ClubAggressionProfile = rivalry.isRivalry
    ? {
        ...baseAwayAggression,
        overallAggression: clamp(
          baseAwayAggression.overallAggression + rivalry.aggressionBoost,
          20,
          99
        ),
      }
    : baseAwayAggression;

  const h2h = computeFourZoneDuels(
    homeEvaluatedXI,
    awayEvaluatedXI,
    home.formation,
    away.formation,
    home.strategy,
    away.strategy,
    homeTacticEval.coachMultiplier,
    awayTacticEval.coachMultiplier,
    supporterImpact.homeAdvantageMultiplier
  );

  const decoherenceFactor = computeTacticalDecoherence(
    home.consecutiveStrategyWeeks ?? 0,
    away.consecutiveStrategyWeeks ?? 0,
    homeLeadership.decoherenceResistance,
    awayLeadership.decoherenceResistance
  );

  const baseMatrixPhase =
    quantumMatrix.phaseDiffMatrix[home.strategy.id]?.[away.strategy.id] ?? 1.5708;
  const effectivePhaseRad = clamp(
    baseMatrixPhase + (homeTacticEval.phaseShiftRad - awayTacticEval.phaseShiftRad),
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
      yellowCardMultiplier: rivalryImpact.yellowCardMultiplier,
      isHighCardWarzone: rivalryImpact.isHighCardWarzone,
      secondYellowChanceBonus: rivalryImpact.secondYellowChanceBonus,
    }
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
      yellowCardMultiplier: rivalryImpact.yellowCardMultiplier,
      isHighCardWarzone: rivalryImpact.isHighCardWarzone,
      secondYellowChanceBonus: rivalryImpact.secondYellowChanceBonus,
    }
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

  const homeStratGoalProf = STRATEGY_GOAL_PROFILE[home.strategy.id] ?? {
    attackFactor: 1.0,
    defenseLeakFactor: 1.0,
  };
  const awayStratGoalProf = STRATEGY_GOAL_PROFILE[away.strategy.id] ?? {
    attackFactor: 1.0,
    defenseLeakFactor: 1.0,
  };

  const pHomeShotBeatsGk = clamp(
    0.215 *
      homeStratGoalProf.attackFactor *
      awayStratGoalProf.defenseLeakFactor +
      h2h.homeAttackVsAwayDefDelta * 0.0055 +
      (causalFlow.home.avgHarmony - 65) * 0.0014 +
      (causalFlow.home.avgMorale - 68) * 0.001 +
      preMatchQuantum.interferenceCosine * 0.018 -
      (causalFlow.away.gkEffectiveOvr - 76) * 0.0075,
    0.09,
    0.43
  );

  const pAwayShotBeatsGk = clamp(
    0.215 *
      awayStratGoalProf.attackFactor *
      homeStratGoalProf.defenseLeakFactor +
      h2h.awayAttackVsHomeDefDelta * 0.0055 +
      (causalFlow.away.avgHarmony - 65) * 0.0014 +
      (causalFlow.away.avgMorale - 68) * 0.001 -
      preMatchQuantum.interferenceCosine * 0.018 -
      (causalFlow.home.gkEffectiveOvr - 76) * 0.0075,
    0.09,
    0.43
  );

  let homeRegularGoals = 0;
  for (let i = 0; i < causalFlow.home.shotsOnTarget; i++) {
    if (Math.random() < pHomeShotBeatsGk) homeRegularGoals++;
  }
  homeRegularGoals = clamp(
    Math.max(homeTunnelGoals, homeRegularGoals),
    0,
    causalFlow.home.shotsOnTarget
  );

  let awayRegularGoals = 0;
  for (let i = 0; i < causalFlow.away.shotsOnTarget; i++) {
    if (Math.random() < pAwayShotBeatsGk) awayRegularGoals++;
  }
  awayRegularGoals = clamp(
    Math.max(awayTunnelGoals, awayRegularGoals),
    0,
    causalFlow.away.shotsOnTarget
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

  const awayGkSaves = Math.max(0, causalFlow.home.shotsOnTarget - homeRegularGoals);
  const homeGkSaves = Math.max(0, causalFlow.away.shotsOnTarget - awayRegularGoals);

  const outcome: 'HOME_WIN' | 'DRAW' | 'AWAY_WIN' =
    homeGoals > awayGoals
      ? 'HOME_WIN'
      : awayGoals > homeGoals
      ? 'AWAY_WIN'
      : 'DRAW';

  const allGoalMinutes = sampleHawkesGoalMinutes(
    homeGoals + awayGoals,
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
      minute: allGoalMinutes.shift() ?? Math.floor(Math.random() * 90) + 1,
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
      minute: allGoalMinutes.shift() ?? Math.floor(Math.random() * 90) + 1,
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
    } else {
      scorerSlot = selectQuantumGoalScorer(
        activeScoringXI,
        scoringClub.strategy.quantumParams.fermiTemp,
        desc.minute
      );
      assistSlot = selectQuantumAssistProvider(
        activeScoringXI,
        scorerSlot.player.id,
        scoringClub.strategy.quantumParams.fermiTemp
      );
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
    });
    const newlyTriggeredWarzone =
      !rivalryImpact.isHighCardWarzone && upgradedImpact.isHighCardWarzone;
    rivalryImpact = upgradedImpact;

    if (rivalryImpact.isHighCardWarzone) {
      const addLateCardIfEligible = (
        club: ClubSetup,
        participants: EvaluatedPlayerSlot[],
        allowExtraYellow: boolean
      ) => {
        const activeAt72 = getActiveSlotsAtMinute(participants, 72).filter(
          (s) => s.assignedPos !== 'GK' && s.player.originClubId !== 'academy'
        );
        if (activeAt72.length === 0) return;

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
            const unbooked = activeAt72.filter(
              (s) =>
                !bookedIds.has(s.player.id) && !existingTeamRedIds.has(s.player.id)
            );
            if (unbooked.length === 0) break;
            const chosen = unbooked[Math.floor(Math.random() * unbooked.length)];
            const min = 65 + Math.floor(Math.random() * 24);
            bookedIds.add(chosen.player.id);
            events.push({
              minute: min,
              playerId: chosen.player.id,
              playerName: chosen.player.name,
              teamId: club.id,
              type: 'YELLOW_CARD',
              suspendedNextWeek: (chosen.player.yellowCards + 1) % 5 === 0,
            });
          }
        }

        // Second-yellow accumulation red card after minute 65'
        const alreadySentOffAny = events.some((e) => e.type === 'RED_CARD');
        if (!alreadySentOffAny) {
          const bookedActive = activeAt72.filter(
            (s) =>
              bookedIds.has(s.player.id) && !existingTeamRedIds.has(s.player.id)
          );
          if (
            bookedActive.length > 0 &&
            Math.random() < rivalryImpact.secondYellowChanceBonus
          ) {
            const target =
              bookedActive[Math.floor(Math.random() * bookedActive.length)];
            const firstYellow = events.find(
              (e) =>
                e.teamId === club.id &&
                e.playerId === target.player.id &&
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
            events.push({
              minute: secondMin,
              playerId: target.player.id,
              playerName: target.player.name,
              teamId: club.id,
              type: 'RED_CARD',
              isSecondYellow: true,
              suspendedNextWeek: true,
            });
          } else if (Math.random() < rivalryImpact.straightRedLateBonus) {
            const candidates = activeAt72.filter(
              (s) => !existingTeamRedIds.has(s.player.id)
            );
            if (candidates.length > 0) {
              const target =
                candidates[Math.floor(Math.random() * candidates.length)];
              events.push({
                minute: 66 + Math.floor(Math.random() * 25),
                playerId: target.player.id,
                playerName: target.player.name,
                teamId: club.id,
                type: 'RED_CARD',
                isSecondYellow: false,
                suspendedNextWeek: true,
              });
            }
          }
        }
      };

      if (newlyTriggeredWarzone) {
        addLateCardIfEligible(home, homeSubFlow.allParticipants, true);
        addLateCardIfEligible(away, awaySubFlow.allParticipants, true);
      } else if (tightScoreAt60) {
        // Already warzone & tight at 60': allow minute 65'+ second-yellow / straight red escalation
        const pickedHome = Math.random() < 0.5;
        addLateCardIfEligible(
          pickedHome ? home : away,
          pickedHome ? homeSubFlow.allParticipants : awaySubFlow.allParticipants,
          false
        );
      }

      events.sort((a, b) => a.minute - b.minute);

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
    },
  };

  const homePlayerStats = buildTeamPlayerStatLines({
    participants: homeSubFlow.allParticipants,
    substitutions: homeSubFlow.substitutions,
    goals,
    events,
    teamId: home.id,
    teamStats: matchStats.home,
    teamGoalsFor: homeGoals,
    teamGoalsAgainst: awayGoals,
    teamWon: outcome === 'HOME_WIN',
    teamDrew: outcome === 'DRAW',
  });

  const awayPlayerStats = buildTeamPlayerStatLines({
    participants: awaySubFlow.allParticipants,
    substitutions: awaySubFlow.substitutions,
    goals,
    events,
    teamId: away.id,
    teamStats: matchStats.away,
    teamGoalsFor: awayGoals,
    teamGoalsAgainst: homeGoals,
    teamWon: outcome === 'AWAY_WIN',
    teamDrew: outcome === 'DRAW',
  });

  const allParticipants = [
    ...homeSubFlow.allParticipants,
    ...awaySubFlow.allParticipants,
  ].filter((s) => s.player.originClubId !== 'academy');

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

  const playerStaminaLoss: Record<string, number> = {};
  const playerStaminaRecovery: Record<string, number> = {};
  computeRealisticSeasonStaminaBalance(
    homeSubFlow.allParticipants,
    home.strategy,
    playerStaminaLoss,
    playerStaminaRecovery
  );
  computeRealisticSeasonStaminaBalance(
    awaySubFlow.allParticipants,
    away.strategy,
    playerStaminaLoss,
    playerStaminaRecovery
  );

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

      const mins = Math.max(1, slot.exitedMinute - slot.enteredMinute);
      const line = statLines.find((l) => l.playerId === pid);
      const penaltiesConceded = goals.filter(
        (g) => g.isPenalty && g.concededPenaltyById === pid
      ).length;
      const isMotm = pid === bestMotmSlot.player.id;

      const ovrDelta = computeAntiInflationOvrDelta({
        slot,
        minutesPlayed: mins,
        goals: line?.goals ?? 0,
        assists: line?.assists ?? 0,
        ownGoals: line?.ownGoals ?? 0,
        penaltiesConceded,
        yellowCard: line?.yellowCard ?? false,
        redCard: line?.redCard ?? false,
        isMotm,
        teamCleanSheet,
      });

      const nextMorale = computeNextPlayerMorale({
        player: slot.player,
        minutesPlayed: mins,
        isStarter: !slot.isSubstitute,
        matchRating: slot.matchRating,
        goals: line?.goals ?? 0,
        assists: line?.assists ?? 0,
        ownGoals: line?.ownGoals ?? 0,
        penaltiesConceded,
        yellowCard: line?.yellowCard ?? false,
        redCard: line?.redCard ?? false,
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
      });

      if (line) {
        line.ovrDelta = ovrDelta;
        line.moraleAfter = nextMorale;
      }

      playerNextForm[pid] = computeOrnsteinUhlenbeckNextForm(
        slot,
        slot.matchRating,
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

  const matchEvents = generateCausalActionMatchEvents({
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

  const threePhaseBroadcast = buildThreePhaseMatchBroadcast({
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
    supporterImpact,
    supporterAtmosphere,
    rivalry,
    rivalryImpact,
    spotlightHooks,
    homePhilosophy,
    awayPhilosophy,
    editorial,
    motmName: bestMotmSlot.player.name,
    motmRating: bestMotmSlot.matchRating,
    motmPlayerId: bestMotmSlot.player.id,
  });

  return {
    homeClubId: home.id,
    awayClubId: away.id,
    homeGoals,
    awayGoals,
    outcome,
    bornProbabilities: preMatchQuantum.probabilities,
    interferenceCosine: preMatchQuantum.interferenceCosine,
    effectivePhaseRad,
    decoherenceFactor,
    supporterImpact,
    supporterAtmosphere,
    rivalry,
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
    homeGkSaves,
    awayGkSaves,
    homeFouls: matchStats.home.fouls,
    awayFouls: matchStats.away.fouls,
    homeYellowCards: matchStats.home.yellowCards,
    awayYellowCards: matchStats.away.yellowCards,
    homeRedCards: matchStats.home.redCards,
    awayRedCards: matchStats.away.redCards,
    rivalryDynamicTag: rivalryImpact.rivalryDynamicTag,
    matchStats,
    motmPlayerId: bestMotmSlot.player.id,
    motmPlayerName: bestMotmSlot.player.name,
    motmRating: bestMotmSlot.matchRating,
    narrative,
    editorial,
    threePhaseBroadcast,
    staminaDrainApplied: {
      home: home.strategy.staminaDrain,
      away: away.strategy.staminaDrain,
    },
  };
}
