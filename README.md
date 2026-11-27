# 2D Character in 3D World 🗡️✨

An interactive 2.5D / HD-2D web adventure featuring animated 2D sprite characters exploring an interactive stylized 3D world. Inspired by the visual charm of *Paper Mario*, *Octopath Traveler*, and classic 2.5D RPGs.

Built with pure Three.js and Web Audio API — zero heavy asset dependencies, instant load times, 60fps performance, and complete responsiveness across desktop and mobile devices.

---

## 🎮 Live Demo
Experience the project live here:
**[View Live Experience](https://antigravity.luch.dev/site/37c5c367-f546-4e82-8b7a-295669d340df/f56c16abc051bea43392597f/)**

---

## 🌟 Key Features

### 1. 2D Character in 3D World Engine
- **Authentic Paper Flip Effect:** When moving left or right, the 2D character rotates in 3D around the vertical axis with authentic paper-thin edge squashing before settling into the new direction.
- **Dynamic 3D Shadow Projection:** The 2D sprite plane casts real-time silhouette 3D shadows onto the terrain, stairs, and objects (`THREE.DoubleSide` with `alphaTest: 0.35`), accompanied by a soft ground blob shadow for depth perception.
- **Squash & Stretch Dynamics:** Jump liftoff, landing thuds, and sword strikes deform the character plane for punchy cartoon game feel.
- **Multiple 2D Plane Billboard Modes:**
  - `Y-Axis Facing (2.5D)`: Standard 2.5D billboard (faces camera azimuth while standing upright).
  - `Full Spherical`: Follows full 3D camera angles.
  - `Fixed 3D Cutout`: Locks plane into world orientation for a diorama look.

### 2. Four Playable 2D Characters
Switch anytime with the UI buttons or number keys `[1]` to `[4]`:
1. 🗡️ **The Knight:** Heavy silver armor, gold cross plate, billowing red cape, and broadsword with glowing slash arcs.
2. 🧙 **The Mage:** Deep starry indigo robe, curved wizard hat with golden star, and glowing magic staff topped with a crystal orb.
3. 🐱 **The Cat Scout:** Ginger adventurer with twitching ears, animated tail, green scout cloak, satchel, and twin daggers.
4. 📄 **The Paper Hero:** Iconic Paper Mario style sticker hero with crisp white sticker borders, denim overalls, red cap, and wooden mallet.

### 3. Stylized 3D World Environment
- **Central Town & Plaza:** Cobblestone plaza, cozy village cottages with wooden pitched roofs and low-poly chimney smoke puffs, market stall with produce baskets, and wooden fences.
- **Sparkling River & Arched Bridge:** Translucent reflective water with floating lily pads and pink water flowers, crossed by an arched wooden footbridge with handrails.
- **High Ancient Ruins:** Stone pillars, overgrown mossy stone blocks, and a climbable staircase leading up to an elevated floating platform.
- **Day / Sunset / Night Atmosphere:**
  - Real-time Sun & Moon orbit.
  - Golden Hour warm orange sunset gradient.
  - Nocturnal night sky with moonlight, glowing lantern posts, and ambient additive fireflies.

### 4. Interactive Gameplay & Collectibles
- 🪙 **Gold Coins:** Floating, spinning coins along paths and the bridge that magnetically collect with crisp sound chimes.
- 💎 **Star Gems:** High-value glowing gems located atop the ancient ruins and hidden clearings.
- 🏺 **Breakable Clay Pots & Crates:** Attack or jump into them to shatter them into 3D physics debris chunks that drop bonus coins.
- 🍄 **Bouncy Mushroom Jump Pads:** Step on giant red-capped mushrooms to squash them and launch into the air with cartoon boing physics to reach high ruins.
- 📦 **Treasure Chests:** Approach and press `[E]` or Click to open hinged wooden lids with a fanfare, revealing secret loot.
- 💬 **2D Village NPCs:**
  - *Elder Toadstool:* Village elder with spectacles, beard, and helpful adventure hints.
  - *Barnaby the Fox:* Market merchant with witty dialogue.
  - *Pip the Slime:* Bouncy pet slime who hops along with you.

### 5. Camera Perspectives
- **Free Orbit Cam:** Dynamic third-person camera with smooth damping; drag mouse/touch to orbit 360°, scroll to zoom.
- **Paper Mario 2.5D:** Side-perspective rail tracking camera highlighting 2D cutout depth.
- **Isometric View:** Classic 45° tactical perspective.
- **Top-Down ARPG:** High-angle overview.

### 6. Procedural Audio Engine (Web Audio API)
- 100% synthesized sound effects: footsteps adaptive to surface (grass, stone, wood), jump whooshes, landing impacts, coin chimes, gem arpeggios, wooden crate smashes, and chest opening fanfares.
- Cozy procedural lo-fi background melody generator (toggle on/off anytime).

### 7. Dual Desktop & Mobile Touch Controls
- Desktop keyboard (WASD / Arrows, Space, Shift, E, F, 1-4) + mouse orbit & wheel zoom.
- Mobile phone virtual analog thumbstick with responsive touch tracking + on-screen Run, Hit, and Jump buttons.

---

## 🕹️ Controls

| Action | Keyboard | Touch / Mobile |
| :--- | :--- | :--- |
| **Move** | `W`, `A`, `S`, `D` / Arrow Keys | Virtual Analog Joystick |
| **Jump** | `Space` | `▲ JUMP` Button |
| **Sprint / Run** | `Shift` (Hold) | `RUN` Toggle Button |
| **Attack / Break** | `E` / `Enter` / Left Click | `⚔️ HIT` Button |
| **Interact / Talk** | `E` / Left Click near NPC or Chest | `⚔️ HIT` Button |
| **Emote Dance** | `F` | — |
| **Switch Hero** | Keys `1`, `2`, `3`, `4` | Hero Buttons on Dock |
| **Orbit Camera** | Click & Drag Background | Touch Drag on Screen |
| **Zoom In/Out** | Mouse Scroll Wheel | Pinch / Wheel |

---

## 📁 Project Structure

```
├── index.html            # Main HTML document & responsive HUD overlays
├── css/
│   └── style.css         # Modern glassmorphism UI & mobile touch styles
├── js/
│   ├── main.js           # Three.js scene, camera modes, collision loop
│   ├── character.js      # 2D character controller, paper flip, squash & shadow
│   ├── world.js          # 3D terrain, village cottages, bridge, ruins & lighting
│   ├── props.js          # Coins, gems, breakables, bouncy pads, chests & NPCs
│   ├── sprites.js        # Canvas2D procedural sprite generator (heroes & NPCs)
│   ├── particles.js      # Dust puffs, sparkles, fireflies & physics debris
│   ├── controls.js       # Keyboard, mouse orbit, virtual joystick & touch
│   ├── audio.js          # Web Audio API synthesizer for SFX & BGM
│   └── ui.js             # HUD score tracker, dialogue system & settings
├── lib/
│   └── three.min.js      # Standalone local Three.js bundle (with CDN fallback)
└── README.md             # Documentation and guide
```

---

## 🛠️ Local Development

Serve the repository with any static web server:

```bash
# Python 3
python3 -m http.server 8080

# Or Node.js npx
npx serve .
```

Open `http://localhost:8080` in any modern web browser or mobile browser.
