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
                          // Colours: 12 characters x 4. d.id = 'fox', d.vk = 'fox-2' (character + colour), d.vn = 2. Two people with the same
                          // character get different colours by themselves. Always pass the PLAYER ID to chx3 / chx2 / chxImg, not d.id, or the colour is lost.
                          // Compare characters with d.id, never with ===. The room keeps the result in p.sk (written by save()), so it does not change during a match.
chxVar(who, n)            // the same character in colour n (0..3)

// 3D (after cmLoad3() resolved true)
const o = chx3(who, opts) // {h:1.7, fwd:'z'|'-z'|'x', team:null|0|1|'#rrggbb', ring:true|false|'#rrggbb', lod:0|1, shadow:true, outline:true, recv:false, hd:false, even:false}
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
chx2(ctx, who, x, y, h, {anim, t, dir:1|-1, mood, team, ring:'#hex', alpha, aim, rot, shadow:true, view:'side'|'front'|'back'|'top', yaw, even})
                          // x,y = feet, h = height in px (sharp on high-dpi by itself), t = seconds. yaw overrides view: 0 faces you, PI/2 faces right
await chx2Warm([who...], h, ['idle','run','jump'], {view:'side'})  // draw the frames during 3-2-1 so the first run does not wait

// HTML
chxCls(who)                     // class name for the portrait: avatar() uses it, or <span class="cxi ${chxCls(id)}">. The picture comes from a stylesheet, so re-rendering costs nothing
chxLive(canvas, who)            // small living 2D character (home page). Stops by itself when the canvas leaves the page. .set(who)
chxPick({cur, ok(emoji), taken:[{id,n,c}], alive()})   // full-screen picker. 3D when three.js is there, otherwise 2D
chxImg(who, px=96, mood='ok')   // data URL, head and shoulders, transparent, cached. No three.js, works offline
```

**Height.** `h` is the nominal height: floor to the TOP OF THE SKULL. Characters are drawn 0.92 h (rabbit) to 1.1 h (panda) so a room looks like different people; hit boxes and cameras still use `h` for everyone. **Games with aiming or hit boxes (snipe, horde, cam, bow, shoot, hook) and hide must pass `even:true` to `chx3` / `chx2`**: everybody is then exactly 1.0 h, so nobody is easier or harder to hit because of the character. Ears, hats, hoods and lids stick out above it (up to about 0.35 h) and never count: use `h` for cameras and hit boxes. A good hit box is a capsule of radius `0.2 h`, height `h`; the head is about the top 45%.

**Identity.** Player colour = ring / name tag / portrait border. Team = ring + scarf. Never recolour a character.

**Cost.** One person = 2 draw calls (body with outline, ring with blob shadow) whatever the character. Four levels of detail are picked by the height ON SCREEN in real pixels (`CHX_LV`): close-up, near (about 2k triangles, above 150 px), play distance (about 1.3k, 56-150 px), far (about 300). Nothing to call: `tick` does it, plus fewer animation steps far away and almost none off screen, no shadow for far ones. `o.lod(1)` only sets a ceiling (never the best level). The simpler levels are made in a Web Worker from the moment the lobby shows the portraits; until one is ready the better one is shown. `tick` creates no objects: keep it that way (`test/perf_chx.js` counts bytes per frame). `hd:true` is only for one big close-up (picker, winner stage). Build everybody during loading, not in play.

**Your own big props** (cars, guns, monsters: one vertex-coloured body mesh + one outline mesh): call `chxLodM(body, line)` once and they get four levels by screen size too. For an InstancedMesh give a fixed level: `chxLodM(body, line, 2)`.

**Light.** The toon light follows your directional + hemisphere light for direction and tint, but brightness is held in a readable range, so night maps work without extra lights.

### Copy-paste: a 3D game
```js
const men = {};                                   // on start (after cmLoad3)
ids.forEach(id => { const o = men[id] = chx3(id, { h: 1.7, team: teams ? teamOf(id) : null, ring: pcolor(id) }); scene.add(o.g); });
function frame(dt) {
  for (const id in men) { const o = men[id], p = pos[id], v = Math.hypot(p.vx, p.vz);
    o.g.position.set(p.x, p.y, p.z); if (v > 0.2) o.g.rotation.y = Math.atan2(p.vx, p.vz);
    o.set(p.dead ? 'ko' : p.y > 0.05 ? (p.vy > 0 ? 'jump' : 'fall') : v > 4 ? 'sprint' : v > 1.6 ? 'run' : v > 0.2 ? 'walk' : 'idle', { speed: v });
    o.floor(0); o.tick(dt); }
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
Every map is built from this file: sky, light, ground, props, effects, quality levels. Needs three (call it after `cmLoad3()`). Everything comes from a `seed`, so all phones build the same map. Collision stays the game's job.

**Themes** (`WK_THEMES`): `kampung` (day, sea), `market` (night market), `house` (indoor), `sunset` (beach, sun low over the sea at -z), `forest` (day jungle), `camp` (forest camp at night), `candy` (dessert land), `neon` (city at night, wet road), `village` (day countryside), `snow` (snowy town), `desert` (oasis). Other names that work: `day` `farm` = village, `dessert` `sweet` = candy, `city` `cyber` = neon, `winter` `ice` = snow, `oasis` `dune` = desert, `night` `nightmarket` = market, `indoor` `room` = house, `beach` `island` = sunset, `jungle` `wood` = forest, `horde` `campnight` = camp. An unknown name gives kampung.

### Copy-paste: a whole map
```js
const W = wkMap(scene, renderer, 'market', {
  seed: 7, size: 30,                                        // size = how wide the map is (m), sets how far shadows reach
  items: [['stall', -4, 0, 0.4], ['crate', 1, 2, 0, { seed: 2 }], ['bulbs', 0, 3, 0, { len: 9 }]], // [name, x, z, ry, options]
  ground: { w: 24, d: 30, paths: [{ pts: [[0, 12], [1, 0], [0, -12]], w: 3, k: 'dirt' }] },        // k: dirt | road | stone
});                                                          // indoor: floors: [{ x, z, w, d, k: 'wood' }]
function frame(realDt) {                                     // realDt = real seconds, NOT clamped
  if (wkAuto(W, renderer, realDt) === '2d') return go2D();   // still too slow on the lowest level: use the 2D view
  W.focus(me.x, me.z); W.tick(Math.min(realDt, 0.05), camera); fx.tick(Math.min(realDt, 0.05)); renderer.render(scene, camera);
}
W.dispose(); fx.dispose();                                   // on leave
```
**During a countdown** use `const W = await wkMapA(scene, renderer, theme, o)`: it prepares the props and the ground a few milliseconds at a time, so the countdown keeps moving, and the last step is short. Or start `wkWarm(theme, o)` early (lobby, ready screen) with the same `o` and call `wkMap` later. If the player may leave while you wait, check that the game is still open after the `await`, and dispose `W` if it is not.

**Scenery around the map** comes with the theme (trees, houses, hedges; not on `island`). It has no collision and starts about 3 m outside `ground` w / d. `belt: false` turns it off, `beltN: 0.5` halves it. Paths that end at the edge stay open.

A finished scene for a picture or a menu: `W.ready(camera)` once (loads all fine detail at once; in a game it fills in by itself over the first second).

### The parts
| Call | What it does |
|---|---|
| `wkWorld(scene, renderer, theme, {seed, size, shadowR, clouds, q})` | Sky, fog, light, shadows only. `wkMap` already calls it |
| `wkGround(theme, {shape:'rect'/'disc'/'island'/'coast', w, d, r, paths, stamps, marks, keep, seed})` | Painted ground. `keep: [{x,z,w,d}]` = no grass there. `shore: {z}` for coast |
| `wkSet(items, {seed, lamps})` | Many fixed props merged into a few draws. Without `wkMap`, call `.lod(camera, W.Q)` now and then |
| `wkFloors([{x,z,w,d,k}], opts)` | Indoor / paved floors: wood deck tile check kitchen carpet mat concrete alley street plaza |
| `wkProp(name, {seed, color, s})` | One prop that moves. Feet at y 0, front faces +z. `.dispose()` when done |
| `wkScatter(name, [[x, z, ry, s, y]], {seed})` | Many copies, looks the same as `wkProp`. Move with `.set(i, x, z, ry, s, y)`, then `.done(count)` |
| `wkFx(scene)` | `dust smoke hit spark confetti splash coins ring` `(x, y, z)`, `text('+10', x, y, z, {c, s, t})`, `.tick(dt)`. One draw for all |
| `wkMat(color, {emissive, flat, map, alpha})` | Same toon look for your own parts. Shared: do not change or dispose it |
| `wkBlob(r)` | Soft shadow under a person. Use it when `W.blob` is true (medium and low) |
| `W.lightAt(x, z)` | Lamp light on that spot: `{r, g, b, k, x, z}`. k = strength 0 to 1, x / z = direction to the light |
| `W.reshadow()` | After moving something big (medium keeps its shadow picture) |
| `WK_PROPS[name]` | `{size:[w, h, d], foot:[w, d], solid}`. `size` is measured from the model. Use `foot` (when there) for collision. `wkSize(name, o)` measures one with options such as `w` or `len` |

### Props (197). `seed: 1, 2, 3...` picks the variant and colour
- **House**: chair stool armchair sofa coffeetable table tableround bed wardrobe bookshelf(w) tv(on) desk lampfloor lamptable plant vase pillow clock wallclock painting rug(w,d) shoes ball teddy toyblocks umbrellastand fan suitcase box fridge counter(w) sink stove pot ricecooker kettle washer toilet bathtub basket bin waterjug books duck guitar violin radio fishbowl metronome cattree statue engine piano mattress mirror wall
- **Night market**: stall shophouse lamppost bulbs(len) lanternstand plasticstool foldtable crate cone gastank scooter trashcan sack planter bucket powerpole wires parasol fruitbox coolerbox barrel kerb manhole cat steamer burner signboard cart bench vendingmachine clawmachine balloonstand lorry
- **Kampung**: tuft palm tree bush flowers rock banana stilthouse fence boat jetty jar signpost netrack crabpot laundry chicken
- **Beach**: beachhut lounger surfboard sandcastle guardtower dunegrass boulder torch lighthouse buoy crab shell driftwood wreck
- **Forest / camp**: pine jungletree fern mushroom(v:'glow') log stump(v:'axe') tent campfire(on) sandbags barricade watchtower camplantern campgate cabin firewood ruin totem woodbridge(len) frog
- **Dessert land**: lollipop candycane gumdrop cupcake icecream donut cookie pudding macaron(n) candytree gingerhouse waferfence chocobar marshmallow
- **City**: neontower(h) neonsign billboard neonlamp trafficlight(on: 0 green 1 yellow 2 red) car busstop arcade hydrant
- **Countryside**: windmill barn tractor haybale scarecrow well cropbed sunflower cow
- **Race / obstacle course**: arch(v:'mula' start | 'tamat' finish, k:'race'|'candy'|'neon', w) tyrewall bunting(len)
- **Snow**: snowpine(v:'xmas') snowman igloo snowpile snowrock iceblock icecrystal sled penguin snowcabin
- **Desert**: cactus cactusball mesa rockarch skull tumbleweed adobe nomadtent sandruin camel boulder(v:'dry')
- **Neighbourhood**: cottage(on = lights) hedge mailbox
- **wall** `{len, h, v:'paper'|'panel'|'tile'|'wood'|'brick'|'plain', color, holes:[{x, w, y, h, k:'window'|'door'|'arch'}]}`: runs along x, pattern faces +z.
- **lorry**: cab at -z, open back and ramp at +z, bed floor 0.4 m high.

### Quality levels and budgets (map only, per frame, outline and shadows included)
| Level | Triangles | Draws | What is on |
|---|---|---|---|
| high | 250k | 60 | live shadows, outlines, reflections, 2x pixels |
| medium | 130k | 60 | stored shadows + `wkBlob`, near outlines, 1.5x pixels (touch phones start here) |
| low | 60k | 60 | no shadows, outlines or reflections |

`window.__wkQ = 'low'` forces a level for a test. Judge a map at all three.

### Rules
1. Fixed things go in `items`. Only things that move use `wkProp`. Hundreds of the same use `wkScatter`.
2. Give shops invented names. Group props into small scenes; leave no big empty floor.
3. Pass the real frame time to `wkAuto`, or it cannot see a slow phone.
4. Every `wkProp`, `wkScatter`, `wkFx` and map must be disposed on leave.
5. After changing `wk.js`: `node test/t_wk.js`.

## 4. Changing a shared file
`chx.js` and `wk.js` have one owner each. If the contract does not work for you, say so; do not fork your own characters. New or changed characters: `node test/chx_sheet.js <folder> line face big all d2 img id=fox` draws the check sheets (`cols` = every colour), then `node test/t_chx.js` and `node test/t_cast.js`. How to add or remove a main character, or a colour: the comment above `const CHX` in `src/chx.js`. The shader knows nothing about colours. Each colour in use costs one list of vertex colours per level of detail (`chxMCv`) and one pattern texture drawn once with recoloured pens (`chxSkin`); the shape is shared, there are no extra draw calls, and everything is freed when the last person with that character is gone.

## 5. Judge your own pictures
Take portrait 390x760 and landscape 844x390 screenshots of real play, look at them, and ask: would someone pay for this? Does any part look like a primitive somebody forgot to finish? Look at 1x and 2x pixel density, in daylight and at night, with people at their real size (60-120 px). At least three rounds. State in your report what still looks weak.

## 6. Quality levels and real-GPU pictures (added 2026-12-23 after review)
- Budget per frame, everything included: map high 250k triangles / 60 draw calls, medium 130k, low 60k. One character with outline: about 2k above 150 px, 1.3k at play distance, 0.3k far.
- The world kit provides three quality levels and one shared automatic switch. A game falls back to its 2D view only after "low" is still too slow, and measures with the real, unclamped frame time.
- Take 3D pictures and fps numbers on the real GPU: `L.boot({ args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] })`. Logic tests stay on the default renderer.
