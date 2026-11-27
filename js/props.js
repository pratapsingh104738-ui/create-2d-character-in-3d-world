/**
 * Interactive Props, Collectibles, Jump Pads, and 2D NPCs in the 3D World.
 */
class PropsManager {
    constructor(scene, particleManager, world) {
        this.scene = scene;
        this.particleManager = particleManager;
        this.world = world;

        this.coins = [];
        this.gems = [];
        this.breakables = [];
        this.jumpPads = [];
        this.chests = [];
        this.npcs = [];

        this.score = 0;
        this.coinsCount = 0;
        this.gemsCount = 0;

        // Geometries & Materials
        this.coinGeom = new THREE.CylinderGeometry(0.35, 0.35, 0.08, 12);
        this.coinMat = new THREE.MeshStandardMaterial({
            color: 0xfbbf24,
            metalness: 0.85,
            roughness: 0.2,
            flatShading: true
        });

        this.gemGeom = new THREE.OctahedronGeometry(0.45, 0);
        this.gemMat = new THREE.MeshStandardMaterial({
            color: 0x38bdf8,
            metalness: 0.9,
            roughness: 0.15,
            emissive: 0x0284c7,
            emissiveIntensity: 0.4
        });

        this.spawnInitialProps();
        this.spawnNPCs();
    }

    spawnInitialProps() {
        // Collectible Coins on Plaza and Paths
        const coinLocations = [
            [-2, 0, -1], [0, 0, -2], [2, 0, -1],
            [0, 1.2, -8], // on the bridge
            [0, 1.4, -6.5],
            [0, 1.4, -9.5],
            [-5, 0, 2], [-7, 0, 3],
            [5, 0, -1], [7, 0, 1],
            [18, 4.8, 14], [18, 4.8, 18], [16, 4.8, 16], [20, 4.8, 16] // on high ruins
        ];

        coinLocations.forEach(([x, y, z]) => {
            this.createCoin(x, y + 0.5, z);
        });

        // Rare Star Gems
        this.createGem(18, 5.2, 16); // High ruins center
        this.createGem(-12, 1.2, 18); // Hidden forest hill
        this.createGem(0, 0.8, -13);  // Across the bridge

        // Breakable Clay Pots & Crates
        this.createBreakable(-3, 0, 3, 'pot');
        this.createBreakable(-3.8, 0, 3.2, 'pot');
        this.createBreakable(4, 0, 3, 'crate');
        this.createBreakable(4.8, 0, 3.4, 'crate');
        this.createBreakable(14, 0, -3, 'pot');
        this.createBreakable(17, 4.5, 13, 'pot');

        // Bouncy Mushrooms (Jump Pads)
        this.createJumpPad(-6, 0, 8, 22.0); // Launches to high heights!
        this.createJumpPad(12, 0.8, 14, 25.0); // Launches up to the high ruins platform!

        // Treasure Chests
        this.createChest(10, 0, 5, -0.6);
        this.createChest(18, 4.5, 19, Math.PI);
    }

    createCoin(x, y, z) {
        const mesh = new THREE.Mesh(this.coinGeom, this.coinMat);
        mesh.rotation.x = Math.PI / 2;
        mesh.position.set(x, y, z);
        mesh.castShadow = true;
        this.scene.add(mesh);

        this.coins.push({
            mesh,
            baseY: y,
            phase: Math.random() * Math.PI * 2,
            collected: false
        });
    }

    createGem(x, y, z) {
        const mesh = new THREE.Mesh(this.gemGeom, this.gemMat);
        mesh.position.set(x, y, z);
        mesh.castShadow = true;
        this.scene.add(mesh);

        this.gems.push({
            mesh,
            baseY: y,
            phase: Math.random() * Math.PI * 2,
            collected: false
        });
    }

    createBreakable(x, y, z, type = 'pot') {
        const meshGroup = new THREE.Group();
        meshGroup.position.set(x, y, z);

        if (type === 'pot') {
            const potMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.75 });
            const potBody = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.25, 0.7, 10), potMat);
            potBody.position.y = 0.35;
            potBody.castShadow = true;
            meshGroup.add(potBody);

            const potRim = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.08, 6, 12), potMat);
            potRim.rotation.x = Math.PI / 2;
            potRim.position.y = 0.7;
            meshGroup.add(potRim);
        } else {
            // Wooden Crate
            const crateMat = new THREE.MeshStandardMaterial({ color: 0x854d0e, roughness: 0.85 });
            const crate = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.85, 0.85), crateMat);
            crate.position.y = 0.425;
            crate.castShadow = true;
            meshGroup.add(crate);
        }

        this.scene.add(meshGroup);
        this.breakables.push({
            group: meshGroup,
            type,
            pos: new THREE.Vector3(x, y + 0.4, z),
            radius: 0.6,
            broken: false
        });
    }

    createJumpPad(x, y, z, bouncePower = 22.0) {
        const padGroup = new THREE.Group();
        padGroup.position.set(x, y, z);

        // Mushroom Stalk
        const stalk = new THREE.Mesh(
            new THREE.CylinderGeometry(0.3, 0.45, 0.8, 8),
            new THREE.MeshStandardMaterial({ color: 0xffedd5, roughness: 0.9 })
        );
        stalk.position.y = 0.4;
        stalk.castShadow = true;
        padGroup.add(stalk);

        // Bouncy Mushroom Cap
        const capGeom = new THREE.SphereGeometry(1.0, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.5);
        const capMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.6 });
        const cap = new THREE.Mesh(capGeom, capMat);
        cap.position.y = 0.75;
        cap.castShadow = true;
        padGroup.add(cap);

        // White spots on mushroom
        for (let s = 0; s < 5; s++) {
            const spot = new THREE.Mesh(
                new THREE.CircleGeometry(0.2, 6),
                new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide })
            );
            const ang = (s / 5) * Math.PI * 2;
            spot.position.set(Math.cos(ang) * 0.7, 1.25, Math.sin(ang) * 0.7);
            spot.rotation.x = -Math.PI / 4;
            spot.rotation.y = ang;
            padGroup.add(spot);
        }

        this.scene.add(padGroup);
        this.jumpPads.push({
            group: padGroup,
            cap,
            pos: new THREE.Vector3(x, y + 0.8, z),
            power: bouncePower,
            squish: 1.0
        });
    }

    createChest(x, y, z, rotY = 0) {
        const chestGroup = new THREE.Group();
        chestGroup.position.set(x, y, z);
        chestGroup.rotation.y = rotY;

        const woodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 });
        const goldMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.8, roughness: 0.3 });

        // Base
        const base = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.6, 0.8), woodMat);
        base.position.y = 0.3;
        base.castShadow = true;
        chestGroup.add(base);

        // Gold trim on base
        const trim = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.1, 0.84), goldMat);
        trim.position.y = 0.55;
        chestGroup.add(trim);

        // Lid Pivot & Mesh
        const lidPivot = new THREE.Group();
        lidPivot.position.set(0, 0.6, -0.4); // hinge at back edge

        const lid = new THREE.Mesh(
            new THREE.CylinderGeometry(0.4, 0.4, 1.2, 10, 1, false, 0, Math.PI),
            woodMat
        );
        lid.rotation.z = Math.PI / 2;
        lid.rotation.y = Math.PI / 2;
        lid.position.set(0, 0, 0.4);
        lid.castShadow = true;
        lidPivot.add(lid);

        // Gold lock
        const lock = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.22, 0.1), goldMat);
        lock.position.set(0, 0.05, 0.82);
        lidPivot.add(lock);

        chestGroup.add(lidPivot);
        this.scene.add(chestGroup);

        this.chests.push({
            group: chestGroup,
            lidPivot,
            pos: new THREE.Vector3(x, y + 0.5, z),
            opened: false,
            openAngle: 0
        });
    }

    // ==========================================
    // 2D NPCs in 3D Space
    // ==========================================

    spawnNPCs() {
        const npcTextures = window.spriteGenerator.getNPCTextures();

        // NPC 1: Elder Toadstool near plaza
        this.createNPC({
            id: 'elder',
            name: 'Elder Toadstool',
            x: -2.5, y: 0, z: -3.5,
            texture: npcTextures.elder,
            dialogue: [
                "Greetings, young traveler! Welcome to our Paper-Thin Realm.",
                "Here, 2D heroes traverse a vibrant 3D world!",
                "Press [SPACE] to Jump, [SHIFT] to Sprint, and [E] or Click to Strike!",
                "Try bouncing on the Red Mushrooms to reach the ancient ruins above!"
            ]
        });

        // NPC 2: Merchant Fox near market stall
        this.createNPC({
            id: 'merchant',
            name: 'Barnaby the Fox',
            x: -4.5, y: 0, z: 2.8,
            texture: npcTextures.merchant,
            dialogue: [
                "Step right up! Shiny wares and shiny stories!",
                "Break those clay pots and wooden crates around town for spare gold coins!",
                "You can change your character's look anytime using the buttons on the left or keys 1 to 4!"
            ]
        });

        // NPC 3: Friendly Slime hopping in the grass
        this.createNPC({
            id: 'slime',
            name: 'Pip the Slime',
            x: 3.5, y: 0, z: -4.5,
            texture: npcTextures.slime,
            isPet: true,
            dialogue: [
                "*Squish squish!* Pip bounces happily around your feet!",
                "*Boing!* Pip offers you friendship and good luck on your journey!"
            ]
        });
    }

    createNPC(config) {
        const npcGroup = new THREE.Group();
        npcGroup.position.set(config.x, config.y, config.z);

        // 2D Plane for NPC
        const geom = new THREE.PlaneGeometry(1.5, 1.5);
        const mat = new THREE.MeshStandardMaterial({
            map: config.texture,
            transparent: true,
            alphaTest: 0.35,
            side: THREE.DoubleSide,
            shadowSide: THREE.DoubleSide
        });
        const plane = new THREE.Mesh(geom, mat);
        plane.position.y = 0.75;
        plane.castShadow = true;
        npcGroup.add(plane);

        // Speech Bubble Icon above head
        const bubbleTex = window.spriteGenerator.getSpeechBubbleTexture('dots');
        const bubbleMat = new THREE.MeshBasicMaterial({ map: bubbleTex, transparent: true });
        const bubbleMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.8), bubbleMat);
        bubbleMesh.position.y = 1.85;
        npcGroup.add(bubbleMesh);

        this.scene.add(npcGroup);

        this.npcs.push({
            group: npcGroup,
            plane,
            bubbleMesh,
            config,
            pos: new THREE.Vector3(config.x, config.y, config.z),
            interactRange: 2.5,
            dialogueIdx: 0,
            hopTime: 0
        });
    }

    // ==========================================
    // Updates & Interactions
    // ==========================================

    update(dt, player, camera) {
        const time = performance.now() * 0.001;

        // 1. Update Coins
        for (let i = this.coins.length - 1; i >= 0; i--) {
            const c = this.coins[i];
            if (c.collected) continue;

            c.mesh.rotation.z += 3.5 * dt;
            c.mesh.position.y = c.baseY + Math.sin(time * 3 + c.phase) * 0.12;

            // Player pickup check
            const dist = player.position.distanceTo(c.mesh.position);
            if (dist < 1.4) {
                c.collected = true;
                this.scene.remove(c.mesh);
                this.coinsCount++;
                this.score += 10;

                if (window.soundEngine) window.soundEngine.playCoin();
                if (this.particleManager) {
                    this.particleManager.createSparkles(c.mesh.position, 0xfbbf24, 8);
                }
                if (window.uiManager) window.uiManager.updateHUD(this.coinsCount, this.gemsCount, this.score);
            }
        }

        // 2. Update Gems
        for (let i = this.gems.length - 1; i >= 0; i--) {
            const g = this.gems[i];
            if (g.collected) continue;

            g.mesh.rotation.y += 2.0 * dt;
            g.mesh.rotation.x = Math.sin(time * 2 + g.phase) * 0.2;
            g.mesh.position.y = g.baseY + Math.sin(time * 2.5 + g.phase) * 0.15;

            const dist = player.position.distanceTo(g.mesh.position);
            if (dist < 1.6) {
                g.collected = true;
                this.scene.remove(g.mesh);
                this.gemsCount++;
                this.score += 50;

                if (window.soundEngine) window.soundEngine.playGem();
                if (this.particleManager) {
                    this.particleManager.createSparkles(g.mesh.position, 0x38bdf8, 14);
                }
                if (window.uiManager) window.uiManager.updateHUD(this.coinsCount, this.gemsCount, this.score);
            }
        }

        // 3. Update Jump Pads
        this.jumpPads.forEach(pad => {
            // Squish recovery
            pad.squish = THREE.MathUtils.lerp(pad.squish, 1.0, dt * 8);
            pad.cap.scale.set(1.0, pad.squish, 1.0);

            // Trigger when player lands or steps on pad
            const distH = Math.hypot(player.position.x - pad.pos.x, player.position.z - pad.pos.z);
            if (distH < 0.9 && Math.abs(player.position.y - pad.pos.y) < 0.6) {
                if (player.velocity.y <= 0.5) {
                    player.velocity.y = pad.power;
                    player.isGrounded = false;
                    player.state = 'jump';
                    player.squish(0.65, 1.4);
                    pad.squish = 0.35; // squish mushroom

                    if (window.soundEngine) window.soundEngine.playBounce();
                    if (this.particleManager) {
                        this.particleManager.createDust(pad.pos, 0.6);
                        this.particleManager.createSparkles(pad.pos, 0xef4444, 6);
                    }
                }
            }
        });

        // 4. Update Chests
        this.chests.forEach(ch => {
            if (ch.opened && ch.openAngle < Math.PI * 0.55) {
                ch.openAngle += 4.0 * dt;
                ch.lidPivot.rotation.x = -Math.min(ch.openAngle, Math.PI * 0.55);
            }
        });

        // 5. Update NPCs (Billboard to camera, speech bubble hover)
        this.npcs.forEach(npc => {
            // Billboard face camera horizontally
            const camPos = camera.position.clone();
            camPos.y = npc.group.position.y;
            npc.group.lookAt(camPos);

            // Speech bubble bobbing
            npc.bubbleMesh.position.y = 1.85 + Math.sin(time * 3 + npc.pos.x) * 0.08;

            // Slime hopping behavior
            if (npc.config.isPet) {
                npc.hopTime += dt;
                const hopY = Math.abs(Math.sin(npc.hopTime * 4)) * 0.35;
                npc.plane.position.y = 0.75 + hopY;
                const squash = 1 + (hopY > 0.05 ? 0.2 : -0.2);
                npc.plane.scale.set(1 / squash, squash, 1);
            }

            // Check if player is near for interaction prompt
            const dist = player.position.distanceTo(npc.pos);
            const isNear = dist < npc.interactRange;
            npc.bubbleMesh.scale.setScalar(isNear ? 1.25 : 0.9);
        });
    }

    /**
     * Called when player attacks or presses action button near breakables
     */
    checkAttackHit(playerPos) {
        let hitSomething = false;

        this.breakables.forEach(b => {
            if (b.broken) return;
            const dist = playerPos.distanceTo(b.pos);
            if (dist < 2.0) {
                b.broken = true;
                this.scene.remove(b.group);
                hitSomething = true;

                if (window.soundEngine) window.soundEngine.playBreak();
                if (this.particleManager) {
                    this.particleManager.createDebris(b.pos, b.type, 9);
                }

                // Drop 2-3 gold coins
                const drops = 2 + Math.floor(Math.random() * 2);
                for (let k = 0; k < drops; k++) {
                    const ang = (k / drops) * Math.PI * 2 + Math.random() * 0.5;
                    const dropX = b.pos.x + Math.cos(ang) * 0.8;
                    const dropZ = b.pos.z + Math.sin(ang) * 0.8;
                    const dropY = this.world ? this.world.getGroundHeight(dropX, dropZ) + 0.3 : 0.3;
                    this.createCoin(dropX, dropY, dropZ);
                }
            }
        });

        // Check chest open
        this.chests.forEach(ch => {
            if (ch.opened) return;
            const dist = playerPos.distanceTo(ch.pos);
            if (dist < 2.2) {
                ch.opened = true;
                hitSomething = true;
                if (window.soundEngine) window.soundEngine.playChestOpen();
                if (this.particleManager) {
                    this.particleManager.createSparkles(ch.pos, 0xfacc15, 16);
                }

                // Spawn treasure fountain!
                for (let k = 0; k < 5; k++) {
                    const ang = Math.random() * Math.PI * 2;
                    const dropX = ch.pos.x + Math.cos(ang) * (1.0 + Math.random() * 0.8);
                    const dropZ = ch.pos.z + Math.sin(ang) * (1.0 + Math.random() * 0.8);
                    const dropY = this.world ? this.world.getGroundHeight(dropX, dropZ) + 0.3 : 0.3;
                    this.createCoin(dropX, dropY, dropZ);
                }
                this.createGem(ch.pos.x, ch.pos.y + 0.8, ch.pos.z + 1.2);
            }
        });

        return hitSomething;
    }

    /**
     * Check interaction with nearest NPC or Chest
     */
    interactNearest(playerPos) {
        // Find closest NPC
        let closestNPC = null;
        let minNDist = 2.6;

        this.npcs.forEach(npc => {
            const d = playerPos.distanceTo(npc.pos);
            if (d < minNDist) {
                minNDist = d;
                closestNPC = npc;
            }
        });

        if (closestNPC) {
            const dialogueLine = closestNPC.config.dialogue[closestNPC.dialogueIdx];
            closestNPC.dialogueIdx = (closestNPC.dialogueIdx + 1) % closestNPC.config.dialogue.length;

            if (window.soundEngine) window.soundEngine.playTalk();
            if (window.uiManager) {
                window.uiManager.showDialogue(closestNPC.config.name, dialogueLine);
            }
            return true;
        }

        // Check chests
        return this.checkAttackHit(playerPos);
    }
}
