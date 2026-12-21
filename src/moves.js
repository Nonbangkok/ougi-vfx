// Every skill by name, with its default colour, wind-up and whether it travels from caster to target.
// cast(S, from, to, o) is the same shape for all of them.

import { beam, nova, pillars, storm } from './skills.js';
import * as M from './skills2.js';
import * as X from './skills3.js';
import * as Y from './skills4.js';
import * as Z from './skills5.js';
import * as Q from './skills6.js';
import { cutin } from './cinema.js';

const at = fn => (S, from, to, o) => fn(S, to, o);

export const MOVES = {
  beam: { cast: beam, kanji: '破壊光線', color: 'cyan', charge: .9, ranged: true, label: 'Beam', desc: 'A charged energy beam tears across the screen into the target.' },
  nova: { cast: at(nova), kanji: '新星爆', color: 'gold', charge: .95, label: 'Nova', desc: 'Light gathers to a point, then detonates as a shockwave dome.' },
  pillars: { cast: at(pillars), kanji: '聖光柱', color: 'gold', label: 'Holy pillars', desc: 'A magic circle opens on the floor and raises a ring of light pillars.' },
  storm: { cast: at(storm), kanji: '雷嵐', color: 'cyan', label: 'Storm', desc: 'Fifteen branching lightning strikes around the target.' },
  meteor: { cast: M.meteor, kanji: '流星群', color: 'ember', label: 'Meteor', desc: 'Five burning rocks rain down, the last one huge.' },
  glacier: { cast: M.glacier, kanji: '氷河葬', color: 'frost', label: 'Glacier', desc: 'Rings of ice spikes burst out of the floor and shatter.' },
  slash: { cast: M.slash, kanji: '千刃斬', color: 'crimson', label: 'Thousand cuts', desc: 'A flurry of crescent slashes, then a final X.' },
  singularity: { cast: M.singularity, kanji: '特異点', color: 'violet', label: 'Singularity', desc: 'An accretion disk pulls the screen in, then bursts.' },
  sakura: { cast: M.sakura, kanji: '桜吹雪', color: 'rose', label: 'Sakura storm', desc: 'A vortex of petals closes in and blows apart.' },
  dragon: { cast: M.dragon, kanji: '光龍', color: 'jade', ranged: true, label: 'Dragon', desc: 'A serpent of light loops up from the caster and dives into the target.' },
  arrows: { cast: M.arrows, kanji: '天矢雨', color: 'holy', label: 'Arrow rain', desc: 'A sky circle opens and rains seventy arrows of light.' },
  sword: { cast: M.sword, kanji: '審判剣', color: 'holy', label: 'Judgement', desc: 'A giant blade of light drops from the sky and cracks the floor.' },
  barrier: { cast: M.barrier, kanji: '六角結界', color: 'cyan', label: 'Barrier', desc: 'A hexagon dome snaps up around the target, then shatters.' },
  heal: { cast: M.heal, kanji: '癒光', color: 'jade', label: 'Heal', desc: 'A soft circle, rising spirals and floating crosses.' },
  inferno: { cast: M.inferno, kanji: '業火', color: 'ember', label: 'Inferno', desc: 'A fire tornado spins up on the target.' },
  starfall: { cast: M.starfall, kanji: '星降', color: 'violet', label: 'Starfall', desc: 'Twenty shooting stars arc down around the target.' },
  missiles: { cast: M.missiles, kanji: '魔弾', color: 'cyan', ranged: true, label: 'Arcane missiles', desc: 'A fan of fourteen homing orbs.' },
  orb: { cast: M.orb, kanji: '霊珠', color: 'gold', charge: 0, label: 'Spirit orb', desc: 'A giant sphere gathers in the sky, then falls.' },
  supernova: { cast: X.supernova, kanji: '超新星', color: 'gold', label: 'Supernova', desc: 'A star collapses, then detonates in waves of colour.', epic: true },
  phoenix: { cast: X.phoenix, kanji: '鳳凰', color: 'ember', ranged: true, label: 'Phoenix', desc: 'A burning bird flies from the caster and bursts into a fire column.', epic: true },
  raijin: { cast: X.raijin, kanji: '雷神', color: 'violet', label: 'Raijin', desc: 'The sky crackles, then a god-sized bolt splits the screen.', epic: true },
  chain: { cast: X.chain, kanji: '連鎖雷', color: 'cyan', ranged: true, label: 'Chain lightning', desc: 'Lightning hops through eight points, then strikes them all at once.' },
  eclipse: { cast: X.eclipse, kanji: '日蝕', color: 'crimson', label: 'Eclipse', desc: 'A black sun with a burning corona rains rays down.', epic: true },
  gate: { cast: X.gate, kanji: '天門', color: 'gold', label: 'Heaven gate', desc: 'A towering circle opens above the target and fires through it.', epic: true },
  rift: { cast: X.rift, kanji: '虚空裂', color: 'violet', label: 'Void rift', desc: 'Space cracks open and spikes of light tear out of it.' },
  tempest: { cast: X.tempest, kanji: '大嵐', color: 'frost', label: 'Tempest', desc: 'A cyclone of wind ribbons wraps the target, then blows outward.' },
  cannon: { cast: X.cannon, kanji: '波動砲', color: 'cyan', ranged: true, label: 'Hyper cannon', desc: 'A long charge into a screen-wide beam that keeps hammering.', epic: true },
  fireworks: { cast: X.fireworks, kanji: '花火', color: 'gold', label: 'Fireworks', desc: 'Fourteen rockets climb and burst in every colour.' },
  mandala: { cast: X.mandala, kanji: '曼荼羅', color: 'holy', label: 'Mandala', desc: 'Five circles of different styles stack up, lift and collapse into light.', epic: true },
  ragnarok: { cast: X.ragnarok, kanji: '終焉', color: 'crimson', label: 'Ragnarok', desc: 'The finale: a meteor shower, a judgement blade and a supernova.', epic: true, grand: true },
  halo: { cast: Y.halo, kanji: '千剣光輪', color: 'gold', label: 'Sword halo', desc: 'Eighteen blades form a halo in the sky and fire down one by one.', epic: true },
  comet: { cast: Y.comet, kanji: '彗星', color: 'frost', label: 'Comet', desc: 'A giant comet crosses the whole screen and leaves a burning crater.', epic: true },
  tsunami: { cast: Y.tsunami, kanji: '大津波', color: 'cyan', label: 'Tsunami', desc: 'A curling wall of water sweeps across the target.' },
  hydra: { cast: Y.hydra, kanji: '三頭龍', color: 'jade', label: 'Hydra', desc: 'Three serpents of light spiral out of a circle and dive in turn.', epic: true },
  aurora: { cast: Y.aurora, kanji: '極光', color: 'jade', label: 'Aurora', desc: 'Curtains of northern lights, then a rain of forty light needles.' },
  seraph: { cast: Y.seraph, kanji: '熾天使', color: 'holy', label: 'Seraph', desc: 'Wings of light unfold behind the target, then a cross of light.', epic: true },
  volcano: { cast: Y.volcano, kanji: '噴火', color: 'ember', label: 'Volcano', desc: 'The floor cracks, erupts and rains twelve lava bombs.', epic: true },
  zodiac: { cast: Y.zodiac, kanji: '十二宮', color: 'violet', label: 'Zodiac', desc: 'Twelve stars join into a constellation and fire into its heart.' },
  timestop: { cast: Y.timestop, kanji: '時止', color: 'frost', label: 'Time stop', desc: 'A clock seizes the moment; when it shatters, every hit lands at once.', epic: true },
  lotus: { cast: Y.lotus, kanji: '蓮華', color: 'rose', label: 'Lotus', desc: 'A lotus of light blooms on the floor and releases a column of petals.' },
  prism: { cast: Y.prism, kanji: '虹光', color: 'holy', label: 'Prism', desc: 'A white beam strikes a crystal and splits into a sweeping rainbow.' },
  genesis: { cast: Y.genesis, kanji: '創世', color: 'gold', label: 'Genesis', desc: 'The finale: a big bang, a galaxy, eight pillars of every colour, then creation.', epic: true, grand: true },
  crescent: { cast: Z.crescent, kanji: '三日月斬', color: 'frost', ranged: true, label: 'Crescent', desc: 'Three moon-shaped slashes fly in, then one huge one splits the screen.', epic: true },
  abyss: { cast: Z.abyss, kanji: '深淵', color: 'violet', label: 'Abyss', desc: 'Nine tentacles of light rise from a portal and crush the target.', epic: true },
  blizzard: { cast: Z.blizzard, kanji: '吹雪', color: 'frost', label: 'Blizzard', desc: 'A whirling snowstorm, then the target freezes into a crystal and shatters.' },
  rainbow: { cast: Z.rainbow, kanji: '虹橋', color: 'holy', ranged: true, label: 'Rainbow bridge', desc: 'A rainbow arcs from the caster to the target and stars ride it down.' },
  nebula: { cast: Z.nebula, kanji: '星雲', color: 'violet', label: 'Nebula', desc: 'Clouds of coloured gas swirl, stars are born, then it all collapses.', epic: true },
  satellite: { cast: Z.satellite, kanji: '衛星砲', color: 'cyan', label: 'Orbital strike', desc: 'A reticle locks on, then a beam falls from orbit.', epic: true },
  cage: { cast: Z.cage, kanji: '光獄', color: 'gold', label: 'Light cage', desc: 'Twelve bars of light slam down around the target, then the cage implodes.' },
  foxfire: { cast: Z.foxfire, kanji: '狐火', color: 'cyan', ranged: true, label: 'Foxfire', desc: 'Nine spirit flames gather round the caster and dart in one by one.' },
  sunfall: { cast: Z.sunfall, kanji: '太陽墜', color: 'gold', label: 'Sunfall', desc: 'A sun is born above the target and slowly falls onto it.', epic: true },
  sanctuary: { cast: Z.sanctuary, kanji: '聖域', color: 'holy', label: 'Sanctuary', desc: 'A vast circle spreads under the target, six pillars rise, light descends.', epic: true },
  dimension: { cast: Z.dimension, kanji: '次元斬', color: 'violet', label: 'Dimension cut', desc: 'Three cuts split the whole screen, then space tears apart along them.', epic: true },
  ougi: { cast: Z.ougi, kanji: '奥義・天地無双', color: 'gold', label: 'Ougi', desc: 'The finale this library is named after: dimension cuts, a sword halo and a falling sun.', epic: true, grand: true },
  quake: { cast: Q.quake, kanji: '地裂', color: 'ember', ranged: true, label: 'Earthsplitter', desc: 'The ground splits from the caster to the target and spikes erupt along the crack.' },
  swordstorm: { cast: Q.swordstorm, kanji: '剣嵐', color: 'cyan', label: 'Sword storm', desc: 'Two dozen blades whirl round the target in a rising tornado, then stab inward.', epic: true },
  kaleidoscope: { cast: Q.kaleidoscope, kanji: '万華鏡', color: 'rose', label: 'Kaleidoscope', desc: 'Mirrored rings of coloured geometry turn, bloom and collapse.', epic: true },
  bloodmoon: { cast: Q.bloodmoon, kanji: '紅月', color: 'crimson', label: 'Blood moon', desc: 'A crimson moon rises and rains blades of red light.', epic: true },
  gravity: { cast: Q.gravity, kanji: '重力崩', color: 'violet', label: 'Gravity crush', desc: 'Rings of force slam down on the target again and again.' },
  lanterns: { cast: Q.lanterns, kanji: '灯籠流', color: 'ember', label: 'Lanterns', desc: 'Warm lanterns drift up into the sky, then fall as fire.' },
  chakram: { cast: Q.chakram, kanji: '円月輪', color: 'jade', ranged: true, label: 'Chakram', desc: 'Three spinning ring blades are thrown, circle the target twice and return.' },
  pulsar: { cast: Q.pulsar, kanji: '脈動星', color: 'frost', label: 'Pulsar', desc: 'A spinning star sweeps twin jets like a lighthouse and pulses shockwaves.', epic: true },
  titan: { cast: Q.titan, kanji: '巨神掌', color: 'gold', label: 'Titan clap', desc: 'Two giant hands of light sweep in from the sides and clap on the target.', epic: true },
  bloom: { cast: Q.bloom, kanji: '百花繚乱', color: 'jade', label: 'Hundred flowers', desc: 'A meadow of light flowers opens in a wave across the floor.' },
  starlance: { cast: Q.starlance, kanji: '星槍', color: 'holy', ranged: true, label: 'Star lance', desc: 'A giant spear of light is hurled from the caster and pierces the ground.', epic: true },
  shinra: { cast: Q.shinra, kanji: '森羅万象', color: 'holy', label: 'Shinra', desc: 'The grand finale: a kaleidoscope, a titan\'s clap, gravity and a lance from heaven.', epic: true, grand: true },
};

export const MOVE_NAMES = Object.keys(MOVES);

/**
 * Fire a move, with the cut-in first when asked. cinematic: true, false, or 'auto' (epic moves only).
 */
export function perform(S, name, from, to, o, cinematic = 'auto') {
  return S.here(() => {
  const m = MOVES[name];
  const want = cinematic === true || cinematic === 'on' || ((cinematic === 'auto' || cinematic == null) && m.epic);
  const delay = want ? cutin(S, { title: m.kanji, sub: m.label, pal: o.pal, grand: !!m.grand }) : 0;
  if (delay) S.after(delay, () => m.cast(S, from, to, o)); else m.cast(S, from, to, o);
  }, !!o.quiet);
}
