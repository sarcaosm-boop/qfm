// ============================================================================
// BEGINNER TIPS & CONTEXTUAL FLASH NEWS ENGINE
// Game: Quantum Pitch: Football Tactic Sim | Developer: RIP: Rest in Passive
// File: src/data/beginnerTipsAndFlashNews.ts
// ============================================================================

export type ActiveScreenContext =
  | 'DRAFT_ROOM'
  | 'HOME'
  | 'SQUAD'
  | 'MATCH'
  | 'COMPETITION'
  | 'CLUB_OFFICE';

export interface BeginnerTipItem {
  id: string;
  context: ActiveScreenContext | 'GENERAL';
  badge: string;
  text: string;
}

export const BEGINNER_TIPS_CATALOG: BeginnerTipItem[] = [
  {
    id: 'tip_draft_01',
    context: 'DRAFT_ROOM',
    badge: 'Tips Draft',
    text: 'Gunakan filter posisi (GK, CB, ST, Pelatih) di atas untuk menyeimbangkan 25 pemain Skuad Utama. Pastikan Anda merekrut minimal 2 Kiper (GK) dan 1 Pelatih Kepala.',
  },
  {
    id: 'tip_draft_02',
    context: 'DRAFT_ROOM',
    badge: 'Tips Draft',
    text: 'Setelah 26 putaran Skuad Utama selesai, 18 pemain Tim Cadangan akan otomatis diisi oleh sistem sehingga Anda tidak perlu memilih satu per satu.',
  },
  {
    id: 'tip_squad_01',
    context: 'SQUAD',
    badge: 'Tips Lineup',
    text: 'Ketuk nama pemain mana pun di daftar Inti (11) untuk langsung memunculkan daftar pengganti yang cocok dengan posisi tersebut.',
  },
  {
    id: 'tip_squad_02',
    context: 'SQUAD',
    badge: 'Tips Kebugaran',
    text: 'Pemain dengan kebugaran di bawah 75% berisiko cedera saat bertanding. Istirahatkan di bangku cadangan atau turunkan sementara ke Tim Cadangan.',
  },
  {
    id: 'tip_squad_03',
    context: 'SQUAD',
    badge: 'Tips Kekompakan',
    text: 'Memasang beberapa pemain dari tim nasional yang sama di Starting XI meningkatkan kekompakan tim dan akurasi kombinasi umpan di lapangan.',
  },
  {
    id: 'tip_home_01',
    context: 'HOME',
    badge: 'Tips Kalender',
    text: 'Tidak semua pekan berisi pertandingan liga. Pada pekan Pra-Musim, Jeda Tengah Musim, atau Libur, tekan Lanjut Pekan setelah selesai mengatur tim.',
  },
  {
    id: 'tip_home_02',
    context: 'HOME',
    badge: 'Tips Pemandu Bakat',
    text: 'Potensi pemain muda sengaja dirahasiakan. Pantau kartu Kabar Media untuk melihat pemain U-21 mana yang dipuji pengamat sebagai bakat masa depan.',
  },
  {
    id: 'tip_office_01',
    context: 'CLUB_OFFICE',
    badge: 'Tips Anggaran',
    text: 'Jaga total gaji Skuad Utama di bawah Batas Gaji Liga (€85,0 Juta) agar terhindar dari denda pajak kemewahan. Gaji Tim Cadangan tidak memotong batas ini.',
  },
  {
    id: 'tip_office_02',
    context: 'CLUB_OFFICE',
    badge: 'Tips Presiden',
    text: 'Perhatikan sifat Presiden Klub sebelum melakukan transfer besar—Presiden tipe Akuntan Ketat akan menolak transaksi yang menembus batas pajak gaji.',
  },
  {
    id: 'tip_match_01',
    context: 'MATCH',
    badge: 'Tips Pertandingan',
    text: 'Gunakan tombol Jeda & Taktik di babak kedua untuk mengganti pemain yang kelelahan (maksimal 5 pergantian) atau merapatkan pertahanan saat unggul.',
  },
  {
    id: 'tip_comp_01',
    context: 'COMPETITION',
    badge: 'Tips Liga Cadangan',
    text: 'Liga Cadangan berjalan otomatis setiap pekan pertandingan utama. Pemain muda yang rutin mendapat rating tinggi di sana akan mengalami kenaikan kemampuan.',
  },
];

export const BEGINNER_QUICK_GUIDE_SECTIONS: Array<{
  title: string;
  summary: string;
}> = [
  {
    title: '1. Memulai Karier (Draft vs Original)',
    summary:
      'Pilih Draft (Fantasy Game) jika ingin membangun tim dari nol bersama 19 klub lain, atau Original Bawaan Game untuk langsung melatih skuad asli klub.',
  },
  {
    title: '2. Mengatur Susunan Laga & Posisi',
    summary:
      'Buka tab Skuad -> Susunan Laga. Ketuk pemain pada daftar Inti (11) untuk memilih pengganti yang sesuai posisinya.',
  },
  {
    title: '3. Menjaga Kebugaran & Skuad 25 + 25',
    summary:
      'Skuad Utama maksimal berisi 25 pemain dan Tim Cadangan maksimal 25 pemain. Gunakan tombol Turunkan/Panggil untuk merotasi pemain muda atau pemulihan cedera.',
  },
  {
    title: '4. Memahami Kalender 52 Pekan & Transfer',
    summary:
      'Kompetisi berjalan 52 pekan setahun. Bursa transfer hanya terbuka pada Pra-Musim (Juli–Agustus) dan Tengah Musim (Januari).',
  },
  {
    title: '5. Batas Gaji Liga (€85,0 Juta)',
    summary:
      'Pastikan total gaji Skuad Utama tetap sehat di bawah €85,0 Juta agar kas klub stabil dan hubungan dengan Presiden Klub tetap harmonis.',
  },
  {
    title: '6. Membaca Sifat & Berita Media',
    summary:
      'Presiden Klub, Pelatih, dan Pemain memiliki sifat (trait) yang bisa bertambah atau hilang. Pantau Kabar Media untuk mengetahui perkembangan bakat muda.',
  },
];

export function getContextualBeginnerTips(params: {
  context: ActiveScreenContext;
  lowStaminaCount?: number;
  isOverSalaryCap?: boolean;
  isTransferWindowOpen?: boolean;
}): BeginnerTipItem[] {
  const {
    context,
    lowStaminaCount = 0,
    isOverSalaryCap = false,
    isTransferWindowOpen = false,
  } = params;

  const urgentTips: BeginnerTipItem[] = [];

  if (lowStaminaCount >= 3) {
    urgentTips.push({
      id: 'urgent_stamina',
      context: 'SQUAD',
      badge: 'Saran Asisten',
      text: `Ada ${lowStaminaCount} pemain inti dengan stamina di bawah 75%. Segera lakukan rotasi di tab Skuad agar terhindar dari cedera.`,
    });
  }

  if (isOverSalaryCap) {
    urgentTips.push({
      id: 'urgent_cap',
      context: 'CLUB_OFFICE',
      badge: 'Peringatan Anggaran',
      text: 'Total gaji Skuad Utama melewati €85,0 Juta. Pertimbangkan melepas pemain bergaji tinggi atau pertukaran pemain saat bursa dibuka.',
    });
  }

  if (isTransferWindowOpen) {
    urgentTips.push({
      id: 'urgent_transfer',
      context: 'CLUB_OFFICE',
      badge: 'Bursa Dibuka',
      text: 'Bursa transfer sedang dibuka! Buka Kantor Klub -> Transfer untuk merekrut pemain bebas atau mengajukan pertukaran dengan klub lain.',
    });
  }

  const contextMatches = BEGINNER_TIPS_CATALOG.filter(
    (t) => t.context === context
  );
  const others = BEGINNER_TIPS_CATALOG.filter((t) => t.context !== context);

  return [...urgentTips, ...contextMatches, ...others];
}
