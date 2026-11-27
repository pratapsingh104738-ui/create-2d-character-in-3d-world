/**
 * Procedural 2D Sprite Generator
 * Draws high-resolution, expressive 2D characters & NPC sprite frames onto HTML5 Canvases
 * and returns ready-to-use Three.js CanvasTextures.
 * Zero external asset dependencies.
 */

// CanvasRenderingContext2D roundRect polyfill for full browser compatibility
if (typeof CanvasRenderingContext2D !== 'undefined' && !CanvasRenderingContext2D.prototype.roundRect) {
    CanvasRenderingContext2D.prototype.roundRect = function(x, y, w, h, r = 0) {
        if (typeof r === 'number') r = [r, r, r, r];
        const [tl, tr, br, bl] = r;
        this.beginPath();
        this.moveTo(x + tl, y);
        this.lineTo(x + w - tr, y);
        this.quadraticCurveTo(x + w, y, x + w, y + tr);
        this.lineTo(x + w, y + h - br);
        this.quadraticCurveTo(x + w, y + h, x + w - br, y + h);
        this.lineTo(x + bl, y + h);
        this.quadraticCurveTo(x, y + h, x, y + h - bl);
        this.lineTo(x, y + tl);
        this.quadraticCurveTo(x, y, x + tl, y);
        this.closePath();
        return this;
    };
}

class SpriteGenerator {
    constructor() {
        this.cache = new Map();
        this.frameSize = 128; // 128x128 per frame for razor-sharp rendering
    }

    /**
     * Create an offscreen canvas with standard dimensions
     */
    createCanvas(width = this.frameSize, height = this.frameSize) {
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.imageSmoothingEnabled = false; // Pixel crispness when scaled
        return { canvas, ctx };
    }

    /**
     * Generates a complete sprite texture set for a character type
     * Available types: 'knight', 'mage', 'cat', 'paper'
     */
    getCharacterTextures(type = 'knight', paperOutline = true) {
        const key = `${type}_${paperOutline ? 'paper' : 'flat'}`;
        if (this.cache.has(key)) return this.cache.get(key);

        const anims = {
            idle: [],
            walk: [],
            jump: [],
            attack: [],
            hurt: []
        };

        // Idle: 4 frames (gentle bobbing & breathing)
        for (let f = 0; f < 4; f++) {
            anims.idle.push(this.renderCharacterFrame(type, 'idle', f, 4, paperOutline));
        }

        // Walk: 6 frames (stepping, arm swing, bob)
        for (let f = 0; f < 6; f++) {
            anims.walk.push(this.renderCharacterFrame(type, 'walk', f, 6, paperOutline));
        }

        // Jump: 2 frames (rise stretch, apex/fall)
        for (let f = 0; f < 2; f++) {
            anims.jump.push(this.renderCharacterFrame(type, 'jump', f, 2, paperOutline));
        }

        // Attack: 3 frames (anticipation, strike slash, follow-through)
        for (let f = 0; f < 3; f++) {
            anims.attack.push(this.renderCharacterFrame(type, 'attack', f, 3, paperOutline));
        }

        // Hurt: 1 frame (squash / flash)
        anims.hurt.push(this.renderCharacterFrame(type, 'hurt', 0, 1, paperOutline));

        this.cache.set(key, anims);
        return anims;
    }

    /**
     * Renders a single frame and returns a Three.js CanvasTexture
     */
    renderCharacterFrame(type, state, frameIndex, totalFrames, paperOutline) {
        const { canvas, ctx } = this.createCanvas(this.frameSize, this.frameSize);
        const w = this.frameSize;
        const h = this.frameSize;
        const cx = w / 2;
        const cy = h * 0.72; // Ground baseline

        // Calculate procedural motion offsets
        let bobY = 0;
        let legL = 0;
        let legR = 0;
        let armL = 0;
        let armR = 0;
        let capeWave = 0;
        let squashX = 1;
        let squashY = 1;

        if (state === 'idle') {
            const phase = (frameIndex / totalFrames) * Math.PI * 2;
            bobY = Math.sin(phase) * 2.5;
            capeWave = Math.sin(phase) * 3;
            squashY = 1 + Math.sin(phase) * 0.03;
            squashX = 1 - Math.sin(phase) * 0.03;
        } else if (state === 'walk') {
            const phase = (frameIndex / totalFrames) * Math.PI * 2;
            bobY = Math.abs(Math.sin(phase)) * -4;
            legL = Math.sin(phase) * 12;
            legR = -Math.sin(phase) * 12;
            armL = -Math.sin(phase) * 10;
            armR = Math.sin(phase) * 10;
            capeWave = Math.cos(phase) * 6;
        } else if (state === 'jump') {
            if (frameIndex === 0) {
                // Rising
                squashY = 1.15;
                squashX = 0.9;
                legL = -4;
                legR = -4;
                armL = -12;
                armR = -12;
                capeWave = 10;
            } else {
                // Falling / Apex
                squashY = 0.95;
                squashX = 1.05;
                legL = 6;
                legR = 6;
                capeWave = -6;
            }
        } else if (state === 'attack') {
            if (frameIndex === 0) {
                // Windup
                armR = -18;
                bobY = 2;
                squashX = 0.95;
            } else if (frameIndex === 1) {
                // Slash impact
                armR = 24;
                bobY = -3;
                squashX = 1.15;
                squashY = 0.9;
            } else {
                // Recovery
                armR = 8;
                bobY = 0;
            }
        } else if (state === 'hurt') {
            squashX = 1.25;
            squashY = 0.8;
            bobY = 4;
        }

        ctx.save();
        ctx.translate(cx, cy + bobY);
        ctx.scale(squashX, squashY);

        // Draw shadow under character inside frame (for sticker/paper feel)
        ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
        ctx.beginPath();
        ctx.ellipse(0, 4, 18 * squashX, 5, 0, 0, Math.PI * 2);
        ctx.fill();

        // Draw character specific parts
        switch (type) {
            case 'knight':
                this.drawKnight(ctx, { legL, legR, armL, armR, capeWave, state, frameIndex });
                break;
            case 'mage':
                this.drawMage(ctx, { legL, legR, armL, armR, capeWave, state, frameIndex });
                break;
            case 'cat':
                this.drawCat(ctx, { legL, legR, armL, armR, capeWave, state, frameIndex });
                break;
            case 'paper':
            default:
                this.drawPaperHero(ctx, { legL, legR, armL, armR, capeWave, state, frameIndex });
                break;
        }

        ctx.restore();

        // Add Paper Mario signature crisp sticker outline if requested
        if (paperOutline || type === 'paper') {
            this.applyPaperStickerOutline(canvas, ctx);
        }

        const texture = new THREE.CanvasTexture(canvas);
        texture.magFilter = THREE.NearestFilter;
        texture.minFilter = THREE.LinearMipmapLinearFilter;
        texture.needsUpdate = true;
        return texture;
    }

    /**
     * Applies crisp white sticker border around the rendered 2D character
     */
    applyPaperStickerOutline(canvas, ctx) {
        const w = canvas.width;
        const h = canvas.height;
        const imgData = ctx.getImageData(0, 0, w, h);
        const data = imgData.data;

        // Create mask of non-transparent pixels
        const mask = new Uint8Array(w * h);
        for (let i = 0; i < data.length; i += 4) {
            if (data[i + 3] > 20) {
                mask[i / 4] = 1;
            }
        }

        const outlineCanvas = document.createElement('canvas');
        outlineCanvas.width = w;
        outlineCanvas.height = h;
        const oCtx = outlineCanvas.getContext('2d');
        const oImgData = oCtx.createImageData(w, h);
        const oData = oImgData.data;

        const radius = 2.5; // Outline thickness
        const rInt = Math.ceil(radius);

        for (let y = rInt; y < h - rInt; y++) {
            for (let x = rInt; x < w - rInt; x++) {
                const idx = y * w + x;
                if (mask[idx] === 0) {
                    // Check if adjacent to filled pixel
                    let nearFilled = false;
                    for (let dy = -rInt; dy <= rInt && !nearFilled; dy++) {
                        for (let dx = -rInt; dx <= rInt && !nearFilled; dx++) {
                            if (dx * dx + dy * dy <= radius * radius) {
                                if (mask[(y + dy) * w + (x + dx)] === 1) {
                                    nearFilled = true;
                                }
                            }
                        }
                    }
                    if (nearFilled) {
                        const pIdx = idx * 4;
                        oData[pIdx] = 255;     // R
                        oData[pIdx + 1] = 255; // G
                        oData[pIdx + 2] = 255; // B
                        oData[pIdx + 3] = 240; // A
                    }
                }
            }
        }

        oCtx.putImageData(oImgData, 0, 0);

        // Draw outline behind original
        ctx.save();
        ctx.globalCompositeOperation = 'destination-over';
        ctx.drawImage(outlineCanvas, 0, 0);
        ctx.restore();
    }

    // ==========================================
    // Character Renderers
    // ==========================================

    drawKnight(ctx, p) {
        // Red flowing cape behind
        ctx.fillStyle = '#dc2626';
        ctx.beginPath();
        ctx.moveTo(-10, -32);
        ctx.quadraticCurveTo(-18 + p.capeWave, -15, -14 + p.capeWave * 1.3, 0);
        ctx.lineTo(-4 + p.capeWave, 0);
        ctx.quadraticCurveTo(-8, -18, -4, -32);
        ctx.closePath();
        ctx.fill();

        // Left Leg
        ctx.fillStyle = '#475569';
        ctx.fillRect(-8, -12 + p.legL, 6, 12 - p.legL);
        ctx.fillStyle = '#334155';
        ctx.fillRect(-10, -3 + p.legL, 8, 4);

        // Right Leg
        ctx.fillStyle = '#64748b';
        ctx.fillRect(2, -12 + p.legR, 6, 12 - p.legR);
        ctx.fillStyle = '#475569';
        ctx.fillRect(1, -3 + p.legR, 8, 4);

        // Torso / Silver Armor
        ctx.fillStyle = '#94a3b8';
        ctx.beginPath();
        ctx.roundRect(-12, -32, 24, 20, 4);
        ctx.fill();

        // Gold chest emblem / cross
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(-2, -28, 4, 12);
        ctx.fillRect(-6, -24, 12, 4);

        // Armor specular highlight
        ctx.fillStyle = '#f1f5f9';
        ctx.fillRect(-10, -30, 3, 16);

        // Left Arm & Shield
        ctx.save();
        ctx.translate(-12, -28);
        ctx.rotate((p.armL * Math.PI) / 180);
        ctx.fillStyle = '#64748b';
        ctx.fillRect(-4, 0, 5, 12);
        // Shield
        ctx.fillStyle = '#3b82f6';
        ctx.beginPath();
        ctx.moveTo(-8, 2);
        ctx.lineTo(2, 2);
        ctx.lineTo(2, 14);
        ctx.lineTo(-3, 19);
        ctx.lineTo(-8, 14);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.restore();

        // Head / Great Helmet
        ctx.fillStyle = '#cbd5e1';
        ctx.beginPath();
        ctx.arc(0, -38, 11, 0, Math.PI * 2);
        ctx.fill();

        // Visor slit
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(-7, -40, 14, 4);
        // Heroic glowing blue eyes
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(-4, -39, 3, 2);
        ctx.fillRect(2, -39, 3, 2);

        // Helmet Plume / Feather
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.moveTo(0, -49);
        ctx.quadraticCurveTo(-10 + p.capeWave * 0.5, -55, -14 + p.capeWave * 0.8, -48);
        ctx.quadraticCurveTo(-4, -46, 2, -47);
        ctx.closePath();
        ctx.fill();

        // Right Arm & Sword
        ctx.save();
        ctx.translate(12, -28);
        ctx.rotate((p.armR * Math.PI) / 180);
        ctx.fillStyle = '#64748b';
        ctx.fillRect(-1, 0, 5, 12);
        // Sword
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(0, -18, 4, 24); // Blade
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(-3, 6, 10, 3);  // Guard
        ctx.fillStyle = '#78350f';
        ctx.fillRect(0, 9, 3, 5);    // Hilt
        // Blade sparkle
        if (p.state === 'attack') {
            ctx.fillStyle = '#67e8f9';
            ctx.beginPath();
            ctx.arc(2, -18, 5, 0, Math.PI * 2);
            ctx.fill();
            // Slash swoosh arc
            ctx.strokeStyle = 'rgba(103, 232, 249, 0.7)';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(-10, -10, 22, -Math.PI * 0.3, Math.PI * 0.5);
            ctx.stroke();
        }
        ctx.restore();
    }

    drawMage(ctx, p) {
        // Starry Wizard Robe
        ctx.fillStyle = '#4338ca'; // Deep royal indigo
        ctx.beginPath();
        ctx.moveTo(-12, -30);
        ctx.lineTo(12, -30);
        ctx.lineTo(16 + p.capeWave * 0.4, 0);
        ctx.lineTo(-16 + p.capeWave * 0.4, 0);
        ctx.closePath();
        ctx.fill();

        // Gold robe hem & magical runes
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(-16 + p.capeWave * 0.4, -4, 32, 4);
        ctx.beginPath();
        ctx.arc(-4, -14, 2, 0, Math.PI * 2);
        ctx.arc(5, -20, 2, 0, Math.PI * 2);
        ctx.fill();

        // Boots peeking under robe
        ctx.fillStyle = '#1e1b4b';
        ctx.fillRect(-8, -2 + p.legL * 0.3, 6, 4);
        ctx.fillRect(2, -2 + p.legR * 0.3, 6, 4);

        // Head inside hood
        ctx.fillStyle = '#1e1b4b';
        ctx.beginPath();
        ctx.arc(0, -35, 9, 0, Math.PI * 2);
        ctx.fill();

        // Glowing magical eyes under hat brim
        ctx.fillStyle = '#a7f3d0';
        ctx.shadowColor = '#34d399';
        ctx.shadowBlur = 6;
        ctx.fillRect(-5, -36, 3, 3);
        ctx.fillRect(2, -36, 3, 3);
        ctx.shadowBlur = 0;

        // Big Pointed Wizard Hat
        ctx.fillStyle = '#312e81';
        // Brim
        ctx.beginPath();
        ctx.ellipse(0, -38, 16, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        // Cone tip bending back
        ctx.beginPath();
        ctx.moveTo(-11, -38);
        ctx.quadraticCurveTo(-4, -58, -14 + p.capeWave * 0.6, -65);
        ctx.quadraticCurveTo(2, -54, 11, -38);
        ctx.closePath();
        ctx.fill();
        // Golden Star on Hat tip
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(-14 + p.capeWave * 0.6, -65, 3, 0, Math.PI * 2);
        ctx.fill();

        // Left Hand
        ctx.fillStyle = '#fed7aa';
        ctx.beginPath();
        ctx.arc(-12, -22 + p.armL * 0.2, 3, 0, Math.PI * 2);
        ctx.fill();

        // Right Hand & Magic Staff
        ctx.save();
        ctx.translate(10, -22);
        ctx.rotate((p.armR * Math.PI) / 180);
        // Wooden staff pole
        ctx.fillStyle = '#78350f';
        ctx.fillRect(2, -24, 3, 32);
        // Crystal holder / crescent
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(3.5, -24, 6, Math.PI * 0.7, Math.PI * 2.3);
        ctx.fill();
        // Glowing magic orb
        ctx.fillStyle = '#6ee7b7';
        ctx.shadowColor = '#10b981';
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(3.5, -28, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;

        // Spell sparks when attacking
        if (p.state === 'attack') {
            ctx.fillStyle = '#93c5fd';
            for (let i = 0; i < 6; i++) {
                const ang = (i / 6) * Math.PI * 2;
                ctx.fillRect(3.5 + Math.cos(ang) * 14, -28 + Math.sin(ang) * 14, 3, 3);
            }
        }
        ctx.restore();
    }

    drawCat(ctx, p) {
        // Fluffy Animated Tail
        ctx.save();
        ctx.strokeStyle = '#ea580c';
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-8, -12);
        ctx.quadraticCurveTo(-22 + p.capeWave, -18, -16 + p.capeWave * 1.5, -28);
        ctx.stroke();
        // White tail tip
        ctx.strokeStyle = '#ffedd5';
        ctx.beginPath();
        ctx.moveTo(-18 + p.capeWave * 1.2, -24);
        ctx.lineTo(-16 + p.capeWave * 1.5, -28);
        ctx.stroke();
        ctx.restore();

        // Legs
        ctx.fillStyle = '#c2410c';
        ctx.fillRect(-7, -10 + p.legL, 5, 10 - p.legL);
        ctx.fillRect(2, -10 + p.legR, 5, 10 - p.legR);
        // Paws
        ctx.fillStyle = '#ffedd5';
        ctx.fillRect(-8, -2 + p.legL, 6, 3);
        ctx.fillRect(1, -2 + p.legR, 6, 3);

        // Body / Adventurer Tunic
        ctx.fillStyle = '#059669'; // Emerald green scout cloak
        ctx.beginPath();
        ctx.roundRect(-10, -28, 20, 18, 5);
        ctx.fill();

        // Brown Leather Belt & Satchel
        ctx.fillStyle = '#78350f';
        ctx.fillRect(-10, -16, 20, 3);
        ctx.fillStyle = '#b45309';
        ctx.fillRect(-11, -15, 6, 6);

        // Cute Cat Head
        ctx.fillStyle = '#ea580c'; // Ginger fur
        ctx.beginPath();
        ctx.arc(0, -35, 11, 0, Math.PI * 2);
        ctx.fill();

        // Cheeks
        ctx.fillStyle = '#ffedd5';
        ctx.beginPath();
        ctx.ellipse(0, -32, 8, 5, 0, 0, Math.PI * 2);
        ctx.fill();

        // Pointy Cat Ears
        ctx.fillStyle = '#c2410c';
        ctx.beginPath();
        ctx.moveTo(-9, -42);
        ctx.lineTo(-4, -53);
        ctx.lineTo(0, -44);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#fca5a5'; // Inner ear pink
        ctx.beginPath();
        ctx.moveTo(-8, -43);
        ctx.lineTo(-4, -50);
        ctx.lineTo(-1, -44);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#c2410c';
        ctx.beginPath();
        ctx.moveTo(0, -44);
        ctx.lineTo(5, -53);
        ctx.lineTo(10, -42);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#fca5a5';
        ctx.beginPath();
        ctx.moveTo(1, -44);
        ctx.lineTo(5, -50);
        ctx.lineTo(9, -43);
        ctx.closePath();
        ctx.fill();

        // Big Anime Cat Eyes
        ctx.fillStyle = '#047857'; // Emerald eyes
        ctx.beginPath();
        ctx.arc(-4, -36, 3, 0, Math.PI * 2);
        ctx.arc(4, -36, 3, 0, Math.PI * 2);
        ctx.fill();
        // Eye Sparkles
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(-4.5, -37, 1, 0, Math.PI * 2);
        ctx.arc(3.5, -37, 1, 0, Math.PI * 2);
        ctx.fill();

        // Little nose & mouth
        ctx.fillStyle = '#be123c';
        ctx.beginPath();
        ctx.arc(0, -33, 1.2, 0, Math.PI * 2);
        ctx.fill();

        // Whiskers
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(-6, -32); ctx.lineTo(-14, -33);
        ctx.moveTo(-6, -30); ctx.lineTo(-13, -29);
        ctx.moveTo(6, -32);  ctx.lineTo(14, -33);
        ctx.moveTo(6, -30);  ctx.lineTo(13, -29);
        ctx.stroke();

        // Paws holding dagger
        ctx.save();
        ctx.translate(10, -22);
        ctx.rotate((p.armR * Math.PI) / 180);
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(0, -10, 3, 14);
        ctx.fillStyle = '#d97706';
        ctx.fillRect(-2, 2, 7, 2);
        ctx.restore();
    }

    drawPaperHero(ctx, p) {
        // Paper Mario Style Hero with authentic paper fold aesthetic
        // Red Shirt
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.roundRect(-10, -26, 20, 16, 4);
        ctx.fill();

        // Blue Overalls
        ctx.fillStyle = '#2563eb';
        ctx.beginPath();
        ctx.moveTo(-10, -18);
        ctx.lineTo(10, -18);
        ctx.lineTo(10, -8);
        ctx.lineTo(-10, -8);
        ctx.closePath();
        ctx.fill();

        // Overall Straps & Yellow Buttons
        ctx.fillStyle = '#1d4ed8';
        ctx.fillRect(-8, -26, 4, 10);
        ctx.fillRect(4, -26, 4, 10);
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(-6, -17, 2, 0, Math.PI * 2);
        ctx.arc(6, -17, 2, 0, Math.PI * 2);
        ctx.fill();

        // Legs
        ctx.fillStyle = '#1d4ed8';
        ctx.fillRect(-8, -8 + p.legL * 0.7, 6, 8 - p.legL * 0.7);
        ctx.fillRect(2, -8 + p.legR * 0.7, 6, 8 - p.legR * 0.7);

        // Brown Cartoon Shoes
        ctx.fillStyle = '#78350f';
        ctx.beginPath();
        ctx.ellipse(-6, 0 + p.legL * 0.7, 6, 4, 0, 0, Math.PI * 2);
        ctx.ellipse(5, 0 + p.legR * 0.7, 6, 4, 0, 0, Math.PI * 2);
        ctx.fill();

        // White Cartoon Gloves
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.arc(-12, -20 + p.armL * 0.3, 4, 0, Math.PI * 2);
        ctx.arc(12, -20 + p.armR * 0.3, 4, 0, Math.PI * 2);
        ctx.fill();

        // Round Cartoon Face
        ctx.fillStyle = '#fed7aa';
        ctx.beginPath();
        ctx.arc(0, -35, 12, 0, Math.PI * 2);
        ctx.fill();

        // Big Cheerful Eyes
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.ellipse(-4, -36, 2.5, 4.5, 0, 0, Math.PI * 2);
        ctx.ellipse(4, -36, 2.5, 4.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(-4, -38, 1, 0, Math.PI * 2);
        ctx.arc(4, -38, 1, 0, Math.PI * 2);
        ctx.fill();

        // Red Cap
        ctx.fillStyle = '#dc2626';
        ctx.beginPath();
        ctx.arc(0, -40, 12, Math.PI, 0); // Hat dome
        ctx.fill();
        // Hat Visor
        ctx.beginPath();
        ctx.ellipse(3, -40, 11, 4, 0.1, 0, Math.PI * 2);
        ctx.fill();

        // White Paper Star on Hat
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, -45, 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(-1.5, -46.5, 3, 3);

        // Hammer / Paper Mallet when attacking
        if (p.state === 'attack') {
            ctx.save();
            ctx.translate(14, -26);
            ctx.rotate((p.armR * Math.PI) / 180);
            ctx.fillStyle = '#b45309';
            ctx.fillRect(0, -18, 4, 26); // Handle
            ctx.fillStyle = '#475569';
            ctx.beginPath();
            ctx.roundRect(-6, -26, 16, 10, 2); // Mallet head
            ctx.fill();
            ctx.restore();
        }
    }

    // ==========================================
    // NPC Sprites
    // ==========================================

    getNPCTextures() {
        return {
            elder: this.renderElderNPC(),
            merchant: this.renderMerchantNPC(),
            slime: this.renderSlimeNPC()
        };
    }

    renderElderNPC() {
        const { canvas, ctx } = this.createCanvas(128, 128);
        const cx = 64;
        const cy = 96;

        ctx.save();
        ctx.translate(cx, cy);

        // Shadow
        ctx.fillStyle = 'rgba(0,0,0,0.2)';
        ctx.beginPath();
        ctx.ellipse(0, 4, 20, 6, 0, 0, Math.PI * 2);
        ctx.fill();

        // Robe
        ctx.fillStyle = '#065f46';
        ctx.beginPath();
        ctx.moveTo(-16, -30);
        ctx.lineTo(16, -30);
        ctx.lineTo(20, 0);
        ctx.lineTo(-20, 0);
        ctx.closePath();
        ctx.fill();

        // Walking Staff
        ctx.fillStyle = '#78350f';
        ctx.fillRect(16, -45, 4, 46);
        ctx.beginPath();
        ctx.arc(18, -46, 5, 0, Math.PI * 2);
        ctx.fill();

        // Red Spotted Mushroom Cap
        ctx.fillStyle = '#dc2626';
        ctx.beginPath();
        ctx.arc(0, -44, 22, Math.PI, 0);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(-10, -50, 4, 0, Math.PI * 2);
        ctx.arc(8, -52, 4.5, 0, Math.PI * 2);
        ctx.arc(0, -45, 3, 0, Math.PI * 2);
        ctx.fill();

        // Big Fluffy White Beard
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.arc(0, -28, 12, 0, Math.PI);
        ctx.lineTo(0, -10);
        ctx.closePath();
        ctx.fill();

        // Glasses & Eyes
        ctx.strokeStyle = '#d97706';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(-5, -38, 3.5, 0, Math.PI * 2);
        ctx.arc(5, -38, 3.5, 0, Math.PI * 2);
        ctx.moveTo(-1.5, -38); ctx.lineTo(1.5, -38);
        ctx.stroke();

        ctx.restore();
        this.applyPaperStickerOutline(canvas, ctx);

        const tex = new THREE.CanvasTexture(canvas);
        tex.magFilter = THREE.NearestFilter;
        return tex;
    }

    renderMerchantNPC() {
        const { canvas, ctx } = this.createCanvas(128, 128);
        const cx = 64;
        const cy = 96;

        ctx.save();
        ctx.translate(cx, cy);

        // Shadow
        ctx.fillStyle = 'rgba(0,0,0,0.2)';
        ctx.beginPath();
        ctx.ellipse(0, 4, 20, 6, 0, 0, Math.PI * 2);
        ctx.fill();

        // Fox Body & Apron
        ctx.fillStyle = '#c2410c';
        ctx.fillRect(-12, -28, 24, 28);
        ctx.fillStyle = '#1e3a8a'; // Blue apron
        ctx.fillRect(-9, -20, 18, 20);

        // Coin Bag in hands
        ctx.fillStyle = '#d97706';
        ctx.beginPath();
        ctx.arc(0, -12, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(-2, -15, 4, 3);

        // Fox Head
        ctx.fillStyle = '#ea580c';
        ctx.beginPath();
        ctx.arc(0, -38, 13, 0, Math.PI * 2);
        ctx.fill();

        // Pointy Ears
        ctx.fillStyle = '#9a3412';
        ctx.beginPath();
        ctx.moveTo(-12, -45); ctx.lineTo(-7, -58); ctx.lineTo(-2, -48); ctx.closePath();
        ctx.moveTo(12, -45); ctx.lineTo(7, -58); ctx.lineTo(2, -48); ctx.closePath();
        ctx.fill();

        // Sly merchant smile & monocle
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(5, -38, 4, 0, Math.PI * 2);
        ctx.stroke();

        ctx.restore();
        this.applyPaperStickerOutline(canvas, ctx);

        const tex = new THREE.CanvasTexture(canvas);
        tex.magFilter = THREE.NearestFilter;
        return tex;
    }

    renderSlimeNPC() {
        const { canvas, ctx } = this.createCanvas(128, 128);
        const cx = 64;
        const cy = 100;

        ctx.save();
        ctx.translate(cx, cy);

        // Slime translucent droplet
        const grad = ctx.createRadialGradient(-4, -20, 4, 0, -15, 26);
        grad.addColorStop(0, '#93c5fd');
        grad.addColorStop(0.7, '#3b82f6');
        grad.addColorStop(1, '#1d4ed8');

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(-22, 0);
        ctx.bezierCurveTo(-24, -24, -14, -36, 0, -36);
        ctx.bezierCurveTo(14, -36, 24, -24, 22, 0);
        ctx.closePath();
        ctx.fill();

        // Cute smiling face
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(-7, -18, 2.5, 0, Math.PI * 2);
        ctx.arc(7, -18, 2.5, 0, Math.PI * 2);
        ctx.fill();

        // Eye highlights
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(-8, -19, 1, 0, Math.PI * 2);
        ctx.arc(6, -19, 1, 0, Math.PI * 2);
        ctx.fill();

        // Blush
        ctx.fillStyle = 'rgba(244, 63, 94, 0.5)';
        ctx.beginPath();
        ctx.arc(-11, -14, 3, 0, Math.PI * 2);
        ctx.arc(11, -14, 3, 0, Math.PI * 2);
        ctx.fill();

        // Happy mouth
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(0, -14, 4, 0.2, Math.PI - 0.2);
        ctx.stroke();

        ctx.restore();
        this.applyPaperStickerOutline(canvas, ctx);

        const tex = new THREE.CanvasTexture(canvas);
        tex.magFilter = THREE.NearestFilter;
        return tex;
    }

    /**
     * Generates a 2D speech bubble icon texture
     */
    getSpeechBubbleTexture(type = 'dots') {
        const { canvas, ctx } = this.createCanvas(64, 64);
        
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.roundRect(8, 8, 48, 36, 12);
        ctx.fill();
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 3;
        ctx.stroke();

        // Tail
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(24, 44);
        ctx.lineTo(32, 56);
        ctx.lineTo(36, 44);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        if (type === 'exclamation') {
            ctx.fillStyle = '#ef4444';
            ctx.fillRect(30, 16, 4, 14);
            ctx.beginPath();
            ctx.arc(32, 36, 2.5, 0, Math.PI * 2);
            ctx.fill();
        } else {
            // Three animated dots
            ctx.fillStyle = '#3b82f6';
            ctx.beginPath();
            ctx.arc(22, 26, 3, 0, Math.PI * 2);
            ctx.arc(32, 26, 3, 0, Math.PI * 2);
            ctx.arc(42, 26, 3, 0, Math.PI * 2);
            ctx.fill();
        }

        const tex = new THREE.CanvasTexture(canvas);
        tex.magFilter = THREE.NearestFilter;
        return tex;
    }
}

window.spriteGenerator = new SpriteGenerator();
