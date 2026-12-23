// src/components/CashTransferMarketTab.tsx
// Bursa Beli / Jual Tunai — Terpisah sepenuhnya dari fitur Tukar Pemain (Barter)

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  Banknote,
  History,
  Search,
  Tag,
  TrendingUp,
} from 'lucide-react';
import { evaluateFinancialSoftLockStatus } from '../engine/balancingAndAntiExploitEngine';
import {
  CBA_CONSTANTS,
  type ClubCbaState,
  type DynastyPlayer,
} from '../engine/cbaCapAndDraftEngine';
import {
  buildMarketListingsForUser,
  computeRealisticTransferPrice,
  evaluateSquadPositionNeed,
  type CashMarketListing,
  type CashTransferTransactionRecord,
  type IncomingCashOffer,
} from '../engine/cashTransferMarketEngine';
import type { DynamicRivalryRecord } from '../engine/disputesAndRivalriesEngine';

interface CashTransferMarketTabProps {
  gamerClubId: string;
  gamerLeagueRank: number;
  aiClubs: Array<{
    id: string;
    name: string;
    leagueRank: number;
    cashBalance: number;
    roster: DynastyPlayer[];
  }>;
  cbaState: ClubCbaState;
  dynamicRivalries: DynamicRivalryRecord[];
  isTransferWindowOpen: boolean;
  listedPlayerIds: string[];
  incomingOffers: IncomingCashOffer[];
  transferHistory: CashTransferTransactionRecord[];
  onBuyPlayerCash: (params: {
    listing: CashMarketListing;
    offeredFeeMillions: number;
    offeredSalaryMillions?: number;
  }) => { accepted: boolean; counterOfferMillions?: number; message: string };
  onToggleListForSale: (playerId: string) => void;
  onQuickSellPlayer: (params: { player: DynastyPlayer; feeMillions: number }) => {
    success: boolean;
    message: string;
  };
  onRespondIncomingOffer: (offerId: string, accept: boolean) => {
    success: boolean;
    message: string;
  };
}

type CashMarketView = 'BUY' | 'SELL' | 'OFFERS' | 'HISTORY';

const POS_FILTERS = ['ALL', 'GK', 'CB', 'LB', 'RB', 'CDM', 'CM', 'CAM', 'LW', 'RW', 'ST'];

function formatEuroM(val: number): string {
  return `€${val.toFixed(2)}M`;
}

export const CashTransferMarketTab: React.FC<CashTransferMarketTabProps> = ({
  gamerLeagueRank,
  aiClubs,
  cbaState,
  dynamicRivalries,
  isTransferWindowOpen,
  listedPlayerIds,
  incomingOffers,
  transferHistory,
  onBuyPlayerCash,
  onToggleListForSale,
  onQuickSellPlayer,
  onRespondIncomingOffer,
}) => {
  const [view, setView] = useState<CashMarketView>('BUY');
  const [posFilter, setPosFilter] = useState<string>('ALL');
  const [query, setQuery] = useState<string>('');
  const [maxPrice, setMaxPrice] = useState<string>('');
  const [selectedListingId, setSelectedListingId] = useState<string | null>(null);
  const [bidInput, setBidInput] = useState<string>('');
  const [salaryInput, setSalaryInput] = useState<string>('');
  const [feedback, setFeedback] = useState<{
    tone: 'ok' | 'warn' | 'err';
    text: string;
  } | null>(null);

  const currentPayroll = useMemo(
    () =>
      cbaState.roster
        .filter((p) => !p.contract?.isTwoWay)
        .reduce((sum, p) => sum + (p.contract?.annualSalary ?? 0), 0),
    [cbaState.roster]
  );
  const capSpaceRemaining = Math.round((CBA_CONSTANTS.SECOND_APRON - currentPayroll) * 100) / 100;

  const treasury = cbaState.finances.treasuryCash;
  const activePendingOffers = useMemo(
    () => incomingOffers.filter((o) => o.status === 'PENDING'),
    [incomingOffers]
  );

  const listings = useMemo(
    () =>
      buildMarketListingsForUser({
        aiClubs,
        dynamicRivalries,
        positionFilter: posFilter,
        searchQuery: query,
        maxPrice: maxPrice ? Number(maxPrice) : undefined,
        limit: 40,
      }),
    [aiClubs, dynamicRivalries, posFilter, query, maxPrice]
  );

  const sellableRoster = useMemo(
    () =>
      [...cbaState.roster]
        .sort((a, b) => b.overall - a.overall)
        .map((p) => {
          const isListed = listedPlayerIds.includes(p.id);
          const valuation = computeRealisticTransferPrice({
            player: p,
            sellerLeagueRank: gamerLeagueRank,
            isListedForSale: isListed,
          });
          return { player: p, isListed, valuation };
        }),
    [cbaState.roster, listedPlayerIds, gamerLeagueRank]
  );

  const openBidModal = (listing: CashMarketListing) => {
    setSelectedListingId(listing.id);
    setBidInput(listing.valuation.askingPriceMillions.toFixed(2));
    setSalaryInput(listing.valuation.annualSalaryEstimate.toFixed(2));
    setFeedback(null);
  };

  const handleSubmitBid = (listing: CashMarketListing) => {
    const num = Number(bidInput);
    const sal = Number(salaryInput);
    if (!Number.isFinite(num) || num <= 0) {
      setFeedback({ tone: 'err', text: 'Masukkan nominal tawaran tunai yang valid.' });
      return;
    }
    const res = onBuyPlayerCash({
      listing,
      offeredFeeMillions: Math.round(num * 100) / 100,
      offeredSalaryMillions:
        Number.isFinite(sal) && sal > 0 ? Math.round(sal * 100) / 100 : undefined,
    });
    if (res.accepted) {
      setFeedback({ tone: 'ok', text: res.message });
      setSelectedListingId(null);
    } else if (typeof res.counterOfferMillions === 'number') {
      setBidInput(res.counterOfferMillions.toFixed(2));
      setFeedback({ tone: 'warn', text: res.message });
    } else {
      setFeedback({ tone: 'err', text: res.message });
    }
  };

  return (
    <div className="space-y-3">
      {/* Header Kas & Status Pasar */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/95 p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Banknote className="h-4 w-4 text-emerald-400" />
            <div>
              <h3 className="font-display text-sm font-extrabold text-white">
                Bursa Beli &amp; Jual Tunai
              </h3>
              <p className="text-[11px] text-slate-400">
                Harga mengikuti OVR, usia, potensi, sisa kontrak, cedera, &amp; rivalitas.
              </p>
            </div>
          </div>
          <div className="text-right font-mono tabular-nums">
            <div className="text-[10px] uppercase tracking-wider text-slate-400">
              Kas Klub
            </div>
            <div
              className={`text-sm font-extrabold ${
                treasury < 0 ? 'text-rose-300' : 'text-emerald-300'
              }`}
            >
              {formatEuroM(treasury)}
            </div>
          </div>
        </div>

        {(() => {
          const softLock = evaluateFinancialSoftLockStatus(treasury);
          const ffpSanction = cbaState.finances.activeFfpSanction ?? 'NONE';
          const ffpSpend = cbaState.finances.seasonTransferSpendMillions ?? 0;
          const ffpSales = cbaState.finances.seasonTransferSalesMillions ?? 0;
          const sellToBuyLeft = Math.max(0, Math.round((ffpSales - ffpSpend) * 100) / 100);
          return (
            <div className="mt-2.5 space-y-2">
              <div
                className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 text-[11px] font-semibold ${
                  isTransferWindowOpen
                    ? 'border-emerald-500/40 bg-emerald-950/35 text-emerald-200'
                    : 'border-amber-500/40 bg-amber-950/35 text-amber-200'
                }`}
              >
                <span>
                  {isTransferWindowOpen
                    ? '🟢 Bursa Transfer FIFA Dibuka (Pra-Musim / MW 19–20 / Offseason Stage 5)'
                    : '🔒 Bursa Transfer Antar-Klub FIFA Tertutup (Dibuka MW 19–20 & Offseason Stage 5)'}
                </span>
                <span className="font-mono text-[10px] text-slate-300">
                  Belanja {formatEuroM(ffpSpend)} · Jual {formatEuroM(ffpSales)}
                </span>
              </div>
              {ffpSanction === 'TRANSFER_EMBARGO' && (
                <div className="flex items-start gap-2 rounded-xl border border-rose-500/55 bg-rose-950/55 px-3 py-2 text-[11px] font-semibold text-rose-200">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                  <span>
                    Embargo Transfer FFP Aktif (1 Musim): Pembelian antar-klub dibekukan. Hanya Free Agent, Rookie Draft, &amp; promosi Reserve/Youth yang diizinkan.
                  </span>
                </div>
              )}
              {ffpSanction === 'SELL_TO_BUY' && (
                <div className="flex items-start gap-2 rounded-xl border border-amber-500/50 bg-amber-950/50 px-3 py-2 text-[11px] font-semibold text-amber-200">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                  <span>
                    Sanksi FFP Sell-to-Buy Aktif: Sisa ruang belanja tunai Anda{' '}
                    <strong className="font-mono text-white">
                      {formatEuroM(sellToBuyLeft)}
                    </strong>
                    . Jual pemain terlebih dahulu untuk menambah batas belanja.
                  </span>
                </div>
              )}
              {softLock.isTransferEmbargoActive && (
                <div className="flex items-start gap-2 rounded-xl border border-rose-500/50 bg-rose-950/50 px-3 py-2 text-[11px] font-semibold text-rose-200">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                  <span>{softLock.embargoReason}</span>
                </div>
              )}
            </div>
          );
        })()}

        <div className="mt-3 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
          {(
            [
              { id: 'BUY', label: 'Beli Pemain' },
              { id: 'SELL', label: 'Jual Pemain' },
              {
                id: 'OFFERS',
                label:
                  activePendingOffers.length > 0
                    ? `Tawaran (${activePendingOffers.length})`
                    : 'Tawaran Masuk',
              },
              { id: 'HISTORY', label: 'Riwayat Kas' },
            ] as Array<{ id: CashMarketView; label: string }>
          ).map((tab) => {
            const active = view === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setView(tab.id);
                  setFeedback(null);
                }}
                className={`min-h-[48px] rounded-xl border px-2 text-xs font-bold transition-colors ${
                  active
                    ? 'border-emerald-400 bg-emerald-500 text-slate-950'
                    : 'border-slate-700 bg-slate-800/80 text-slate-200 hover:bg-slate-700'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {feedback && (
        <div
          className={`rounded-xl border px-3 py-2.5 text-xs font-semibold ${
            feedback.tone === 'ok'
              ? 'border-emerald-500/45 bg-emerald-950/50 text-emerald-200'
              : feedback.tone === 'warn'
                ? 'border-amber-500/45 bg-amber-950/50 text-amber-200'
                : 'border-rose-500/45 bg-rose-950/50 text-rose-200'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* VIEW: BELI PEMAIN */}
      {view === 'BUY' && (
        <div className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900/95 p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
            <span>
              Skuad Utama: <strong className="text-white">{cbaState.roster.length}/{CBA_CONSTANTS.ROSTER_MAX}</strong>
            </span>
            <span>
              Sisa Ruang Cap:{' '}
              <strong
                className={`font-mono ${
                  capSpaceRemaining >= 0 ? 'text-emerald-300' : 'text-rose-300'
                }`}
              >
                {formatEuroM(capSpaceRemaining)}
              </strong>
            </span>
            <span className={isTransferWindowOpen ? 'font-bold text-emerald-300' : 'font-bold text-amber-300'}>
              {isTransferWindowOpen ? 'Jendela Transfer Terbuka' : 'Jendela Transfer Tertutup'}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <label className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari pemain / klub..."
                className="min-h-[48px] w-full rounded-xl border border-slate-700 bg-slate-950 pl-9 pr-3 text-xs text-white placeholder-slate-500 focus:border-emerald-400 focus:outline-none"
              />
            </label>
            <select
              value={posFilter}
              onChange={(e) => setPosFilter(e.target.value)}
              className="min-h-[48px] rounded-xl border border-slate-700 bg-slate-950 px-3 text-xs font-semibold text-white focus:border-emerald-400 focus:outline-none"
            >
              {POS_FILTERS.map((pos) => (
                <option key={pos} value={pos}>
                  {pos === 'ALL' ? 'Semua Posisi' : `Posisi ${pos}`}
                </option>
              ))}
            </select>
            <input
              type="number"
              min="0"
              step="1"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              placeholder="Maks. harga (€M)"
              className="min-h-[48px] rounded-xl border border-slate-700 bg-slate-950 px-3 text-xs text-white placeholder-slate-500 focus:border-emerald-400 focus:outline-none"
            />
          </div>

          {listings.length === 0 ? (
            <p className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 text-center text-xs text-slate-400">
              Tidak ada pemain yang cocok dengan saringan pencarian ini.
            </p>
          ) : (
            <div className="space-y-2">
              {listings.map((item) => {
                const isOpen = selectedListingId === item.id;
                const affordable = treasury >= item.valuation.askingPriceMillions;
                const posNeed = evaluateSquadPositionNeed(
                  cbaState.roster,
                  item.player.position
                );
                return (
                  <div
                    key={item.id}
                    className="space-y-2 rounded-xl border border-slate-800 bg-slate-950/80 p-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-200">
                            {item.player.position}
                          </span>
                          <span className="truncate text-xs font-extrabold text-white">
                            {item.player.name}
                          </span>
                          <span className="font-mono text-[11px] font-bold text-amber-300">
                            OVR {item.player.overall}
                          </span>
                          <span
                            className={`rounded border px-1.5 py-0.5 text-[9px] font-extrabold ${
                              posNeed.tag === 'KRITIS'
                                ? 'border-rose-500/45 bg-rose-500/15 text-rose-200'
                                : posNeed.tag === 'DIBUTUHKAN'
                                  ? 'border-amber-500/45 bg-amber-500/15 text-amber-200'
                                  : posNeed.tag === 'PADAT'
                                    ? 'border-slate-700 bg-slate-800 text-slate-400'
                                    : 'border-emerald-500/35 bg-emerald-500/10 text-emerald-200'
                            }`}
                          >
                            {posNeed.tag === 'KRITIS'
                              ? 'Butuh Kritis'
                              : posNeed.tag === 'DIBUTUHKAN'
                                ? 'Dibutuhkan'
                                : posNeed.tag === 'PADAT'
                                  ? 'Posisi Padat'
                                  : 'Cukup'}
                          </span>
                          {item.isRivalClub && (
                            <span className="rounded border border-rose-500/45 bg-rose-500/15 px-1.5 py-0.5 text-[9px] font-extrabold text-rose-200">
                              Rival
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 text-[11px] text-slate-400">
                          {item.sellerClubName} (#{item.sellerLeagueRank}) · Usia{' '}
                          {item.player.age} · Kontrak {item.player.contract.yearsRemaining} thn
                        </div>
                        {item.valuation.factorsLabel.length > 0 && (
                          <div className="mt-1 flex flex-wrap gap-1">
                            {item.valuation.factorsLabel.map((tag) => (
                              <span
                                key={tag}
                                className="rounded border border-slate-700/80 bg-slate-900/90 px-1.5 py-0.5 text-[10px] text-slate-300"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="shrink-0 text-right font-mono tabular-nums">
                        <div className="text-[10px] text-slate-400">Harga Minta</div>
                        <div
                          className={`text-sm font-extrabold ${
                            affordable ? 'text-emerald-300' : 'text-rose-300'
                          }`}
                        >
                          {formatEuroM(item.valuation.askingPriceMillions)}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          Gaji ~{formatEuroM(item.valuation.annualSalaryEstimate)}/thn
                        </div>
                      </div>
                    </div>

                    {isOpen ? (
                      <div className="space-y-2 border-t border-slate-800 pt-2">
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          <label className="block space-y-1">
                            <span className="text-[10px] font-bold text-slate-400">
                              Tahap 1: Biaya Transfer (€M)
                            </span>
                            <input
                              type="number"
                              min="0.2"
                              step="0.1"
                              value={bidInput}
                              onChange={(e) => setBidInput(e.target.value)}
                              className="min-h-[44px] w-full rounded-xl border border-emerald-500/45 bg-slate-900 px-3 font-mono text-xs font-bold text-white focus:outline-none"
                            />
                          </label>
                          <label className="block space-y-1">
                            <span className="text-[10px] font-bold text-slate-400">
                              Tahap 2: Gaji Pemain (€M/thn)
                            </span>
                            <input
                              type="number"
                              min="0.35"
                              step="0.1"
                              value={salaryInput}
                              onChange={(e) => setSalaryInput(e.target.value)}
                              className="min-h-[44px] w-full rounded-xl border border-sky-500/45 bg-slate-900 px-3 font-mono text-xs font-bold text-white focus:outline-none"
                            />
                          </label>
                        </div>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => handleSubmitBid(item)}
                            disabled={!isTransferWindowOpen || treasury < 0}
                            className="min-h-[48px] flex-1 rounded-xl bg-emerald-500 px-4 text-xs font-extrabold text-slate-950 disabled:opacity-45"
                          >
                            {treasury < 0
                              ? 'Embargo Kas Negatif'
                              : 'Ajukan Negosiasi 2 Tahap'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setSelectedListingId(null)}
                            className="min-h-[48px] rounded-xl border border-slate-700 bg-slate-800 px-3 text-xs font-bold text-slate-200"
                          >
                            Batal
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => openBidModal(item)}
                        disabled={
                          !isTransferWindowOpen ||
                          treasury < 0 ||
                          Boolean(item.valuation.transferBlockedReason)
                        }
                        className="min-h-[48px] w-full rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3 text-xs font-bold text-emerald-200 transition-colors hover:bg-emerald-500/25 disabled:cursor-not-allowed disabled:opacity-45"
                      >
                        {item.valuation.transferBlockedReason
                          ? 'Sedang Cedera Berat'
                          : treasury < 0
                            ? 'Embargo Kas Negatif'
                            : 'Ajukan Tawaran Beli'}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* VIEW: JUAL PEMAIN */}
      {view === 'SELL' && (
        <div className="space-y-2 rounded-2xl border border-slate-800 bg-slate-900/95 p-3.5">
          <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
            <span className="inline-flex items-center gap-1">
              <Tag className="h-3.5 w-3.5 text-amber-300" />
              Daftarkan ke bursa jual untuk memancing tawaran AI, atau jual cepat.
            </span>
            <span className="font-mono font-bold text-white">
              {listedPlayerIds.length} Dijual
            </span>
          </div>
          {sellableRoster.map(({ player, isListed, valuation }) => {
            const lockedByRosterMin = cbaState.roster.length <= 18;
            return (
              <div
                key={player.id}
                className={`space-y-2 rounded-xl border p-3 ${
                  isListed
                    ? 'border-amber-500/45 bg-amber-950/20'
                    : 'border-slate-800 bg-slate-950/75'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-200">
                        {player.position}
                      </span>
                      <span className="truncate text-xs font-extrabold text-white">
                        {player.name}
                      </span>
                      <span className="font-mono text-[11px] font-bold text-amber-300">
                        OVR {player.overall}
                      </span>
                      {isListed && (
                        <span className="rounded border border-amber-400/50 bg-amber-500/20 px-1.5 py-0.5 text-[9px] font-extrabold text-amber-200">
                          Daftar Jual
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-400">
                      Usia {player.age} · Gaji {formatEuroM(player.contract.annualSalary)} · Sisa{' '}
                      {player.contract.yearsRemaining} thn
                    </div>
                    {valuation.factorsLabel.length > 0 && (
                      <div className="mt-1 flex flex-wrap gap-1">
                        {valuation.factorsLabel.map((tag) => (
                          <span
                            key={tag}
                            className="rounded border border-slate-700/80 bg-slate-900 px-1.5 py-0.5 text-[10px] text-slate-300"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="shrink-0 text-right font-mono tabular-nums">
                    <div className="text-[10px] text-slate-400">Valuasi Pasar</div>
                    <div className="text-sm font-extrabold text-emerald-300">
                      {formatEuroM(valuation.fairValueMillions)}
                    </div>
                    <div className="text-[10px] text-amber-300">
                      Jual Cepat: {formatEuroM(valuation.quickSellPriceMillions)}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => onToggleListForSale(player.id)}
                    className={`min-h-[48px] rounded-xl border px-3 text-xs font-bold ${
                      isListed
                        ? 'border-slate-600 bg-slate-800 text-slate-100'
                        : 'border-amber-500/45 bg-amber-500/15 text-amber-200'
                    }`}
                  >
                    {isListed ? 'Tarik dari Daftar Jual' : 'Pasang Daftar Jual'}
                  </button>
                  <button
                    type="button"
                    disabled={
                      !isTransferWindowOpen ||
                      lockedByRosterMin ||
                      Boolean(valuation.transferBlockedReason)
                    }
                    onClick={() => {
                      const res = onQuickSellPlayer({
                        player,
                        feeMillions: valuation.quickSellPriceMillions,
                      });
                      setFeedback({
                        tone: res.success ? 'ok' : 'err',
                        text: res.message,
                      });
                    }}
                    className="min-h-[48px] rounded-xl border border-emerald-500/45 bg-emerald-500/15 px-3 text-xs font-bold text-emerald-200 disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    Jual Cepat ({formatEuroM(valuation.quickSellPriceMillions)})
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* VIEW: TAWARAN MASUK */}
      {view === 'OFFERS' && (
        <div className="space-y-2 rounded-2xl border border-slate-800 bg-slate-900/95 p-3.5">
          {activePendingOffers.length === 0 ? (
            <p className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 text-center text-xs text-slate-400">
              Belum ada tawaran pembelian tunai yang masuk pekan ini. Pasang pemain di Daftar Jual atau lanjutkan pekan saat bursa terbuka.
            </p>
          ) : (
            activePendingOffers.map((offer) => (
              <div
                key={offer.id}
                className="space-y-2 rounded-xl border border-sky-500/40 bg-slate-950/85 p-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-sky-300">
                      <TrendingUp className="h-3 w-3" />
                      Tawaran Resmi · {offer.buyerClubName}
                    </div>
                    <div className="mt-0.5 text-sm font-extrabold text-white">
                      {offer.playerName}{' '}
                      <span className="font-mono text-xs text-amber-300">
                        ({offer.position} · OVR {offer.overall})
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-300">{offer.note}</p>
                  </div>
                  <div className="text-right font-mono tabular-nums">
                    <div className="text-[10px] text-slate-400">Nilai Tawaran</div>
                    <div className="text-sm font-extrabold text-emerald-300">
                      {formatEuroM(offer.offerAmountMillions)}
                    </div>
                    <div className="text-[10px] text-slate-400">
                      Pasar: {formatEuroM(offer.fairValueMillions)}
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const res = onRespondIncomingOffer(offer.id, true);
                      setFeedback({
                        tone: res.success ? 'ok' : 'err',
                        text: res.message,
                      });
                    }}
                    className="min-h-[48px] rounded-xl bg-emerald-500 px-3 text-xs font-extrabold text-slate-950"
                  >
                    Terima &amp; Jual
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const res = onRespondIncomingOffer(offer.id, false);
                      setFeedback({
                        tone: 'warn',
                        text: res.message,
                      });
                    }}
                    className="min-h-[48px] rounded-xl border border-rose-500/45 bg-rose-500/15 px-3 text-xs font-bold text-rose-200"
                  >
                    Tolak Tawaran
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* VIEW: RIWAYAT KAS */}
      {view === 'HISTORY' && (
        <div className="space-y-2 rounded-2xl border border-slate-800 bg-slate-900/95 p-3.5">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-200">
            <History className="h-4 w-4 text-slate-400" />
            Catatan Transaksi Beli / Jual Tunai
          </div>
          {transferHistory.length === 0 ? (
            <p className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 text-center text-xs text-slate-400">
              Belum ada transaksi pembelian atau penjualan tunai tercatat.
            </p>
          ) : (
            <div className="space-y-1.5">
              {transferHistory.map((tx) => {
                const isBuy = tx.direction === 'BUY';
                return (
                  <div
                    key={tx.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/75 px-3 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        {isBuy ? (
                          <ArrowDownLeft className="h-3.5 w-3.5 shrink-0 text-rose-300" />
                        ) : (
                          <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-emerald-300" />
                        )}
                        <span className="truncate font-bold text-white">
                          {tx.playerName}
                        </span>
                        <span className="font-mono text-[10px] text-slate-400">
                          {tx.position}
                        </span>
                      </div>
                      <div className="truncate text-[10px] text-slate-400">
                        {isBuy ? 'Dari' : 'Ke'} {tx.counterpartyClubName} · Musim {tx.season} Pekan {tx.week}
                      </div>
                    </div>
                    <div
                      className={`shrink-0 font-mono text-xs font-extrabold tabular-nums ${
                        isBuy ? 'text-rose-300' : 'text-emerald-300'
                      }`}
                    >
                      {isBuy ? '-' : '+'}
                      {formatEuroM(tx.feeMillions)}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
