# Ougi VFX

Gacha-game ultimate effects for the web. *Ougi* (奥義) is a fighter's secret finishing move.

**66 skills with synthesized sound · 13 summoning circle styles · 18 morph shapes plus any text · 9 colour presets plus any hex.**

Hold a button and energy spirals into it, rings tighten and the button shakes. Let go and a meteor, a dragon of light, a falling sun, a halo of swords or cuts that split the whole screen hit the target, the screen ripples with a shockwave and thousands of sparks spray off the hit. Magic circles draw themselves line by line as a progress value rises, then lift apart and summon. A cloud of tens of thousands of points bursts and re-forms as a phoenix, a black hole, a butterfly or your own words, with a lens-like depth of field.

The [gallery](https://nonbangkok.github.io/ougi-vfx/) plays every skill, circle and shape at once, each on its own loop.

Everything draws on one full-viewport WebGL2 canvas over your page: HDR colour, a seven-level bloom, screen-space shockwave distortion and chromatic aberration. The canvas uses `mix-blend-mode: screen`, so it only ever adds light, never blocks clicks, and hides itself whenever nothing is playing. No dependencies, no build step, MIT licensed.

**Sound.** Every hit, slash, thunderclap, chime and cut-in is synthesized live with WebAudio: no audio files, nothing to download. Browsers only allow audio after the first click or key press, so effects stay silent until then. Turn it off with `ougi.sound.enabled = false`, set `ougi.sound.volume` (0 to 1), or add `muted` to any element.

```html
<script type="module" src="ougi-vfx/ougi.js"></script>

<ougi-ult skill="meteor" target="#boss">Hold · Meteor</ougi-ult>
<ougi-summon value="0.4" pattern="clockwork" color="frost">40%</ougi-summon>
<ougi-morph shapes="text:Hello, phoenix, blackhole, butterfly" interval="4500"></ougi-morph>
```

## Skills

| skill | default colour | what happens |
|---|---|---|
| `beam` | cyan | A charged energy beam tears across the screen into the target. *Ranged.* |
| `nova` | gold | Light gathers to a point, then detonates as a shockwave dome. |
| `pillars` | gold | A magic circle opens on the floor and raises a ring of light pillars. |
| `storm` | cyan | Fifteen branching lightning strikes around the target. |
| `meteor` | ember | Five burning rocks rain down, the last one huge. |
| `glacier` | frost | Rings of ice spikes burst out of the floor and shatter. |
| `slash` | crimson | A flurry of crescent slashes, then a final X. |
| `singularity` | violet | An accretion disk pulls the screen in, then bursts. |
| `sakura` | rose | A vortex of petals closes in and blows apart. |
| `dragon` | jade | A serpent of light loops up from the caster and dives into the target. *Ranged.* |
| `arrows` | holy | A sky circle opens and rains seventy arrows of light. |
| `sword` | holy | A giant blade of light drops from the sky and cracks the floor. |
| `barrier` | cyan | A hexagon dome snaps up around the target, then shatters. |
| `heal` | jade | A soft circle, rising spirals and floating crosses. |
| `inferno` | ember | A fire tornado spins up on the target. |
| `starfall` | violet | Twenty shooting stars arc down around the target. |
| `missiles` | cyan | A fan of fourteen homing orbs. *Ranged.* |
| `orb` | gold | A giant sphere gathers in the sky, then falls. |
| `supernova` | gold | A star collapses, then detonates in waves of colour. *Epic.* |
| `phoenix` | ember | A burning bird flies from the caster and bursts into a fire column. *Ranged, epic.* |
| `raijin` | violet | The sky crackles, then a god-sized bolt splits the screen. *Epic.* |
| `chain` | cyan | Lightning hops through eight points, then strikes them all at once. *Ranged.* |
| `eclipse` | crimson | A black sun with a burning corona rains rays down. *Epic.* |
| `gate` | gold | A towering circle opens above the target and fires through it. *Epic.* |
| `rift` | violet | Space cracks open and spikes of light tear out of it. |
| `tempest` | frost | A cyclone of wind ribbons wraps the target, then blows outward. |
| `cannon` | cyan | A long charge into a screen-wide beam that keeps hammering. *Ranged, epic.* |
| `fireworks` | gold | Fourteen rockets climb and burst in every colour. |
| `mandala` | holy | Five circles of different styles stack up, lift and collapse into light. *Epic.* |
| `ragnarok` | crimson | The finale: a meteor shower, a judgement blade and a supernova. *Epic.* |
| `halo` | gold | Eighteen blades form a halo in the sky and fire down one by one. *Epic.* |
| `comet` | frost | A giant comet crosses the whole screen and leaves a burning crater. *Epic.* |
| `tsunami` | cyan | A curling wall of water sweeps across the target. |
| `hydra` | jade | Three serpents of light spiral out of a circle and dive in turn. *Epic.* |
| `aurora` | jade | Curtains of northern lights, then a rain of forty light needles. |
| `seraph` | holy | Wings of light unfold behind the target, then a cross of light. *Epic.* |
| `volcano` | ember | The floor cracks, erupts and rains twelve lava bombs. *Epic.* |
| `zodiac` | violet | Twelve stars join into a constellation and fire into its heart. |
| `timestop` | frost | A clock seizes the moment; when it shatters, every hit lands at once. *Epic.* |
| `lotus` | rose | A lotus of light blooms on the floor and releases a column of petals. |
| `prism` | holy | A white beam strikes a crystal and splits into a sweeping rainbow. |
| `genesis` | gold | The finale: a big bang, a galaxy, eight pillars of every colour, then creation. *Epic.* |
| `crescent` | frost | Three moon-shaped slashes fly in, then one huge one splits the screen. *Ranged, epic.* |
| `abyss` | violet | Nine tentacles of light rise from a portal and crush the target. *Epic.* |
| `blizzard` | frost | A whirling snowstorm, then the target freezes into a crystal and shatters. |
| `rainbow` | holy | A rainbow arcs from the caster to the target and stars ride it down. *Ranged.* |
| `nebula` | violet | Clouds of coloured gas swirl, stars are born, then it all collapses. *Epic.* |
| `satellite` | cyan | A reticle locks on, then a beam falls from orbit. *Epic.* |
| `cage` | gold | Twelve bars of light slam down around the target, then the cage implodes. |
| `foxfire` | cyan | Nine spirit flames gather round the caster and dart in one by one. *Ranged.* |
| `sunfall` | gold | A sun is born above the target and slowly falls onto it. *Epic.* |
| `sanctuary` | holy | A vast circle spreads under the target, six pillars rise, light descends. *Epic.* |
| `dimension` | violet | Three cuts split the whole screen, then space tears apart along them. *Epic.* |
| `ougi` | gold | The finale this library is named after: dimension cuts, a sword halo and a falling sun. *Epic.* |
| `quake` | ember | The ground splits from the caster to the target and spikes erupt along the crack. *Ranged.* |
| `swordstorm` | cyan | Two dozen blades whirl round the target in a rising tornado, then stab inward. *Epic.* |
| `kaleidoscope` | rose | Mirrored rings of coloured geometry turn, bloom and collapse. *Epic.* |
| `bloodmoon` | crimson | A crimson moon rises and rains blades of red light. *Epic.* |
| `gravity` | violet | Rings of force slam down on the target again and again. |
| `lanterns` | ember | Warm lanterns drift up into the sky, then fall as fire. |
| `chakram` | jade | Three spinning ring blades are thrown, circle the target twice and return. *Ranged.* |
| `pulsar` | frost | A spinning star sweeps twin jets like a lighthouse and pulses shockwaves. *Epic.* |
| `titan` | gold | Two giant hands of light sweep in from the sides and clap on the target. *Epic.* |
| `bloom` | jade | A meadow of light flowers opens in a wave across the floor. |
| `starlance` | holy | A giant spear of light is hurled from the caster and pierces the ground. *Ranged, epic.* |
| `shinra` | holy | The grand finale: a kaleidoscope, a titan's clap, gravity and a lance from heaven. *Epic.* |

Ranged skills fly from the caster to the target; the rest go off on the target.

**Cut-ins.** Epic skills open with a gacha-style cut-in: the page dims, a slanted band with the skill's kanji name (超新星, 鳳凰, 創世 …) slams across the screen while speed lines rush in, then the skill fires into the dark. Set `cinematic="on"` or `"off"` on `<ougi-ult>`, or pass `cinematic: true | false` to the script API; the default, `auto`, plays it for epic skills only. Every move's kanji name is in `MOVES[name].kanji`. The four finales (`ragnarok`, `genesis`, `ougi`, `shinra`) get the grand version: letterbox bars close in, a first band reading 奥義 sweeps the other way, a white slice crosses the screen, then the name lands with taiko hits.

**Colours:** `cyan` `gold` `violet` `crimson` `jade` `rose` `ember` `frost` `holy`, or any `#hex`.

## Elements

### `<ougi-ult>`

A button you hold to charge. Release when the bar is full to cast; release early and it fizzles. Space and Enter work too.

| attribute | default | |
|---|---|---|
| `skill` | `beam` | any skill above |
| `target` | — | CSS selector for what it hits. Without one, ranged skills fire across the screen and the others go off on the button. |
| `color` | per skill | a preset or `#hex` |
| `charge` | `900` | ms to fully charge. `0` casts on press. |
| `size` | `1` | scales the whole effect |
| `cinematic` | `auto` | `on`, `off` or `auto` (cut-in for epic skills only) |
| `muted` | — | cast without sound |
| `disabled` | — | |

Events: `ougi-cast` on the button; `ougi-impact` on the target each time it is hit (`detail: { skill, at, index }`). Method: `cast()` fires without the hold.

### `<ougi-summon>`

A procedural four-layer magic circle. Each layer draws itself around the ring as `value` goes from 0 to 1. At 1 the layers lift apart, spin up and release a burst (facing the viewer) or a pillar of light (when tilted like a floor).

| attribute | default | |
|---|---|---|
| `value` | `0` | 0..1. Crossing 1 summons. |
| `pattern` | by seed | `arcane` `hexagram` `pentacle` `sun` `moon` `clockwork` `bagua` `flower` `runic` `celestial` `tech` `metatron` `thorn` |
| `color` | `gold` | a preset or `#hex` |
| `seed` | random | the same seed draws the same variation |
| `tilt` | `0` | degrees the circle is tipped back. `0` faces you; around `65` lies on the floor and summons a pillar. |
| `inscription` | — | text written around the inner ring, in the element's font |
| `muted` | — | summon without sound |

Event: `ougi-summoned`. Methods: `summon()`, `reroll()`. Whatever you put inside the element sits in the middle of the circle. Small circles use smaller textures automatically.

### `<ougi-morph>`

A 3D point cloud that morphs between shapes. Points off the focal plane swell into soft discs. Move the pointer to tilt it; click to scatter it into the next shape.

| attribute | default | |
|---|---|---|
| `shapes` | `galaxy, lotus, dragon` | comma list of shapes; `text:Anything` forms text in the element's font |
| `interval` | `4500` | ms between automatic morphs, `0` for manual |
| `count` | `60000` | number of points |
| `muted` | — | morph without sound |

**Shapes:** `galaxy` `lotus` `dragon` `heart` `phoenix` `sword` `crown` `butterfly` `planet` `blackhole` `crystal` `moon` `tree` `knot` `dna` `atom` `star` `sakura`, and `text:…`.

Methods: `morph(spec)`, `next()`. Give the element a height; the shape fits inside it.

## Script API

```js
import { ougi } from './ougi-vfx/ougi.js';

ougi.meteor(enemy, { color: 'ember' });               // skills that hit a spot take (at, options)
ougi.dragon(button, enemy, { size: 1.2 });            // ranged ones take (from, to, options)
ougi.cast('sword', null, { x: e.clientX, y: e.clientY });
ougi.storm(enemy, { onImpact: (at, i) => hurt(enemy) });

ougi.skills; ougi.circles; ougi.shapes; ougi.colors;   // every name, for building menus
ougi.flash(1); ougi.shake(12); ougi.wave(element);
ougi.configure({ shakePage: true });                  // also shake document.body (off by default)
ougi.configure({ juice: .2, density: .4, exposure: .55 }); // tone everything down when many effects play at once
ougi.configure({ anchor: 'screen' });                // pin effects to the viewport instead of the page
ougi.configure({ sound: false });                    // or ougi.sound.enabled = false; ougi.sound.volume = .4
ougi.supported;                                       // false without WebGL2
```

Points can be elements, `[x, y]` or `{ x, y }` in viewport pixels. Options: `color`, `size`, `charge` (seconds of wind-up for `beam` and `nova`, `0` to skip), `cinematic`, `muted` and `onImpact`.

## Notes

- Effects glow best on dark backgrounds: screen blending over white adds nothing visible.
- Persistent elements only render while on screen, and the canvas stops entirely when nothing is playing.
- `juice` scales flashes, shake, shockwaves and colour fringing; `density` scales particle counts; `exposure` scales overall brightness. All default to 1.
- Effects stay where they were cast: scroll the page and they move with it, like the element they hit. `anchor: 'screen'` pins them to the viewport instead. Cut-ins always fill the screen.
- `prefers-reduced-motion` turns off shake, shockwaves and colour fringing, caps flashes and thins out particles.
- The canvas renders at up to 2× device pixels, capped at about 2.6 million pixels so large screens stay smooth.
- Needs WebGL2. Without it the elements stay plain buttons and boxes and every call does nothing.

## Try it

```sh
python3 -m http.server 8000     # from this folder
# open http://localhost:8000/
```

## Layout

```
ougi.js          entry: registers the elements, exports the ougi API
src/stage.js     the shared canvas: timeline, bloom, shockwaves, god rays, render loop
src/batch.js     per-frame quads, rings, shells and tapered energy ribbons
src/particles.js spark simulation
src/prims.js     rings, shells, bursts, lightning, light pillars
src/skills.js    beam, nova, pillars, storm and the charge aura
src/skills2.js   fourteen more skills, meteor to orb
src/skills3.js   twelve epic skills, supernova to ragnarok
src/skills4.js   twelve more, halo to genesis
src/skills5.js   twelve more, crescent to ougi
src/skills6.js   twelve more, quake to shinra
src/audio.js     synthesized sound effects: explosions, slashes, thunder, chimes, the cut-in
src/cinema.js    the cut-in: page dim, name band and speed lines
src/moves.js     every skill by name with its defaults
src/sprites.js   star, petal, cross and hex-shield textures
src/circle.js    the thirteen magic-circle styles
src/morph.js     the morph layer and the first three shapes
src/shapes.js    the other fifteen shapes
src/elements.js  <ougi-ult>, <ougi-summon>, <ougi-morph>
```

## License

MIT
