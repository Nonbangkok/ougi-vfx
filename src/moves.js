// Every skill by name, with its default colour, wind-up and whether it travels from caster to target.
// cast(S, from, to, o) is the same shape for all of them.

import { beam, nova, pillars, storm } from './skills.js';
import * as M from './skills2.js';
import * as X from './skills3.js';

const at = fn => (S, from, to, o) => fn(S, to, o);

export const MOVES = {
  beam: { cast: beam, color: 'cyan', charge: .9, ranged: true, label: 'Beam', desc: 'A charged energy beam tears across the screen into the target.' },
  nova: { cast: at(nova), color: 'gold', charge: .95, label: 'Nova', desc: 'Light gathers to a point, then detonates as a shockwave dome.' },
  pillars: { cast: at(pillars), color: 'gold', label: 'Holy pillars', desc: 'A magic circle opens on the floor and raises a ring of light pillars.' },
  storm: { cast: at(storm), color: 'cyan', label: 'Storm', desc: 'Fifteen branching lightning strikes around the target.' },
  meteor: { cast: M.meteor, color: 'ember', label: 'Meteor', desc: 'Five burning rocks rain down, the last one huge.' },
  glacier: { cast: M.glacier, color: 'frost', label: 'Glacier', desc: 'Rings of ice spikes burst out of the floor and shatter.' },
  slash: { cast: M.slash, color: 'crimson', label: 'Thousand cuts', desc: 'A flurry of crescent slashes, then a final X.' },
  singularity: { cast: M.singularity, color: 'violet', label: 'Singularity', desc: 'An accretion disk pulls the screen in, then bursts.' },
  sakura: { cast: M.sakura, color: 'rose', label: 'Sakura storm', desc: 'A vortex of petals closes in and blows apart.' },
  dragon: { cast: M.dragon, color: 'jade', ranged: true, label: 'Dragon', desc: 'A serpent of light loops up from the caster and dives into the target.' },
  arrows: { cast: M.arrows, color: 'holy', label: 'Arrow rain', desc: 'A sky circle opens and rains seventy arrows of light.' },
  sword: { cast: M.sword, color: 'holy', label: 'Judgement', desc: 'A giant blade of light drops from the sky and cracks the floor.' },
  barrier: { cast: M.barrier, color: 'cyan', label: 'Barrier', desc: 'A hexagon dome snaps up around the target, then shatters.' },
  heal: { cast: M.heal, color: 'jade', label: 'Heal', desc: 'A soft circle, rising spirals and floating crosses.' },
  inferno: { cast: M.inferno, color: 'ember', label: 'Inferno', desc: 'A fire tornado spins up on the target.' },
  starfall: { cast: M.starfall, color: 'violet', label: 'Starfall', desc: 'Twenty shooting stars arc down around the target.' },
  missiles: { cast: M.missiles, color: 'cyan', ranged: true, label: 'Arcane missiles', desc: 'A fan of fourteen homing orbs.' },
  orb: { cast: M.orb, color: 'gold', charge: 0, label: 'Spirit orb', desc: 'A giant sphere gathers in the sky, then falls.' },
  supernova: { cast: X.supernova, color: 'gold', label: 'Supernova', desc: 'A star collapses, then detonates in waves of colour.', epic: true },
  phoenix: { cast: X.phoenix, color: 'ember', ranged: true, label: 'Phoenix', desc: 'A burning bird flies from the caster and bursts into a fire column.', epic: true },
  raijin: { cast: X.raijin, color: 'violet', label: 'Raijin', desc: 'The sky crackles, then a god-sized bolt splits the screen.', epic: true },
  chain: { cast: X.chain, color: 'cyan', ranged: true, label: 'Chain lightning', desc: 'Lightning hops through eight points, then strikes them all at once.' },
  eclipse: { cast: X.eclipse, color: 'crimson', label: 'Eclipse', desc: 'A black sun with a burning corona rains rays down.', epic: true },
  gate: { cast: X.gate, color: 'gold', label: 'Heaven gate', desc: 'A towering circle opens above the target and fires through it.', epic: true },
  rift: { cast: X.rift, color: 'violet', label: 'Void rift', desc: 'Space cracks open and spikes of light tear out of it.' },
  tempest: { cast: X.tempest, color: 'frost', label: 'Tempest', desc: 'A cyclone of wind ribbons wraps the target, then blows outward.' },
  cannon: { cast: X.cannon, color: 'cyan', ranged: true, label: 'Hyper cannon', desc: 'A long charge into a screen-wide beam that keeps hammering.', epic: true },
  fireworks: { cast: X.fireworks, color: 'gold', label: 'Fireworks', desc: 'Fourteen rockets climb and burst in every colour.' },
  mandala: { cast: X.mandala, color: 'holy', label: 'Mandala', desc: 'Five circles of different styles stack up, lift and collapse into light.', epic: true },
  ragnarok: { cast: X.ragnarok, color: 'crimson', label: 'Ragnarok', desc: 'The finale: a meteor shower, a judgement blade and a supernova.', epic: true },
};

export const MOVE_NAMES = Object.keys(MOVES);
