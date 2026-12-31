# Art and interface brief

Maroonillion is a daily UChicago trivia game in the Krillion family. Its cousins (Berkrillion, UCLA
Krillion, Woxbrillion) each have a full-window pixel-art campus, a small mascot, and a journey that the
score drives. Ours has to be cuter and more specific than all of them. It must look like a UChicago
student with real pixel-art skill made it for friends.

## How it fits together
- `src/themes/<id>.tsx` exports one `Theme` (see `src/themes/types.ts`). `scene()` is called once: bake
  sprites there. It gives back `draw(ctx, frame)`, called 60 times a second. Load the art with `import()` and
  bake in slices (a generator that yields), so that the page never freezes. Read the comments in types.ts.
- `src/themes/<id>.css` restyles the interface. Scope every rule under `[data-theme="<id>"]`.
  `src/app/base.css` holds the structure and the CSS variables to override. Markup is in
  `src/components/Game.tsx`, mirrored in `src/components/Studio.tsx`.
- `src/pixel/kit.ts` has drawing helpers. `src/pixel/ash.ts` draws Ash, the mascot, about 20x24.
- Keep what belongs to one version in `src/themes/<id>/`. What all four share is in `base.css`, `Game.tsx` and `Stage.tsx`, and
  changing those changes every version. See [CODE.md](CODE.md) first.
- Look at your work: `node scripts/shoot.mjs <id> desktop 0,350,700 --phase ask --out shots/<id>` then
  open the PNGs with Read. Also phases home, reveal (`--tier 0|10|30|60|85|100`), done; sizes phone, small, side (a phone on its side), wide, ultra.
  It needs `npm run dev`, or a build made and started with `ALLOW_LOCAL=1`.

## Pixel rules
- One pixel size. Whole coordinates only. No anti-aliasing, no `arc`, no `stroke`, no canvas blur, no
  shadows, no canvas text except letters you draw as pixels.
- Choose a palette of about 24-32 colours for the scene and stick to it. Shade by shifting hue (shadows
  go toward blue or plum, light toward cream or gold), never by adding black or white.
- Light comes from one side. Give big shapes 3-4 tones, edge highlights and selective dark outlines.
  Texture (brick, limestone blocks, snow edges, books) appears in clusters, not as even noise.
- Overlap and depth: near, middle and far layers with less contrast as things get farther away.
- Small stories: a sleeping student, a bike under snow, a squirrel, a lamp that flickers. Put in at
  least ten, and spread them along the journey.
- Real places must be recognisable to somebody who walks past them daily. Look at photos first:
  download a few from Wikimedia Commons with curl into your scratch folder and open them with Read.
  Use them to learn proportions and details. Never trace or embed them. Do not draw official logos,
  the University shield or the official phoenix.
- `f.pos` (0-700) moves the journey. `f.pos !== f.target` means Ash is on the move. Reveal reacts to
  `f.tier`: a miss is sad and small, 10 is a shrug, 100 is a real event. No strobing. Respect `f.calm`.
- The card covers `f.panel`. Compose so that Ash and the current place are always in the visible part, on
  desktop (card at bottom centre) and on phones (card on the bottom 55-65% of a tall screen, and the whole
  lower half when the keyboard is open). Work from f.w, f.h and f.panel, not from constants.
- Under 5 ms a frame. Bake static things. Never call Math.random() while drawing; use hash().

## Interface rules
- The card belongs to the world of the scene: same outline weight, same palette. Body text stays at least
  4.5:1 contrast and at least 16px. Tap targets at least 40px.
- The words are short, dry and student-written. No marketing talk, no exclamation spam, no em dashes.
- No gradients in the interface, no glass blur, no glow, no rounded-pill cards, no emoji, no purple-to-blue,
  no generic sparkle. If a detail would fit any other school's version, replace it.
