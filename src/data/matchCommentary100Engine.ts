// ============================================================================
// TAHAP 4A: 100 EXPRESSIVE ENGLISH MATCH COMMENTARY MODELS & MOMENTUM ENGINE
// (Broadcast Drama + Live Match Ticker with Real-Time Logical Consequences)
// Game: Quantum Pitch: Football Tactic Sim | Developer: RIP: Rest in Passive
// File: src/data/matchCommentary100Engine.ts
// ============================================================================

export type MatchCommentaryEventType =
  | 'GOAL_OPEN_PLAY'
  | 'GOAL_SET_PIECE'
  | 'BIG_CHANCE_MISSED'
  | 'KEEPER_SAVE'
  | 'DEFENSIVE_INTERVENTION'
  | 'MIDFIELD_CONTROL'
  | 'DRIBBLE_WING_PLAY'
  | 'PRESSING_TURNOVER'
  | 'FOUL_CARD_VAR'
  | 'KICKOFF_HALFTIME_FULLTIME';

export type CommentaryIntensity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CLIMAX';

export interface LogicalCommentaryEffect {
  momentumDelta: number; // -15 s/d +15 (memengaruhi xG & aliran serangan menit berikutnya)
  crowdEnergyDelta: number; // -8 s/d +12 (memengaruhi atmosfer stadion)
  actorConfidenceDelta: number; // -0.30 s/d +0.35 (memengaruhi rating & ketenangan pemain)
  actorStaminaDelta: number; // -1.5 s/d +0.5 (konsumsi energi ekstra atau lonjakan adrenalin)
  opponentComposureDelta: number; // -10 s/d +6 (memengaruhi organisasi pertahanan lawan)
}

export interface MatchCommentaryTemplate {
  id: string;
  eventType: MatchCommentaryEventType;
  intensity: CommentaryIntensity;
  commentary: string; // Token: {minute}, {team}, {opponent}, {player}, {secondary}, {score}
  consequenceNote: string;
  effect: LogicalCommentaryEffect;
}

export interface RenderedMatchCommentaryLine {
  id: string;
  templateId: string;
  minute: number;
  eventType: MatchCommentaryEventType;
  intensity: CommentaryIntensity;
  text: string;
  consequenceNote: string;
  effect: LogicalCommentaryEffect;
  isUserTeamAction: boolean;
}

export interface LiveMatchMomentumState {
  userMomentum: number; // -50 s/d +50 (0 = seimbang)
  stadiumEnergy: number; // 15 s/d 100
  opponentComposure: number; // 20 s/d 100
  usedTemplateIds: string[];
}

export const MASTER_100_MATCH_COMMENTARY: MatchCommentaryTemplate[] = [
  // ==========================================================================
  // 1. GOAL_OPEN_PLAY (CMT_001 - CMT_010)
  // ==========================================================================
  {
    id: 'CMT_001',
    eventType: 'GOAL_OPEN_PLAY',
    intensity: 'CLIMAX',
    commentary: 'OH, WHAT A GOAL! {player} glides onto the pass from {secondary} and buries it into the bottom corner! {team} lead {score} in minute {minute}!',
    consequenceNote: 'Gol permainan terbuka mengangkat momentum tim dan mengguncang lini belakang lawan.',
    effect: { momentumDelta: 14, crowdEnergyDelta: 12, actorConfidenceDelta: 0.35, actorStaminaDelta: 0.4, opponentComposureDelta: -9 },
  },
  {
    id: 'CMT_002',
    eventType: 'GOAL_OPEN_PLAY',
    intensity: 'CLIMAX',
    commentary: 'IT IS IN! Clinical, ruthless, utterly devastating from {player}! One touch to steady, second touch rips past the keeper — {score}!',
    consequenceNote: 'Penyelesaian klinis menekan mental bertahan lawan dan memanaskan gemuruh stadion.',
    effect: { momentumDelta: 13, crowdEnergyDelta: 11, actorConfidenceDelta: 0.32, actorStaminaDelta: 0.3, opponentComposureDelta: -8 },
  },
  {
    id: 'CMT_003',
    eventType: 'GOAL_OPEN_PLAY',
    intensity: 'CLIMAX',
    commentary: 'SENSATIONAL TEAM MOVE! {secondary} threads the eye of a needle and {player} sweeps it home! Pure football artistry from {team}! {score}!',
    consequenceNote: 'Kombinasi umpan cepat memperkuat ritme serangan dan energi tribun.',
    effect: { momentumDelta: 15, crowdEnergyDelta: 12, actorConfidenceDelta: 0.34, actorStaminaDelta: 0.4, opponentComposureDelta: -10 },
  },
  {
    id: 'CMT_004',
    eventType: 'GOAL_OPEN_PLAY',
    intensity: 'CLIMAX',
    commentary: 'STOP WHAT YOU ARE DOING! {player} unleashes a blistering strike from outside the box — top bins! The roof has blown off for {team}! {score}!',
    consequenceNote: 'Tembakan jarak jauh spektakuler memicu lonjakan kepercayaan diri seluruh tim.',
    effect: { momentumDelta: 15, crowdEnergyDelta: 12, actorConfidenceDelta: 0.35, actorStaminaDelta: 0.3, opponentComposureDelta: -10 },
  },
  {
    id: 'CMT_005',
    eventType: 'GOAL_OPEN_PLAY',
    intensity: 'CLIMAX',
    commentary: 'LIGHTNING COUNTERATTACK! {team} race from box to box in seconds, {secondary} slides it across and {player} finishes with ice in his veins! {score}!',
    consequenceNote: 'Serangan balik kilat menghukum garis tinggi lawan dan menggeser kontrol laga.',
    effect: { momentumDelta: 14, crowdEnergyDelta: 10, actorConfidenceDelta: 0.30, actorStaminaDelta: -0.2, opponentComposureDelta: -9 },
  },
  {
    id: 'CMT_006',
    eventType: 'GOAL_OPEN_PLAY',
    intensity: 'CLIMAX',
    commentary: 'HE HAS DANCED THROUGH THE ENTIRE DEFENCE! {player} drops a shoulder, leaves two defenders chasing shadows, and clips it home! {score}!',
    consequenceNote: 'Aksi individu brilian meruntuhkan konsentrasi bek lawan.',
    effect: { momentumDelta: 14, crowdEnergyDelta: 12, actorConfidenceDelta: 0.35, actorStaminaDelta: -0.3, opponentComposureDelta: -10 },
  },
  {
    id: 'CMT_007',
    eventType: 'GOAL_OPEN_PLAY',
    intensity: 'CLIMAX',
    commentary: 'DELIGHTFUL CHIP! The keeper rushed out and {player} simply floated it over him like a whisper in the night! {team} strike — {score}!',
    consequenceNote: 'Ketenangan tinggi di depan gawang menaikkan moral penyerang secara signifikan.',
    effect: { momentumDelta: 13, crowdEnergyDelta: 10, actorConfidenceDelta: 0.33, actorStaminaDelta: 0.3, opponentComposureDelta: -8 },
  },
  {
    id: 'CMT_008',
    eventType: 'GOAL_OPEN_PLAY',
    intensity: 'CLIMAX',
    commentary: 'BACK OF THE NET! Crisp low cutback from {secondary}, arriving right on cue is {player} to smash it past a helpless {opponent} backline! {score}!',
    consequenceNote: 'Umpan tarik akurat membongkar blok rendah lawan.',
    effect: { momentumDelta: 13, crowdEnergyDelta: 10, actorConfidenceDelta: 0.30, actorStaminaDelta: 0.2, opponentComposureDelta: -8 },
  },
  {
    id: 'CMT_009',
    eventType: 'GOAL_OPEN_PLAY',
    intensity: 'CLIMAX',
    commentary: 'MAGICAL FIRST-TIME VOLLEY! {player} meets the dropping ball cleanly and fires an unstoppable rocket inside the far post! {score}!',
    consequenceNote: 'Gol voli dramatis menyalakan euforia suporter di stadion.',
    effect: { momentumDelta: 15, crowdEnergyDelta: 12, actorConfidenceDelta: 0.35, actorStaminaDelta: 0.2, opponentComposureDelta: -9 },
  },
  {
    id: 'CMT_010',
    eventType: 'GOAL_OPEN_PLAY',
    intensity: 'CLIMAX',
    commentary: 'PURE POACHER INSTINCT! {player} reacted quickest in the six-yard box, stabbing the loose ball over the line in minute {minute}! {score}!',
    consequenceNote: 'Reaksi cepat di kotak penalti membuat pertahanan lawan makin panik.',
    effect: { momentumDelta: 12, crowdEnergyDelta: 10, actorConfidenceDelta: 0.28, actorStaminaDelta: 0.3, opponentComposureDelta: -7 },
  },

  // ==========================================================================
  // 2. GOAL_SET_PIECE (CMT_011 - CMT_020)
  // ==========================================================================
  {
    id: 'CMT_011',
    eventType: 'GOAL_SET_PIECE',
    intensity: 'CLIMAX',
    commentary: 'TOWERING HEADER! {player} climbs above everyone from the {secondary} corner and powers it downward into the net! {team} strike — {score}!',
    consequenceNote: 'Keunggulan bola mati menekan organisasi zonal marking lawan.',
    effect: { momentumDelta: 13, crowdEnergyDelta: 11, actorConfidenceDelta: 0.32, actorStaminaDelta: 0.2, opponentComposureDelta: -9 },
  },
  {
    id: 'CMT_012',
    eventType: 'GOAL_SET_PIECE',
    intensity: 'CLIMAX',
    commentary: 'BEND IT LIKE A MASTER! {player} curls the free kick right over the wall and kisses the stanchion! Pure perfection for {team}! {score}!',
    consequenceNote: 'Eksekusi tendangan bebas akurat menaikkan atmosfer stadion secara instan.',
    effect: { momentumDelta: 14, crowdEnergyDelta: 12, actorConfidenceDelta: 0.35, actorStaminaDelta: 0.4, opponentComposureDelta: -9 },
  },
  {
    id: 'CMT_013',
    eventType: 'GOAL_SET_PIECE',
    intensity: 'CLIMAX',
    commentary: 'ICE COLD FROM THE SPOT! {player} sends the goalkeeper the wrong way and calmly rolls home the penalty! {score} in minute {minute}!',
    consequenceNote: 'Gol penalti tenang mengendalikan tekanan laga dan memukul mental lawan.',
    effect: { momentumDelta: 12, crowdEnergyDelta: 10, actorConfidenceDelta: 0.30, actorStaminaDelta: 0.3, opponentComposureDelta: -8 },
  },
  {
    id: 'CMT_014',
    eventType: 'GOAL_SET_PIECE',
    intensity: 'CLIMAX',
    commentary: 'STRAIGHT OFF THE TRAINING GROUND! Clever short corner, whipped delivery by {secondary}, and {player} glances it home unchallenged! {score}!',
    consequenceNote: 'Skema bola mati terlatih membuktikan kesiapan taktik staf pelatih.',
    effect: { momentumDelta: 13, crowdEnergyDelta: 10, actorConfidenceDelta: 0.30, actorStaminaDelta: 0.3, opponentComposureDelta: -8 },
  },
  {
    id: 'CMT_015',
    eventType: 'GOAL_SET_PIECE',
    intensity: 'CLIMAX',
    commentary: 'CHAOS IN THE BOX AND {player} STABS IT HOME! {opponent} failed to clear the set piece and {team} punish them mercilessly! {score}!',
    consequenceNote: 'Kemelut bola mati yang berbuah gol merusak koordinasi lini belakang lawan.',
    effect: { momentumDelta: 12, crowdEnergyDelta: 9, actorConfidenceDelta: 0.27, actorStaminaDelta: 0.1, opponentComposureDelta: -8 },
  },
  {
    id: 'CMT_016',
    eventType: 'GOAL_SET_PIECE',
    intensity: 'CLIMAX',
    commentary: 'NEAR-POST BULLET! {player} darts ahead of his marker and flicks the {secondary} corner inside the upright! {score}!',
    consequenceNote: 'Pergerakan agresif di tiang dekat membuat lawan kehilangan kontrol duel udara.',
    effect: { momentumDelta: 13, crowdEnergyDelta: 10, actorConfidenceDelta: 0.30, actorStaminaDelta: 0.1, opponentComposureDelta: -8 },
  },
  {
    id: 'CMT_017',
    eventType: 'GOAL_SET_PIECE',
    intensity: 'CLIMAX',
    commentary: 'THUNDEROUS PENALTY! No subtlety needed — {player} hammers it straight into the roof of the net! {team} roar to {score}!',
    consequenceNote: 'Tendangan keras dari titik putih menunjukkan determinasi tinggi skuad.',
    effect: { momentumDelta: 13, crowdEnergyDelta: 11, actorConfidenceDelta: 0.31, actorStaminaDelta: 0.3, opponentComposureDelta: -8 },
  },
  {
    id: 'CMT_018',
    eventType: 'GOAL_SET_PIECE',
    intensity: 'CLIMAX',
    commentary: 'BACK-POST SPECIAL! Everyone missed the floating free kick except {player}, arriving late to nod it cleanly home! {score}!',
    consequenceNote: 'Celah penjagaan di tiang jauh berhasil dieksploitasi dengan sempurna.',
    effect: { momentumDelta: 12, crowdEnergyDelta: 10, actorConfidenceDelta: 0.29, actorStaminaDelta: 0.2, opponentComposureDelta: -7 },
  },
  {
    id: 'CMT_019',
    eventType: 'GOAL_SET_PIECE',
    intensity: 'CLIMAX',
    commentary: 'UNDER THE WALL! Cheeky genius from {player} on the free kick — the defenders jumped and the ball whistled underneath! {score}!',
    consequenceNote: 'Kecerdikan bola mati mengguncang rasa percaya diri kiper lawan.',
    effect: { momentumDelta: 14, crowdEnergyDelta: 11, actorConfidenceDelta: 0.34, actorStaminaDelta: 0.3, opponentComposureDelta: -9 },
  },
  {
    id: 'CMT_020',
    eventType: 'GOAL_SET_PIECE',
    intensity: 'CLIMAX',
    commentary: 'SECOND PHASE MASTERCLASS! The initial corner was nodded back across goal and {player} volleyed it cleanly into the corner! {score}!',
    consequenceNote: 'Tekanan lanjutan usai bola mati memaksa lawan bertahan jauh ke dalam.',
    effect: { momentumDelta: 13, crowdEnergyDelta: 10, actorConfidenceDelta: 0.30, actorStaminaDelta: 0.1, opponentComposureDelta: -8 },
  },

  // ==========================================================================
  // 3. BIG_CHANCE_MISSED (CMT_021 - CMT_030)
  // ==========================================================================
  {
    id: 'CMT_021',
    eventType: 'BIG_CHANCE_MISSED',
    intensity: 'HIGH',
    commentary: 'OH, HOW HAS {player} MISSED THAT?! Clear sight of goal in minute {minute}, yet the effort drifts agonisingly wide!',
    consequenceNote: 'Peluang emas yang terbuang membuat ketegangan di lapangan meningkat.',
    effect: { momentumDelta: -5, crowdEnergyDelta: -4, actorConfidenceDelta: -0.18, actorStaminaDelta: -0.4, opponentComposureDelta: 4 },
  },
  {
    id: 'CMT_022',
    eventType: 'BIG_CHANCE_MISSED',
    intensity: 'HIGH',
    commentary: 'OFF THE CROSSBAR!! {player} rattles the woodwork with a ferocious strike! Inches away from blowing the stadium apart!',
    consequenceNote: 'Bola menghantam mistar — ancaman serius yang masih membuat lawan gemetar.',
    effect: { momentumDelta: 3, crowdEnergyDelta: 6, actorConfidenceDelta: -0.05, actorStaminaDelta: -0.4, opponentComposureDelta: -5 },
  },
  {
    id: 'CMT_023',
    eventType: 'BIG_CHANCE_MISSED',
    intensity: 'HIGH',
    commentary: 'HE HAS BLAZED IT OVER! Great build-up by {team}, golden chance inside the area, but {player} leaned back and fired high into the stands.',
    consequenceNote: 'Tembakan melambung memberi napas lega bagi barisan belakang lawan.',
    effect: { momentumDelta: -4, crowdEnergyDelta: -3, actorConfidenceDelta: -0.15, actorStaminaDelta: -0.3, opponentComposureDelta: 3 },
  },
  {
    id: 'CMT_024',
    eventType: 'BIG_CHANCE_MISSED',
    intensity: 'HIGH',
    commentary: 'HEART IN MOUTH MOMENT! {player} stretched at the back post but could only steer the cross just past the upright!',
    consequenceNote: 'Serangan nyaris berbuah gol menjaga tekanan tetap hidup di kotak penalti lawan.',
    effect: { momentumDelta: 1, crowdEnergyDelta: 2, actorConfidenceDelta: -0.08, actorStaminaDelta: -0.5, opponentComposureDelta: -2 },
  },
  {
    id: 'CMT_025',
    eventType: 'BIG_CHANCE_MISSED',
    intensity: 'HIGH',
    commentary: 'BIG CHANCE GONE BEGGING! One-on-one in minute {minute}, {player} tried to place the curler and dragged it wide of the mark.',
    consequenceNote: 'Kegagalan duel satu lawan satu sempat menurunkan kepercayaan diri penyerang.',
    effect: { momentumDelta: -5, crowdEnergyDelta: -4, actorConfidenceDelta: -0.20, actorStaminaDelta: -0.5, opponentComposureDelta: 5 },
  },
  {
    id: 'CMT_026',
    eventType: 'BIG_CHANCE_MISSED',
    intensity: 'HIGH',
    commentary: 'SMASHED AGAINST THE UPRIGHT!! The post is still shaking after that thunderbolt from {player}! How did that stay out?!',
    consequenceNote: 'Tiang gawang menyelamatkan lawan, tetapi energi stadion langsung melonjak.',
    effect: { momentumDelta: 4, crowdEnergyDelta: 7, actorConfidenceDelta: -0.04, actorStaminaDelta: -0.4, opponentComposureDelta: -5 },
  },
  {
    id: 'CMT_027',
    eventType: 'BIG_CHANCE_MISSED',
    intensity: 'HIGH',
    commentary: 'FREE HEADER MISSED! {player} won the aerial battle completely unmarked, yet bounced the header just over the bar!',
    consequenceNote: 'Peluang udara terbuka terlewat namun menandakan celah pertahanan lawan.',
    effect: { momentumDelta: -3, crowdEnergyDelta: -2, actorConfidenceDelta: -0.14, actorStaminaDelta: -0.4, opponentComposureDelta: 2 },
  },
  {
    id: 'CMT_028',
    eventType: 'BIG_CHANCE_MISSED',
    intensity: 'HIGH',
    commentary: 'SO CLOSE FOR {team}! A curling strike from {player} whistles past the top corner with the goalkeeper rooted to the spot.',
    consequenceNote: 'Ancaman jarak jauh memaksa lawan memperketat ruang tembak.',
    effect: { momentumDelta: 2, crowdEnergyDelta: 3, actorConfidenceDelta: 0.02, actorStaminaDelta: -0.3, opponentComposureDelta: -3 },
  },
  {
    id: 'CMT_029',
    eventType: 'BIG_CHANCE_MISSED',
    intensity: 'HIGH',
    commentary: 'HESITATION PROVED COSTLY! {player} had space to shoot early in minute {minute}, took an extra touch, and scuffed it harmlessly wide.',
    consequenceNote: 'Keraguan sesaat memberi kesempatan lawan memulihkan bentuk pertahanan.',
    effect: { momentumDelta: -4, crowdEnergyDelta: -3, actorConfidenceDelta: -0.16, actorStaminaDelta: -0.3, opponentComposureDelta: 4 },
  },
  {
    id: 'CMT_030',
    eventType: 'BIG_CHANCE_MISSED',
    intensity: 'HIGH',
    commentary: 'SIDE NETTING! Half the stadium thought {player} had scored — but the thunderous half-volley clipped the outside of the net!',
    consequenceNote: 'Peluang tajam mengundang gemuruh tribun meski skor belum berubah.',
    effect: { momentumDelta: 2, crowdEnergyDelta: 4, actorConfidenceDelta: -0.05, actorStaminaDelta: -0.3, opponentComposureDelta: -2 },
  },

  // ==========================================================================
  // 4. KEEPER_SAVE (CMT_031 - CMT_040)
  // ==========================================================================
  {
    id: 'CMT_031',
    eventType: 'KEEPER_SAVE',
    intensity: 'HIGH',
    commentary: 'WHAT A SAVE!! {player} launches himself sideways like a flying panther to tip {secondary}\'s rocket around the post!',
    consequenceNote: 'Penyelamatan spektakuler menjaga skor dan membangkitkan semangat tim bertahan.',
    effect: { momentumDelta: 9, crowdEnergyDelta: 8, actorConfidenceDelta: 0.25, actorStaminaDelta: -0.5, opponentComposureDelta: -5 },
  },
  {
    id: 'CMT_032',
    eventType: 'KEEPER_SAVE',
    intensity: 'HIGH',
    commentary: 'REFLEXES OF STEEL! Point-blank effort from {secondary} somehow clawed off the line by {player} in minute {minute}!',
    consequenceNote: 'Aksi heroik kiper di jarak dekat membuat penyerang lawan frustrasi.',
    effect: { momentumDelta: 10, crowdEnergyDelta: 9, actorConfidenceDelta: 0.28, actorStaminaDelta: -0.4, opponentComposureDelta: -6 },
  },
  {
    id: 'CMT_033',
    eventType: 'KEEPER_SAVE',
    intensity: 'HIGH',
    commentary: 'COMMANDING 1V1 STOP! {player} spreads himself wide and smothers the breakaway effort cleanly to keep {team} alive!',
    consequenceNote: 'Kemenangan duel satu lawan satu mengamankan stabilitas pertahanan.',
    effect: { momentumDelta: 9, crowdEnergyDelta: 8, actorConfidenceDelta: 0.26, actorStaminaDelta: -0.4, opponentComposureDelta: -5 },
  },
  {
    id: 'CMT_034',
    eventType: 'KEEPER_SAVE',
    intensity: 'HIGH',
    commentary: 'FINGERTIP DENIAL! Curling towards the postage stamp from {secondary}, but {player} gets the slightest touch to turn it over!',
    consequenceNote: 'Tepisan ujung jari memicu kepercayaan diri lini belakang.',
    effect: { momentumDelta: 8, crowdEnergyDelta: 7, actorConfidenceDelta: 0.22, actorStaminaDelta: -0.3, opponentComposureDelta: -4 },
  },
  {
    id: 'CMT_035',
    eventType: 'KEEPER_SAVE',
    intensity: 'HIGH',
    commentary: 'DOUBLE SAVE HEROICS!! {player} parries the initial thunderbolt and springs back up to deny the rebound! Unreal!',
    consequenceNote: 'Penyelamatan ganda berkelas dunia membalikkan momentum laga seketika.',
    effect: { momentumDelta: 12, crowdEnergyDelta: 11, actorConfidenceDelta: 0.32, actorStaminaDelta: -0.7, opponentComposureDelta: -7 },
  },
  {
    id: 'CMT_036',
    eventType: 'KEEPER_SAVE',
    intensity: 'MEDIUM',
    commentary: 'Safe as houses! {player} reads the angled effort early and gathers comfortably into his chest to calm the tempo.',
    consequenceNote: 'Tangkapan tenang meredakan tekanan lawan di kotak penalti.',
    effect: { momentumDelta: 5, crowdEnergyDelta: 3, actorConfidenceDelta: 0.14, actorStaminaDelta: 0.1, opponentComposureDelta: -2 },
  },
  {
    id: 'CMT_037',
    eventType: 'KEEPER_SAVE',
    intensity: 'HIGH',
    commentary: 'BRAVE SWEEPER-KEEPER RUSH! {player} charges off his line and clears the danger milliseconds before {secondary} arrives!',
    consequenceNote: 'Antisipasi kiper maju mematahkan skema bola terobosan lawan.',
    effect: { momentumDelta: 7, crowdEnergyDelta: 6, actorConfidenceDelta: 0.20, actorStaminaDelta: -0.4, opponentComposureDelta: -4 },
  },
  {
    id: 'CMT_038',
    eventType: 'KEEPER_SAVE',
    intensity: 'HIGH',
    commentary: 'STRONG WRISTS! {secondary} let fly through a crowded box, yet {player} saw it late and still parried it clear!',
    consequenceNote: 'Reaksi cepat di kerumunan kotak penalti menjaga pertahanan tetap kokoh.',
    effect: { momentumDelta: 8, crowdEnergyDelta: 6, actorConfidenceDelta: 0.22, actorStaminaDelta: -0.3, opponentComposureDelta: -4 },
  },
  {
    id: 'CMT_039',
    eventType: 'KEEPER_SAVE',
    intensity: 'HIGH',
    commentary: 'DOMINANT IN THE AIR! {player} rises above a sea of shirts to punch the swirling corner well clear of the danger zone.',
    consequenceNote: 'Kendali bola udara menghapus ancaman bola mati lawan.',
    effect: { momentumDelta: 6, crowdEnergyDelta: 5, actorConfidenceDelta: 0.16, actorStaminaDelta: -0.3, opponentComposureDelta: -3 },
  },
  {
    id: 'CMT_040',
    eventType: 'KEEPER_SAVE',
    intensity: 'HIGH',
    commentary: 'LOW AND SHARP! {player} gets down in a blink to push away the daisy-cutter aimed right inside the near post!',
    consequenceNote: 'Penyelamatan bola mendatar menguji kesabaran serangan lawan.',
    effect: { momentumDelta: 8, crowdEnergyDelta: 6, actorConfidenceDelta: 0.21, actorStaminaDelta: -0.3, opponentComposureDelta: -4 },
  },

  // ==========================================================================
  // 5. DEFENSIVE_INTERVENTION (CMT_041 - CMT_050)
  // ==========================================================================
  {
    id: 'CMT_041',
    eventType: 'DEFENSIVE_INTERVENTION',
    intensity: 'HIGH',
    commentary: 'SENSATIONAL LAST-DITCH TACKLE! {player} times it to perfection inside the box — pure bravery to deny {opponent}!',
    consequenceNote: 'Tekel bersih krusial mempertahankan disiplin dan semangat bertahan.',
    effect: { momentumDelta: 7, crowdEnergyDelta: 6, actorConfidenceDelta: 0.20, actorStaminaDelta: -0.5, opponentComposureDelta: -4 },
  },
  {
    id: 'CMT_042',
    eventType: 'DEFENSIVE_INTERVENTION',
    intensity: 'MEDIUM',
    commentary: 'GOAL-LINE CLEARANCE! The ball was trickling in until {player} hooked it away off the chalk! Heroic defending!',
    consequenceNote: 'Sapu bersih di garis gawang memompa adrenalin seluruh lini belakang.',
    effect: { momentumDelta: 9, crowdEnergyDelta: 9, actorConfidenceDelta: 0.24, actorStaminaDelta: -0.6, opponentComposureDelta: -5 },
  },
  {
    id: 'CMT_043',
    eventType: 'DEFENSIVE_INTERVENTION',
    intensity: 'MEDIUM',
    commentary: 'BRILLIANT BLOCK! {player} throws his body directly in the firing line to smother a fierce strike from {opponent}!',
    consequenceNote: 'Blok penuh pengorbanan menutup jalur tembak berbahaya lawan.',
    effect: { momentumDelta: 6, crowdEnergyDelta: 5, actorConfidenceDelta: 0.16, actorStaminaDelta: -0.4, opponentComposureDelta: -3 },
  },
  {
    id: 'CMT_044',
    eventType: 'DEFENSIVE_INTERVENTION',
    intensity: 'MEDIUM',
    commentary: 'READ LIKE A BOOK! {player} steps out sharply to intercept the through-ball and immediately starts {team} moving forward.',
    consequenceNote: 'Intersep cerdas langsung memicu transisi serangan balik.',
    effect: { momentumDelta: 6, crowdEnergyDelta: 4, actorConfidenceDelta: 0.15, actorStaminaDelta: -0.3, opponentComposureDelta: -3 },
  },
  {
    id: 'CMT_045',
    eventType: 'DEFENSIVE_INTERVENTION',
    intensity: 'MEDIUM',
    commentary: 'BRICK WALL DEFENDING! {player} outmuscles his runner in minute {minute} and shields the ball smoothly out of play.',
    consequenceNote: 'Dominasi fisik lini belakang menyulitkan striker lawan berkembang.',
    effect: { momentumDelta: 5, crowdEnergyDelta: 3, actorConfidenceDelta: 0.14, actorStaminaDelta: -0.3, opponentComposureDelta: -2 },
  },
  {
    id: 'CMT_046',
    eventType: 'DEFENSIVE_INTERVENTION',
    intensity: 'MEDIUM',
    commentary: 'POWERFUL HEADER AWAY! {player} attacks the incoming delivery with conviction and clears {team}\'s lines decisively.',
    consequenceNote: 'Duel udara dimenangkan bersih untuk meredam gelombang umpan silang.',
    effect: { momentumDelta: 5, crowdEnergyDelta: 4, actorConfidenceDelta: 0.13, actorStaminaDelta: -0.3, opponentComposureDelta: -2 },
  },
  {
    id: 'CMT_047',
    eventType: 'DEFENSIVE_INTERVENTION',
    intensity: 'MEDIUM',
    commentary: 'PERFECT RECOVERY SPRINT! Caught slightly high upfield, {player} flies back forty yards to win the ball cleanly.',
    consequenceNote: 'Daya jelajah bertahan menghentikan serangan cepat lawan.',
    effect: { momentumDelta: 6, crowdEnergyDelta: 5, actorConfidenceDelta: 0.16, actorStaminaDelta: -0.8, opponentComposureDelta: -3 },
  },
  {
    id: 'CMT_048',
    eventType: 'DEFENSIVE_INTERVENTION',
    intensity: 'LOW',
    commentary: 'Tidy defensive positioning by {player}, holding the offside line with surgical precision to frustrate {opponent}.',
    consequenceNote: 'Garis pertahanan kompak membuat serangan lawan terjebak offside.',
    effect: { momentumDelta: 4, crowdEnergyDelta: 2, actorConfidenceDelta: 0.10, actorStaminaDelta: -0.1, opponentComposureDelta: -2 },
  },
  {
    id: 'CMT_049',
    eventType: 'DEFENSIVE_INTERVENTION',
    intensity: 'HIGH',
    commentary: 'CLUTCH INTERCEPTION! A cutback looked destined for the net until {player} stuck out a telescopic boot to cut it off!',
    consequenceNote: 'Antisipasi di kotak penalti menggagalkan peluang bersih lawan.',
    effect: { momentumDelta: 7, crowdEnergyDelta: 6, actorConfidenceDelta: 0.18, actorStaminaDelta: -0.4, opponentComposureDelta: -4 },
  },
  {
    id: 'CMT_050',
    eventType: 'DEFENSIVE_INTERVENTION',
    intensity: 'LOW',
    commentary: 'Calm clearance under pressure. {player} refuses to gamble in minute {minute} and resets {team}\'s defensive block.',
    consequenceNote: 'Keputusan aman menjaga organisasi pertahanan tetap rapi.',
    effect: { momentumDelta: 3, crowdEnergyDelta: 2, actorConfidenceDelta: 0.08, actorStaminaDelta: -0.2, opponentComposureDelta: -1 },
  },

  // ==========================================================================
  // 6. MIDFIELD_CONTROL (CMT_051 - CMT_060)
  // ==========================================================================
  {
    id: 'CMT_051',
    eventType: 'MIDFIELD_CONTROL',
    intensity: 'LOW',
    commentary: 'Silky one-touch carousel from {team}! {player} dictates the tempo, spinning away from pressure with effortless poise.',
    consequenceNote: 'Penguasaan bola rapi menguras energi lawan dan menenangkan tempo.',
    effect: { momentumDelta: 4, crowdEnergyDelta: 2, actorConfidenceDelta: 0.10, actorStaminaDelta: 0.2, opponentComposureDelta: -2 },
  },
  {
    id: 'CMT_052',
    eventType: 'MIDFIELD_CONTROL',
    intensity: 'MEDIUM',
    commentary: 'WHAT A SWITCH OF PLAY! {player} pings a laser-guided sixty-yard diagonal straight onto the chest of {secondary}!',
    consequenceNote: 'Pergeseran sisi serangan membuka ruang lebar di sektor sayap.',
    effect: { momentumDelta: 5, crowdEnergyDelta: 4, actorConfidenceDelta: 0.14, actorStaminaDelta: -0.1, opponentComposureDelta: -3 },
  },
  {
    id: 'CMT_053',
    eventType: 'MIDFIELD_CONTROL',
    intensity: 'MEDIUM',
    commentary: 'DISGUISED PASS! {player} breaks two lines of {opponent}\'s midfield with a crisp vertical ball right into the half-space!',
    consequenceNote: 'Umpan vertikal menembus garis tengah mempercepat progresi serangan.',
    effect: { momentumDelta: 6, crowdEnergyDelta: 4, actorConfidenceDelta: 0.15, actorStaminaDelta: -0.2, opponentComposureDelta: -3 },
  },
  {
    id: 'CMT_054',
    eventType: 'MIDFIELD_CONTROL',
    intensity: 'LOW',
    commentary: 'Patient, probing possession from {team}. Every touch from {player} keeps {opponent} chasing shadows in minute {minute}.',
    consequenceNote: 'Dominasi sirkulasi bola meningkatkan kontrol wilayah lapangan.',
    effect: { momentumDelta: 4, crowdEnergyDelta: 2, actorConfidenceDelta: 0.12, actorStaminaDelta: 0.2, opponentComposureDelta: -1 },
  },
  {
    id: 'CMT_055',
    eventType: 'MIDFIELD_CONTROL',
    intensity: 'MEDIUM',
    commentary: 'SUBLIME ONE-TWO! {player} and {secondary} slice right through the engine room with razor-sharp passing geometry!',
    consequenceNote: 'Kombinasi dinding di lini tengah menciptakan keunggulan jumlah.',
    effect: { momentumDelta: 6, crowdEnergyDelta: 4, actorConfidenceDelta: 0.15, actorStaminaDelta: -0.2, opponentComposureDelta: -3 },
  },
  {
    id: 'CMT_056',
    eventType: 'MIDFIELD_CONTROL',
    intensity: 'MEDIUM',
    commentary: 'PRESS-RESISTANT GENIUS! Surrounded by three shirts, {player} drags the ball behind his heel and emerges into daylight!',
    consequenceNote: 'Ketenangan menghadapi tekanan tinggi mengikis kepercayaan diri pressing lawan.',
    effect: { momentumDelta: 5, crowdEnergyDelta: 3, actorConfidenceDelta: 0.14, actorStaminaDelta: -0.4, opponentComposureDelta: -2 },
  },
  {
    id: 'CMT_057',
    eventType: 'MIDFIELD_CONTROL',
    intensity: 'MEDIUM',
    commentary: 'SMART TEMPO SHIFT! {team} lure {opponent} forward before {player} accelerates sharply through the open central corridor.',
    consequenceNote: 'Perubahan ritme mendadak mengejutkan blok tengah lawan.',
    effect: { momentumDelta: 6, crowdEnergyDelta: 5, actorConfidenceDelta: 0.16, actorStaminaDelta: -0.2, opponentComposureDelta: -4 },
  },
  {
    id: 'CMT_058',
    eventType: 'MIDFIELD_CONTROL',
    intensity: 'MEDIUM',
    commentary: 'LIKE A CONDUCTOR! {player} calls the shots, orchestrating wave after wave of crisp triangles as {team} turn the screw.',
    consequenceNote: 'Dominasi lini tengah menekan lawan bertahan makin dalam.',
    effect: { momentumDelta: 7, crowdEnergyDelta: 5, actorConfidenceDelta: 0.18, actorStaminaDelta: -0.5, opponentComposureDelta: -4 },
  },
  {
    id: 'CMT_059',
    eventType: 'MIDFIELD_CONTROL',
    intensity: 'LOW',
    commentary: 'Crisp midfield recycling from {player}, quietly neutralizing {opponent}\'s surge and restoring structural balance.',
    consequenceNote: 'Kontrol aman menjaga keseimbangan antara serangan dan pertahanan.',
    effect: { momentumDelta: 3, crowdEnergyDelta: 2, actorConfidenceDelta: 0.08, actorStaminaDelta: 0.2, opponentComposureDelta: -1 },
  },
  {
    id: 'CMT_060',
    eventType: 'MIDFIELD_CONTROL',
    intensity: 'MEDIUM',
    commentary: 'OUTSIDE-OF-THE-BOOT MAGIC! {player} carves open the flank with a gorgeous curling pass that sets the stadium buzzing!',
    consequenceNote: 'Umpan kreatif memancing dukungan meriah dari tribun penonton.',
    effect: { momentumDelta: 6, crowdEnergyDelta: 5, actorConfidenceDelta: 0.16, actorStaminaDelta: -0.2, opponentComposureDelta: -3 },
  },

  // ==========================================================================
  // 7. DRIBBLE_WING_PLAY (CMT_061 - CMT_070)
  // ==========================================================================
  {
    id: 'CMT_061',
    eventType: 'DRIBBLE_WING_PLAY',
    intensity: 'HIGH',
    commentary: 'ELECTRIC RUN! {player} burns past the fullback down the touchline and whips a wicked ball straight into the corridor of uncertainty!',
    consequenceNote: 'Tusukan sayap cepat memaksa pertahanan lawan mundur tidak beraturan.',
    effect: { momentumDelta: 6, crowdEnergyDelta: 6, actorConfidenceDelta: 0.18, actorStaminaDelta: -0.6, opponentComposureDelta: -4 },
  },
  {
    id: 'CMT_062',
    eventType: 'DRIBBLE_WING_PLAY',
    intensity: 'HIGH',
    commentary: 'NUTMEG!! {player} slips it clean through the defender\'s legs to audible gasps around the stadium! {team} surging forward!',
    consequenceNote: 'Aksi skill spektakuler mengangkat energi stadion secara drastis.',
    effect: { momentumDelta: 7, crowdEnergyDelta: 7, actorConfidenceDelta: 0.20, actorStaminaDelta: -0.4, opponentComposureDelta: -5 },
  },
  {
    id: 'CMT_063',
    eventType: 'DRIBBLE_WING_PLAY',
    intensity: 'HIGH',
    commentary: 'OVERLAP PRECISION! {secondary} darts outside while {player} cuts inward onto his stronger foot — danger brewing for {opponent}!',
    consequenceNote: 'Kombinasi overlap menciptakan situasi dua lawan satu di sisi lapangan.',
    effect: { momentumDelta: 6, crowdEnergyDelta: 5, actorConfidenceDelta: 0.16, actorStaminaDelta: -0.5, opponentComposureDelta: -4 },
  },
  {
    id: 'CMT_064',
    eventType: 'DRIBBLE_WING_PLAY',
    intensity: 'MEDIUM',
    commentary: 'MESMERISING FEET! {player} weaves sideways along the edge of the box, forcing two defenders to backpedal nervously.',
    consequenceNote: 'Dribel lincah di sepertiga akhir membuka celah tembakan.',
    effect: { momentumDelta: 6, crowdEnergyDelta: 4, actorConfidenceDelta: 0.15, actorStaminaDelta: -0.3, opponentComposureDelta: -4 },
  },
  {
    id: 'CMT_065',
    eventType: 'DRIBBLE_WING_PLAY',
    intensity: 'HIGH',
    commentary: 'PURE AFTERBURNERS! {player} knocks the ball ahead and wins the footrace down the wing with devastating acceleration!',
    consequenceNote: 'Kecepatan di garis tepi mengekspos lambatnya transisi bek sayap lawan.',
    effect: { momentumDelta: 6, crowdEnergyDelta: 4, actorConfidenceDelta: 0.15, actorStaminaDelta: -0.5, opponentComposureDelta: -3 },
  },
  {
    id: 'CMT_066',
    eventType: 'DRIBBLE_WING_PLAY',
    intensity: 'HIGH',
    commentary: 'STEP-OVER, DROP, CROSS! {player} gets to the byline in minute {minute} and cuts a venomous delivery straight across the six-yard box!',
    consequenceNote: 'Umpan silang tajam dari garis akhir sangat mengancam gawang lawan.',
    effect: { momentumDelta: 7, crowdEnergyDelta: 5, actorConfidenceDelta: 0.18, actorStaminaDelta: -0.5, opponentComposureDelta: -4 },
  },
  {
    id: 'CMT_067',
    eventType: 'DRIBBLE_WING_PLAY',
    intensity: 'MEDIUM',
    commentary: 'BRAVE CARRY! {player} drives thirty yards through open grass, dragging {opponent}\'s midfield completely out of shape.',
    consequenceNote: 'Progresi bola individu membuka ruang kosong bagi rekan setim.',
    effect: { momentumDelta: 5, crowdEnergyDelta: 3, actorConfidenceDelta: 0.12, actorStaminaDelta: -0.4, opponentComposureDelta: -3 },
  },
  {
    id: 'CMT_068',
    eventType: 'DRIBBLE_WING_PLAY',
    intensity: 'HIGH',
    commentary: 'INVERTED WINGER MENACE! {player} ghosts off the touchline, glides past a lunge, and sets his sights on the far corner!',
    consequenceNote: 'Pergerakan diagonal ke tengah membuat bek tengah lawan ragu keluar.',
    effect: { momentumDelta: 6, crowdEnergyDelta: 5, actorConfidenceDelta: 0.16, actorStaminaDelta: -0.4, opponentComposureDelta: -3 },
  },
  {
    id: 'CMT_069',
    eventType: 'DRIBBLE_WING_PLAY',
    intensity: 'MEDIUM',
    commentary: 'SMART HOLD-UP ON THE FLANK! {player} traps the lofted switch dead and wins a valuable attacking throw in {opponent} territory.',
    consequenceNote: 'Kontrol sayap menjaga wilayah permainan tetap tinggi di daerah lawan.',
    effect: { momentumDelta: 5, crowdEnergyDelta: 3, actorConfidenceDelta: 0.14, actorStaminaDelta: -0.4, opponentComposureDelta: -2 },
  },
  {
    id: 'CMT_070',
    eventType: 'DRIBBLE_WING_PLAY',
    intensity: 'HIGH',
    commentary: 'ELECTRIC DOUBLE-DRIBBLE! {player} beats the first challenge, rides a shirt-tug, and still accelerates straight into the penalty box!',
    consequenceNote: 'Determinasi tinggi menembus kotak penalti memicu ketegangan pertahanan lawan.',
    effect: { momentumDelta: 6, crowdEnergyDelta: 5, actorConfidenceDelta: 0.18, actorStaminaDelta: -0.5, opponentComposureDelta: -4 },
  },

  // ==========================================================================
  // 8. PRESSING_TURNOVER (CMT_071 - CMT_080)
  // ==========================================================================
  {
    id: 'CMT_071',
    eventType: 'PRESSING_TURNOVER',
    intensity: 'HIGH',
    commentary: 'RELENTLESS GEGENPRESS! {team} swarm like hungry lions, {player} nicks it off the centre-back and drives straight toward goal!',
    consequenceNote: 'Perebutan bola di zona tinggi menciptakan ancaman serangan cepat.',
    effect: { momentumDelta: 7, crowdEnergyDelta: 6, actorConfidenceDelta: 0.18, actorStaminaDelta: -0.9, opponentComposureDelta: -5 },
  },
  {
    id: 'CMT_072',
    eventType: 'PRESSING_TURNOVER',
    intensity: 'HIGH',
    commentary: 'FIVE-SECOND RULE IN ACTION! No sooner had {team} lost it than {player} snapped back to win possession high upfield!',
    consequenceNote: 'Counter-pressing disiplin menghambat lawan membangun serangan.',
    effect: { momentumDelta: 5, crowdEnergyDelta: 5, actorConfidenceDelta: 0.15, actorStaminaDelta: -0.8, opponentComposureDelta: -3 },
  },
  {
    id: 'CMT_073',
    eventType: 'PRESSING_TURNOVER',
    intensity: 'HIGH',
    commentary: 'PINCHED IN MIDFIELD! {player} darts across the passing lane, steals possession cleanly, and springs {team} into a fierce transition!',
    consequenceNote: 'Transisi cepat usai turnover menekan pertahanan lawan sebelum rapi.',
    effect: { momentumDelta: 6, crowdEnergyDelta: 4, actorConfidenceDelta: 0.16, actorStaminaDelta: -0.5, opponentComposureDelta: -3 },
  },
  {
    id: 'CMT_074',
    eventType: 'PRESSING_TURNOVER',
    intensity: 'HIGH',
    commentary: 'FORCED ERROR! Harried relentlessly by {player} in minute {minute}, {opponent} panic and hoof it straight out into touch.',
    consequenceNote: 'Tekanan konstan menggerus ketenangan build-up lawan.',
    effect: { momentumDelta: 6, crowdEnergyDelta: 5, actorConfidenceDelta: 0.14, actorStaminaDelta: -0.7, opponentComposureDelta: -4 },
  },
  {
    id: 'CMT_075',
    eventType: 'PRESSING_TURNOVER',
    intensity: 'MEDIUM',
    commentary: 'HUSTLE AND HEART! {player} refuses to give up on a loose ball, squeezing {opponent} into surrendering possession.',
    consequenceNote: 'Kerja keras lini depan menularkan energi juang ke seluruh tim.',
    effect: { momentumDelta: 5, crowdEnergyDelta: 3, actorConfidenceDelta: 0.14, actorStaminaDelta: -0.5, opponentComposureDelta: -2 },
  },
  {
    id: 'CMT_076',
    eventType: 'PRESSING_TURNOVER',
    intensity: 'MEDIUM',
    commentary: 'PRESS BEATEN? NOT YET — WAIT, {team} push forward too eagerly and leave a brief pocket behind after losing the tackle.',
    consequenceNote: 'Intensitas pressing tinggi menguras stamina dan sedikit membuka celah transisi.',
    effect: { momentumDelta: -3, crowdEnergyDelta: -1, actorConfidenceDelta: -0.06, actorStaminaDelta: -1.2, opponentComposureDelta: 2 },
  },
  {
    id: 'CMT_077',
    eventType: 'PRESSING_TURNOVER',
    intensity: 'MEDIUM',
    commentary: 'AGGRESSIVE TACKLE IN THE MIDDLE! {player} wins ball and battle cleanly as {team} keep the foot firmly on the gas pedal!',
    consequenceNote: 'Kemenangan duel tengah mempertegas dominasi intensitas permainan.',
    effect: { momentumDelta: 4, crowdEnergyDelta: 3, actorConfidenceDelta: 0.14, actorStaminaDelta: -0.4, opponentComposureDelta: -2 },
  },
  {
    id: 'CMT_078',
    eventType: 'PRESSING_TURNOVER',
    intensity: 'HIGH',
    commentary: 'FRESH LEGS, INSTANT IMPACT! {player} enters the fray and immediately turns up the pressing dial to energize {team}!',
    consequenceNote: 'Pergantian pemain menyuntikkan energi segar dan mengembalikan tempo pressing.',
    effect: { momentumDelta: 7, crowdEnergyDelta: 6, actorConfidenceDelta: 0.20, actorStaminaDelta: -0.4, opponentComposureDelta: -5 },
  },
  {
    id: 'CMT_079',
    eventType: 'PRESSING_TURNOVER',
    intensity: 'HIGH',
    commentary: 'HOWLER AT THE BACK! A slack defensive pass goes straight into danger, gifting {opponent} a massive scare in minute {minute}!',
    consequenceNote: 'Kesalahan umpan fatal di area sendiri mengguncang ketenangan tim.',
    effect: { momentumDelta: -6, crowdEnergyDelta: -3, actorConfidenceDelta: -0.14, actorStaminaDelta: -0.5, opponentComposureDelta: 5 },
  },
  {
    id: 'CMT_080',
    eventType: 'PRESSING_TURNOVER',
    intensity: 'HIGH',
    commentary: 'POCKET PICKED! {player} sneaks up blindly from behind, strips the ball cleanly, and launches a dangerous attack!',
    consequenceNote: 'Kewaspadaan tinggi berbuah peluang transisi cepat di wilayah lawan.',
    effect: { momentumDelta: 6, crowdEnergyDelta: 4, actorConfidenceDelta: 0.15, actorStaminaDelta: -0.6, opponentComposureDelta: -3 },
  },

  // ==========================================================================
  // 9. FOUL_CARD_VAR (CMT_081 - CMT_090)
  // ==========================================================================
  {
    id: 'CMT_081',
    eventType: 'FOUL_CARD_VAR',
    intensity: 'HIGH',
    commentary: 'LATE CHALLENGE AND YELLOW CARD! {player} catches his opponent in minute {minute} and goes straight into the referee\'s book.',
    consequenceNote: 'Kartu kuning memaksa pemain tampil lebih hati-hati di sisa pertandingan.',
    effect: { momentumDelta: -2, crowdEnergyDelta: 1, actorConfidenceDelta: -0.10, actorStaminaDelta: -0.3, opponentComposureDelta: 1 },
  },
  {
    id: 'CMT_082',
    eventType: 'FOUL_CARD_VAR',
    intensity: 'HIGH',
    commentary: 'TACTICAL FOUL STOPS THE BREAK! {player} drags his runner back to prevent a counterattack — textbook booking, tense whistles around the ground.',
    consequenceNote: 'Pelanggaran taktis meredam serangan balik, namun menaikkan tensi laga.',
    effect: { momentumDelta: -5, crowdEnergyDelta: 2, actorConfidenceDelta: -0.16, actorStaminaDelta: -0.5, opponentComposureDelta: 3 },
  },
  {
    id: 'CMT_083',
    eventType: 'FOUL_CARD_VAR',
    intensity: 'HIGH',
    commentary: 'TEMPER BOILING OVER! {player} protests the decision too fiercely and earns a needless caution from the official.',
    consequenceNote: 'Emosi berlebih mengganggu fokus dan disiplin pemain di lapangan.',
    effect: { momentumDelta: -4, crowdEnergyDelta: -2, actorConfidenceDelta: -0.18, actorStaminaDelta: 0, opponentComposureDelta: 2 },
  },
  {
    id: 'CMT_084',
    eventType: 'FOUL_CARD_VAR',
    intensity: 'CLIMAX',
    commentary: 'IT IS A RED CARD!! {player} is sent off in minute {minute}! Shockwaves tear through the stadium — {team} are down a man!',
    consequenceNote: 'Kartu merah memaksa perubahan taktik besar dan menggerus kendali permainan.',
    effect: { momentumDelta: -15, crowdEnergyDelta: -6, actorConfidenceDelta: -0.30, actorStaminaDelta: -1.0, opponentComposureDelta: 10 },
  },
  {
    id: 'CMT_085',
    eventType: 'FOUL_CARD_VAR',
    intensity: 'CLIMAX',
    commentary: 'PENALTY AWARDED!! The referee points emphatically to the spot after a reckless lunge inside the area! Massive moment!',
    consequenceNote: 'Hadiah penalti menciptakan puncak drama yang mengguncang ketenangan lawan.',
    effect: { momentumDelta: 10, crowdEnergyDelta: 10, actorConfidenceDelta: 0.20, actorStaminaDelta: 0, opponentComposureDelta: -8 },
  },
  {
    id: 'CMT_086',
    eventType: 'FOUL_CARD_VAR',
    intensity: 'HIGH',
    commentary: 'DANGEROUS FREE KICK EARNED! {player} drew the clumsy tackle right on the edge of the box — set-piece specialists step forward!',
    consequenceNote: 'Pelanggaran di area berbahaya membuka peluang besar lewat bola mati.',
    effect: { momentumDelta: 6, crowdEnergyDelta: 6, actorConfidenceDelta: 0.14, actorStaminaDelta: -0.2, opponentComposureDelta: -4 },
  },
  {
    id: 'CMT_087',
    eventType: 'FOUL_CARD_VAR',
    intensity: 'CLIMAX',
    commentary: 'VAR OVERTURNS IT — NO GOAL!! Heartbreak turns into relief in an instant after the offside lines confirm the infraction!',
    consequenceNote: 'Keputusan VAR dramatis langsung menggeser emosi stadion dan momentum tim.',
    effect: { momentumDelta: -11, crowdEnergyDelta: -6, actorConfidenceDelta: -0.24, actorStaminaDelta: -0.3, opponentComposureDelta: 8 },
  },
  {
    id: 'CMT_088',
    eventType: 'FOUL_CARD_VAR',
    intensity: 'HIGH',
    commentary: 'HEATED PUSHING AND SHOVING! The referee rushes in to separate the players as the derby atmosphere reaches boiling point!',
    consequenceNote: 'Ketegangan fisik meningkatkan kebisingan tribun dan risiko kartu berikutnya.',
    effect: { momentumDelta: 1, crowdEnergyDelta: 5, actorConfidenceDelta: -0.05, actorStaminaDelta: -0.3, opponentComposureDelta: -2 },
  },
  {
    id: 'CMT_089',
    eventType: 'FOUL_CARD_VAR',
    intensity: 'CLIMAX',
    commentary: 'VAR CHECK COMPLETE — GOAL STANDS!! After agonising seconds of silence, the stadium erupts all over again! {score}!',
    consequenceNote: 'Pengesahan gol oleh VAR melipatgandakan euforia suporter.',
    effect: { momentumDelta: 12, crowdEnergyDelta: 10, actorConfidenceDelta: 0.22, actorStaminaDelta: 0, opponentComposureDelta: -9 },
  },
  {
    id: 'CMT_090',
    eventType: 'FOUL_CARD_VAR',
    intensity: 'MEDIUM',
    commentary: 'Firm warning from the referee after {player} committed a nuisance foul in midfield. No card yet, but patience is wearing thin.',
    consequenceNote: 'Peringatan wasit mengingatkan kedua tim untuk menjaga ritme dan disiplin.',
    effect: { momentumDelta: -2, crowdEnergyDelta: -3, actorConfidenceDelta: -0.08, actorStaminaDelta: -0.3, opponentComposureDelta: 2 },
  },

  // ==========================================================================
  // 10. KICKOFF_HALFTIME_FULLTIME (CMT_091 - CMT_100)
  // ==========================================================================
  {
    id: 'CMT_091',
    eventType: 'KICKOFF_HALFTIME_FULLTIME',
    intensity: 'MEDIUM',
    commentary: 'AND WE ARE UNDERWAY! {team} kick off against {opponent} under electric skies — ninety minutes of drama await!',
    consequenceNote: 'Sepak mula dimulai dengan atmosfer hangat dan fokus penuh kedua tim.',
    effect: { momentumDelta: 3, crowdEnergyDelta: 5, actorConfidenceDelta: 0.08, actorStaminaDelta: 0, opponentComposureDelta: -1 },
  },
  {
    id: 'CMT_092',
    eventType: 'KICKOFF_HALFTIME_FULLTIME',
    intensity: 'MEDIUM',
    commentary: 'THE WHISTLE SOUNDS! {team} versus {opponent} begins cleanly — both sides keen to stamp early tactical authority.',
    consequenceNote: 'Babak pembuka berjalan seimbang sembari membaca pola taktik lawan.',
    effect: { momentumDelta: 2, crowdEnergyDelta: 1, actorConfidenceDelta: 0.05, actorStaminaDelta: 0, opponentComposureDelta: 0 },
  },
  {
    id: 'CMT_093',
    eventType: 'KICKOFF_HALFTIME_FULLTIME',
    intensity: 'MEDIUM',
    commentary: 'HALF-TIME! The referee blows for the interval with the score at {score}. Time for managers to earn their keep in the dressing room.',
    consequenceNote: 'Turun minum memberi ruang pemulihan stamina singkat dan evaluasi taktik.',
    effect: { momentumDelta: 0, crowdEnergyDelta: 0, actorConfidenceDelta: 0.05, actorStaminaDelta: 0.5, opponentComposureDelta: 0 },
  },
  {
    id: 'CMT_094',
    eventType: 'KICKOFF_HALFTIME_FULLTIME',
    intensity: 'MEDIUM',
    commentary: 'BREATHLESS FIRST HALF ENDS AT {score}! Applause rings down as {team} stride into the tunnel looking sharp and dangerous.',
    consequenceNote: 'Momentum positif paruh pertama menaikkan moral ruang ganti.',
    effect: { momentumDelta: 5, crowdEnergyDelta: 4, actorConfidenceDelta: 0.12, actorStaminaDelta: 0.3, opponentComposureDelta: -2 },
  },
  {
    id: 'CMT_095',
    eventType: 'KICKOFF_HALFTIME_FULLTIME',
    intensity: 'HIGH',
    commentary: 'BIG TACTICAL SWITCH! {team} reshape their formation from the touchline in minute {minute} — a bold gamble to swing this contest!',
    consequenceNote: 'Perubahan formasi atau filosofi langsung mengubah dinamika laga.',
    effect: { momentumDelta: 7, crowdEnergyDelta: 4, actorConfidenceDelta: 0.15, actorStaminaDelta: 0.2, opponentComposureDelta: -4 },
  },
  {
    id: 'CMT_096',
    eventType: 'KICKOFF_HALFTIME_FULLTIME',
    intensity: 'HIGH',
    commentary: 'STOPPAGE TIME DRAMA! The fourth official raises the board — every duel feels like a cup final with the score locked at {score}!',
    consequenceNote: 'Masa tambahan waktu memacu adrenalin stadion hingga batas maksimal.',
    effect: { momentumDelta: 8, crowdEnergyDelta: 8, actorConfidenceDelta: 0.16, actorStaminaDelta: -0.6, opponentComposureDelta: -5 },
  },
  {
    id: 'CMT_097',
    eventType: 'KICKOFF_HALFTIME_FULLTIME',
    intensity: 'MEDIUM',
    commentary: 'FINAL TEN MINUTES! Legs are tiring, spaces are opening wide, and {team} sense a decisive late swing at {score}.',
    consequenceNote: 'Fase akhir laga meningkatkan kelelahan namun membuka peluang penentu.',
    effect: { momentumDelta: 5, crowdEnergyDelta: 4, actorConfidenceDelta: 0.14, actorStaminaDelta: -0.2, opponentComposureDelta: -4 },
  },
  {
    id: 'CMT_098',
    eventType: 'KICKOFF_HALFTIME_FULLTIME',
    intensity: 'CLIMAX',
    commentary: 'FULL-TIME!! WHAT A VICTORY!! {team} stand tall and claim the bragging rights with a final score of {score}!',
    consequenceNote: 'Peluit panjang mengunci kemenangan penting dan mengangkat kepercayaan diri klub.',
    effect: { momentumDelta: 10, crowdEnergyDelta: 10, actorConfidenceDelta: 0.25, actorStaminaDelta: 0, opponentComposureDelta: -6 },
  },
  {
    id: 'CMT_099',
    eventType: 'KICKOFF_HALFTIME_FULLTIME',
    intensity: 'HIGH',
    commentary: 'ALL OVER! Honour is shared at {score} after a fiercely contested battle between {team} and {opponent}.',
    consequenceNote: 'Hasil imbang menutup laga sengit dengan ritme berimbang hingga akhir.',
    effect: { momentumDelta: 0, crowdEnergyDelta: 0, actorConfidenceDelta: 0.05, actorStaminaDelta: 0, opponentComposureDelta: 0 },
  },
  {
    id: 'CMT_100',
    eventType: 'KICKOFF_HALFTIME_FULLTIME',
    intensity: 'HIGH',
    commentary: 'FULL-TIME WHISTLE! Tough result for {team} tonight at {score}, but lessons await on the training pitch before the next fixture.',
    consequenceNote: 'Kekalahan mengakhiri laga dengan tekanan evaluasi bagi ruang ganti.',
    effect: { momentumDelta: -8, crowdEnergyDelta: -5, actorConfidenceDelta: -0.18, actorStaminaDelta: 0, opponentComposureDelta: 5 },
  },
];

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function createInitialMatchMomentumState(
  initialStadiumEnergy = 70
): LiveMatchMomentumState {
  return {
    userMomentum: 0,
    stadiumEnergy: clamp(initialStadiumEnergy, 15, 100),
    opponentComposure: 75,
    usedTemplateIds: [],
  };
}

/**
 * 1. MEMILIH MODEL KOMENTAR EKSPRESIF & MENERAPKAN KONSEKUENSI MOMENTUM REAL-TIME
 */
export function generateLiveCommentaryEvent(params: {
  minute: number;
  eventType: MatchCommentaryEventType;
  isUserTeamAction: boolean;
  teamName: string;
  opponentName: string;
  primaryPlayerName: string;
  secondaryPlayerName?: string;
  scoreText: string;
  momentumState: LiveMatchMomentumState;
  preferredTemplateIds?: string[];
}): {
  line: RenderedMatchCommentaryLine;
  nextMomentumState: LiveMatchMomentumState;
} {
  const {
    minute,
    eventType,
    isUserTeamAction,
    teamName,
    opponentName,
    primaryPlayerName,
    secondaryPlayerName = 'a teammate',
    scoreText,
    momentumState,
    preferredTemplateIds,
  } = params;

  const usedSet = new Set(momentumState.usedTemplateIds);
  const preferredSet =
    preferredTemplateIds && preferredTemplateIds.length > 0
      ? new Set(preferredTemplateIds)
      : null;

  const preferredUnused = preferredSet
    ? MASTER_100_MATCH_COMMENTARY.filter(
        (c) => c.eventType === eventType && preferredSet.has(c.id) && !usedSet.has(c.id)
      )
    : [];
  const preferredAny = preferredSet
    ? MASTER_100_MATCH_COMMENTARY.filter(
        (c) => c.eventType === eventType && preferredSet.has(c.id)
      )
    : [];

  const candidates = MASTER_100_MATCH_COMMENTARY.filter(
    (c) => c.eventType === eventType && !usedSet.has(c.id)
  );
  const fallbackPool = MASTER_100_MATCH_COMMENTARY.filter(
    (c) => c.eventType === eventType
  );
  const pool =
    preferredUnused.length > 0
      ? preferredUnused
      : preferredAny.length > 0
        ? preferredAny
        : candidates.length > 0
          ? candidates
          : fallbackPool.length > 0
            ? fallbackPool
            : MASTER_100_MATCH_COMMENTARY;

  const chosen =
    pool[(minute * 13 + momentumState.usedTemplateIds.length * 7) % pool.length];

  const activeTeam = isUserTeamAction ? teamName : opponentName;
  const passiveTeam = isUserTeamAction ? opponentName : teamName;

  const renderedText = chosen.commentary
    .replace(/\{minute\}/g, String(minute))
    .replace(/\{team\}/g, activeTeam)
    .replace(/\{opponent\}/g, passiveTeam)
    .replace(/\{player\}/g, primaryPlayerName)
    .replace(/\{secondary\}/g, secondaryPlayerName)
    .replace(/\{score\}/g, scoreText);

  const polarity = isUserTeamAction ? 1 : -1;
  const effectiveMomentumShift = chosen.effect.momentumDelta * polarity;
  const effectiveCrowdShift = chosen.effect.crowdEnergyDelta * polarity;
  const effectiveComposureShift = isUserTeamAction
    ? chosen.effect.opponentComposureDelta
    : -chosen.effect.opponentComposureDelta;

  const nextMomentumState: LiveMatchMomentumState = {
    userMomentum: clamp(
      momentumState.userMomentum + effectiveMomentumShift,
      -50,
      50
    ),
    stadiumEnergy: clamp(
      momentumState.stadiumEnergy + effectiveCrowdShift,
      15,
      100
    ),
    opponentComposure: clamp(
      momentumState.opponentComposure + effectiveComposureShift,
      20,
      100
    ),
    usedTemplateIds: [...momentumState.usedTemplateIds, chosen.id],
  };

  return {
    line: {
      id: `LIVE_${minute}_${chosen.id}_${momentumState.usedTemplateIds.length}`,
      templateId: chosen.id,
      minute,
      eventType: chosen.eventType,
      intensity: chosen.intensity,
      text: renderedText,
      consequenceNote: chosen.consequenceNote,
      effect: {
        ...chosen.effect,
        momentumDelta: effectiveMomentumShift,
      },
      isUserTeamAction,
    },
    nextMomentumState,
  };
}

/**
 * 2. MENGHITUNG PENGALI PELUANG SERANGAN MENIT BERIKUTNYA DARI MOMENTUM KOMENTAR LAGA
 */
export function getLiveMomentumXgMultiplier(
  momentumState: LiveMatchMomentumState
): {
  userXgMultiplier: number;
  opponentXgMultiplier: number;
} {
  const normalized = momentumState.userMomentum / 50; // -1..+1
  const crowdBoost = (momentumState.stadiumEnergy - 50) / 500; // -0.07..+0.10
  const composureFactor = (75 - momentumState.opponentComposure) / 400; // -0.06..+0.13

  const userXgMultiplier = clamp(
    1 + normalized * 0.1 + crowdBoost + composureFactor,
    0.86,
    1.18
  );
  const opponentXgMultiplier = clamp(
    1 - normalized * 0.1 - crowdBoost * 0.5 - composureFactor * 0.5,
    0.86,
    1.18
  );

  return {
    userXgMultiplier,
    opponentXgMultiplier,
  };
}
