# JK Party art bible + shared API (everybody who touches a game follows this)

Why this exists (2026-12-23): the people in the games looked like nobody put any heart into them; maps and characters must all be done properly; you pick a character outside and that same character appears inside every game, so no game designs its own people any more. The app is going public, so the bar is a commercial mobile game, not a prototype.

## 1. The look: "vinyl toy" 
- Characters are collectible vinyl toys: about 2.3 heads tall, big rounded head, small pear body, mitten hands, chunky shoes. Smooth silhouettes (lathe / spheres / bevelled shapes merged together), never a bare capsule, box or cylinder standing in for a body part.
- Toon shading: 3-step gradient, warm light, cool violet-blue shadow (never grey or black shadow), a soft rim light, and a thin dark-plum outline (inverted hull, `#2a1b3d`), not black.
- Every character is recognisable from its black silhouette alone, and from behind.
- Faces carry the emotion: big eyes with a highlight, brows, mouth. They blink, look around, squint when aiming, panic when falling, cheer when winning.
- Movement has weight: squash on landing, lean into turns, arms swing, ears / tail / scarf lag behind. Nothing slides stiffly.
- Worlds: the same toon light, saturated but harmonious palettes (one dominant, one support, one accent per map), gradient sky, layered silhouettes in the distance, ground with texture variation and edges (paths, kerbs, grass tufts), props grouped into little scenes that tell a story. No flat empty planes, no lone boxes, no single-colour sky.
- Readability first on a 390x760 phone: characters and pickups pop from the background; no prop hides the player.
- Original only. Never imitate an existing game's or film's characters, names, logos, maps or UI. No downloaded assets, models, textures or fonts: everything is generated in code.
- Emoji are allowed inside UI text, not as the drawing of a person or an important world object.

## 2. Shared characters: `src/chx.js` (prefix `chx` / `CHX` / `.chx-`)
One definition per character draws all three versions (3D, 2D canvas, portrait), so they always look like the same person. The character key stays the emoji in `p.ch` / `me.ch`; every one of the 30 old emoji resolves to a character, nothing stored has to change.

```
CHX                       // [{k:'🦊', id:'fox', n:'阿狐', tag:'外卖小哥', line:'口头禅', c:[main,second,accent], ...}]
chxOf(who)                // character def. who = player id, bot id, emoji, character id or a def. Never null.
                          // Bots: worked out from the player list, the same on every phone; free characters first.

// 3D (after cmLoad3() resolved true)
const o = chx3(who, opts) // {h:1.7, fwd:'z'|'-z'|'x', team:null|0|1|'#rrggbb', ring:true|false|'#rrggbb', lod:0|1, shadow:true, outline:true, recv:false, hd:false}
o.g                       // THREE.Group, feet at y=0. The GAME owns position / rotation.y / scale.
o.set(anim, {speed, once, then, t})  // cross-fades; free to call every frame with the same anim. speed = world units per second, legs match the ground
o.face(mood, secs)        // ok happy angry hurt ko wow smug scared focus. Without it every anim has its own fitting face. Blinking is automatic
o.aim(pitch)              // radians, + = up. Upper body + head, for aim / shoot / reload / carry
o.steer(-1..1)            // for 'drive': hands and body follow the wheel
o.tick(dt)                // once per frame, dt in seconds
o.lod(0|1)                // switch live, any time (far away / many people -> 1)
o.floor(worldY)           // while jumping: keep ring + blob shadow on the ground
o.hr o.hl o.head o.back   // anchors in WORLD units (a 0.4 long gun is 0.4 long): right hand, left hand, top of head, back. +Z = forward
o.flash(cssColor, secs)   o.fade(0..1)   o.dispose()   // dispose twice is fine

anims: idle walk run sprint jump fall land roll  aim shoot reload throw  punch kick block hit  ko down crawl revive
       carry carrywalk push pull lift drop  sit drive  climb swim  wave point cheer dance1 dance2 dance3 cry sleep shrug

// 2D canvas
chx2(ctx, who, x, y, h, {anim, t, dir:1|-1, mood, team, ring:'#hex', alpha, aim, rot, shadow:true, view:'side'|'front'|'back'|'top', yaw})
                          // x,y = feet, h = height in px (sharp on high-dpi by itself), t = seconds. yaw overrides view: 0 faces you, PI/2 faces right
await chx2Warm([who...], h, ['idle','run','jump'], {view:'side'})  // draw the frames during 3-2-1 so the first run does not wait

// HTML
chxImg(who, px=96, mood='ok')   // data URL, head and shoulders, transparent, cached. No three.js, works offline
```

**Height.** `h` is the floor to the TOP OF THE SKULL, the same for every character. Ears, hats, hoods and lids stick out above it (up to about 0.35 h) and never count: use `h` for cameras and hit boxes. A good hit box is a capsule of radius `0.2 h`, height `h`; the head is about the top 45%.

**Identity.** Player colour = ring / name tag / portrait border. Team = ring + scarf. Never recolour a character.

**Cost.** lod 0: about 4k triangles + 3k outline, 5-6 draw calls (scarf adds 2). lod 1: about 1.6k + outline, at most 5. Geometry and textures are shared between copies. Use lod 1 for people further than about 12 h from the camera, or for everybody when more than 6 are on screen. `hd:true` is only for one big close-up (picker, winner stage). The first `chx3` of a character costs 20-60 ms: build everybody during loading, not in play.

**Light.** The toon light follows your directional + hemisphere light for direction and tint, but brightness is held in a readable range, so night maps work without extra lights.

### Copy-paste: a 3D game
```js
const men = {};                                   // on start (after cmLoad3)
ids.forEach(id => { const o = men[id] = chx3(id, { h: 1.7, team: teams ? teamOf(id) : null, ring: pcolor(id) }); scene.add(o.g); });
function frame(dt) {
  for (const id in men) { const o = men[id], p = pos[id], v = Math.hypot(p.vx, p.vz);
    o.g.position.set(p.x, p.y, p.z); if (v > 0.2) o.g.rotation.y = Math.atan2(p.vx, p.vz);
    o.set(p.dead ? 'ko' : p.y > 0.05 ? (p.vy > 0 ? 'jump' : 'fall') : v > 4 ? 'sprint' : v > 1.6 ? 'run' : v > 0.2 ? 'walk' : 'idle', { speed: v });
    o.floor(0); o.lod(o.g.position.distanceTo(camera.position) > 20 ? 1 : 0); o.tick(dt); }
}
men[id].set('punch', { once: true, then: 'idle' }); men[id].flash('#fff', 0.12); men[id].face('hurt', 0.6);
men[id].hr.add(gunMesh);                          // the grip at the anchor, barrel along +Z
for (const id in men) men[id].dispose();          // on leave
```
### Copy-paste: a 2D game
```js
chx2(g, id, x, groundY, 72, { anim: vx ? 'run' : 'idle', t: now / 1000, dir: vx < 0 ? -1 : 1, ring: pcolor(id) });
el.innerHTML = `<img src="${chxImg(id, 96, 'happy')}" width="48" height="48" alt="">`;
```

## 3. Shared world kit: `src/wk.js`
(Written by the owner of `wk.js` when it ships.)

## 4. Changing a shared file
`chx.js` and `wk.js` have one owner each. If the contract does not work for you, say so; do not fork your own characters. New or changed characters: `node test/chx_sheet.js <folder> line face big all d2 img id=fox` draws the check sheets, then `node test/t_chx.js`.

## 5. Judge your own pictures
Take portrait 390x760 and landscape 844x390 screenshots of real play, look at them, and ask: would someone pay for this? Does any part look like a primitive somebody forgot to finish? Look at 1x and 2x pixel density, in daylight and at night, with people at their real size (60-120 px). At least three rounds. State in your report what still looks weak.

## 6. Quality levels and real-GPU pictures (added 2026-12-23 after review)
- Budget per frame, everything included: map high 250k triangles / 60 draw calls, medium 130k, low 60k. One character with outline: about 7k near, 3k far.
- The world kit provides three quality levels and one shared automatic switch. A game falls back to its 2D view only after "low" is still too slow, and measures with the real, unclamped frame time.
- Take 3D pictures and fps numbers on the real GPU: `L.boot({ args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] })`. Logic tests stay on the default renderer.
