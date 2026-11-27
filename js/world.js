/**
 * 3D World Environment & Atmosphere
 * Creates stylized terrain, water, cozy houses, bridges, trees, ruins,
 * street lamps, and manages the dynamic Day/Night lighting cycle.
 */
class World3D {
    constructor(scene) {
        this.scene = scene;
        this.colliders = [];
        this.lamps = [];
        this.timeOfDay = 0.35; // 0 = midnight, 0.25 = sunrise, 0.5 = noon, 0.75 = sunset
        this.timeCycleActive = true;
        this.cycleSpeed = 0.02; // cycle speed multiplier

        // Materials cache
        this.initMaterials();

        // Lighting & Sky
        this.setupAtmosphere();

        // Build Environment
        this.buildTerrain();
        this.buildWater();
        this.buildVillage();
        this.buildBridge();
        this.buildRuins();
        this.buildVegetation();
    }

    initMaterials() {
        this.matGrass = new THREE.MeshStandardMaterial({ color: 0x5fa346, roughness: 0.85, flatShading: true });
        this.matDirt = new THREE.MeshStandardMaterial({ color: 0x8b5a2b, roughness: 0.9, flatShading: true });
        this.matCobble = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.8, flatShading: true });
        this.matWood = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.75, flatShading: true });
        this.matPlanks = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.7, flatShading: true });
        this.matRoofRed = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.7, flatShading: true });
        this.matRoofBlue = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.7, flatShading: true });
        this.matWall = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.85, flatShading: true });
        this.matStone = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.85, flatShading: true });
        this.matStoneMoss = new THREE.MeshStandardMaterial({ color: 0x4d7c0f, roughness: 0.8, flatShading: true });
        this.matFoliage = new THREE.MeshStandardMaterial({ color: 0x2e7d32, roughness: 0.8, flatShading: true });
        this.matFoliagePine = new THREE.MeshStandardMaterial({ color: 0x1b4332, roughness: 0.8, flatShading: true });
        this.matFoliageAutumn = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.8, flatShading: true });
        this.matLanternGlow = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    }

    setupAtmosphere() {
        // Ambient Light
        this.ambientLight = new THREE.AmbientLight(0xffffff, 0.45);
        this.scene.add(this.ambientLight);

        // Directional Sun / Moon
        this.dirLight = new THREE.DirectionalLight(0xfff7ed, 1.1);
        this.dirLight.position.set(25, 40, 20);
        this.dirLight.castShadow = true;
        this.dirLight.shadow.mapSize.width = 2048;
        this.dirLight.shadow.mapSize.height = 2048;
        this.dirLight.shadow.camera.near = 0.5;
        this.dirLight.shadow.camera.far = 100;
        const d = 35;
        this.dirLight.shadow.camera.left = -d;
        this.dirLight.shadow.camera.right = d;
        this.dirLight.shadow.camera.top = d;
        this.dirLight.shadow.camera.bottom = -d;
        this.dirLight.shadow.bias = -0.0005;
        this.scene.add(this.dirLight);

        // Hemisphere Light for soft sky/ground bounce
        this.hemiLight = new THREE.HemisphereLight(0xbae6fd, 0x365314, 0.35);
        this.scene.add(this.hemiLight);

        // Sky background dome
        this.scene.background = new THREE.Color(0x7dd3fc);
        this.scene.fog = new THREE.FogExp2(0xbae6fd, 0.012);
    }

    buildTerrain() {
        // Stylized low-poly island terrain with hills and paths
        const geom = new THREE.CylinderGeometry(40, 42, 6, 48, 6);
        const pos = geom.attributes.position;

        // Deform top surface into organic hills and river valley
        for (let i = 0; i < pos.count; i++) {
            const y = pos.getY(i);
            if (y > 2.5) {
                const x = pos.getX(i);
                const z = pos.getZ(i);

                // River carving along x axis near z = -10
                const riverDist = Math.abs(z + 8 - Math.sin(x * 0.15) * 3);
                let height = 3.0;

                // Hills
                height += Math.sin(x * 0.1) * Math.cos(z * 0.1) * 1.5;
                height += Math.sin(x * 0.22 + 1) * 0.8;

                // High ruined hill at north-east
                const ruinedHillDist = Math.hypot(x - 18, z - 16);
                if (ruinedHillDist < 12) {
                    height += (12 - ruinedHillDist) * 0.45;
                }

                // River depression
                if (riverDist < 5.0) {
                    const depth = (5.0 - riverDist) * 0.5;
                    height -= depth;
                }

                // Town plaza flattened area around origin
                const plazaDist = Math.hypot(x, z);
                if (plazaDist < 9) {
                    height = 3.0 + (height - 3.0) * (plazaDist / 9);
                }

                pos.setY(i, height);
            }
        }
        geom.computeVertexNormals();

        this.islandMesh = new THREE.Mesh(geom, this.matGrass);
        this.islandMesh.position.y = -3.0; // base sits at -3, top ground at y = 0
        this.islandMesh.receiveShadow = true;
        this.scene.add(this.islandMesh);

        // Cobblestone Plaza / Pathway Meshes
        const pathGeom = new THREE.CircleGeometry(8, 24);
        const plaza = new THREE.Mesh(pathGeom, this.matCobble);
        plaza.rotation.x = -Math.PI / 2;
        plaza.position.set(0, 0.02, 0);
        plaza.receiveShadow = true;
        this.scene.add(plaza);

        // Stepping stone path to the bridge
        for (let i = 0; i < 9; i++) {
            const stone = new THREE.Mesh(
                new THREE.CylinderGeometry(0.8 + Math.random() * 0.3, 0.9, 0.12, 7),
                this.matStone
            );
            stone.position.set(Math.sin(i * 0.4) * 0.8, 0.03, -1.2 - i * 0.8);
            stone.rotation.y = Math.random() * Math.PI;
            stone.receiveShadow = true;
            this.scene.add(stone);
        }
    }

    buildWater() {
        // Sparkling River Plane
        const waterGeom = new THREE.PlaneGeometry(60, 10, 16, 8);
        this.matWater = new THREE.MeshStandardMaterial({
            color: 0x38bdf8,
            roughness: 0.1,
            metalness: 0.3,
            transparent: true,
            opacity: 0.85
        });

        this.water = new THREE.Mesh(waterGeom, this.matWater);
        this.water.rotation.x = -Math.PI / 2;
        this.water.position.set(0, -0.65, -8);
        this.water.receiveShadow = true;
        this.scene.add(this.water);

        // Water Lilies
        for (let i = 0; i < 6; i++) {
            const lilyPad = new THREE.Mesh(
                new THREE.CylinderGeometry(0.5, 0.5, 0.04, 8),
                new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.9 })
            );
            lilyPad.position.set(-15 + i * 6 + (Math.random() - 0.5) * 2, -0.62, -8 + (Math.random() - 0.5) * 3);
            this.scene.add(lilyPad);

            // Small pink flower on lily
            const flower = new THREE.Mesh(
                new THREE.SphereGeometry(0.12, 6, 6),
                new THREE.MeshBasicMaterial({ color: 0xf472b6 })
            );
            flower.position.set(lilyPad.position.x, -0.58, lilyPad.position.z);
            this.scene.add(flower);
        }
    }

    buildVillage() {
        // House 1: Town Elder Cottage (Left side)
        this.createCozyHouse({
            x: -10, y: 0, z: -2,
            rotY: 0.3,
            roofColor: 0xb91c1c, // Red roof
            hasChimney: true
        });

        // House 2: Item Shop / Tavern (Right side)
        this.createCozyHouse({
            x: 9, y: 0, z: 2,
            rotY: -0.4,
            roofColor: 0x1d4ed8, // Blue roof
            hasChimney: true
        });

        // House 3: Cozy Windmill / Farmhouse (South)
        this.createCozyHouse({
            x: 2, y: 0.3, z: 12,
            rotY: Math.PI,
            roofColor: 0xd97706, // Amber roof
            hasChimney: false
        });

        // Market Stall
        this.createMarketStall(-5, 0, 4, 0.5);

        // Wooden Street Lamps with Point Lights
        this.createLampPost(-3, 0, -2);
        this.createLampPost(5, 0, -3);
        this.createLampPost(0, 0, 7);
        this.createLampPost(14, 2.2, 12);

        // Fences
        this.createFenceSection(-14, 0, -5, 6, 0.2);
        this.createFenceSection(7, 0, 7, 5, 1.2);
    }

    createCozyHouse(config) {
        const houseGroup = new THREE.Group();
        houseGroup.position.set(config.x, config.y, config.z);
        houseGroup.rotation.y = config.rotY || 0;

        // Base Walls
        const wallMesh = new THREE.Mesh(
            new THREE.BoxGeometry(4.5, 3.2, 4.0),
            this.matWall
        );
        wallMesh.position.y = 1.6;
        wallMesh.castShadow = true;
        wallMesh.receiveShadow = true;
        houseGroup.add(wallMesh);

        // Wooden Beam Edges
        const beamMat = this.matWood;
        const cornerGeom = new THREE.BoxGeometry(0.35, 3.2, 0.35);
        [[-2.25, -2], [-2.25, 2], [2.25, -2], [2.25, 2]].forEach(([bx, bz]) => {
            const corner = new THREE.Mesh(cornerGeom, beamMat);
            corner.position.set(bx, 1.6, bz);
            corner.castShadow = true;
            houseGroup.add(corner);
        });

        // Pitched Roof
        const roofGeom = new THREE.ConeGeometry(3.6, 2.2, 4);
        const roofMesh = new THREE.Mesh(
            roofGeom,
            new THREE.MeshStandardMaterial({ color: config.roofColor, roughness: 0.75, flatShading: true })
        );
        roofMesh.rotation.y = Math.PI / 4;
        roofMesh.position.y = 4.2;
        roofMesh.scale.set(1.15, 1, 1.05);
        roofMesh.castShadow = true;
        houseGroup.add(roofMesh);

        // Door
        const door = new THREE.Mesh(
            new THREE.BoxGeometry(1.0, 1.8, 0.1),
            this.matPlanks
        );
        door.position.set(0, 0.9, 2.05);
        houseGroup.add(door);

        // Window with warm light
        const win = new THREE.Mesh(
            new THREE.BoxGeometry(0.9, 0.9, 0.1),
            new THREE.MeshBasicMaterial({ color: 0xfef08a })
        );
        win.position.set(1.4, 2.0, 2.05);
        houseGroup.add(win);

        // Chimney with low-poly smoke
        if (config.hasChimney) {
            const chimney = new THREE.Mesh(
                new THREE.BoxGeometry(0.7, 1.8, 0.7),
                this.matStone
            );
            chimney.position.set(-1.2, 4.2, -0.8);
            chimney.castShadow = true;
            houseGroup.add(chimney);

            // Smoke Puffs
            for (let s = 0; s < 3; s++) {
                const puff = new THREE.Mesh(
                    new THREE.SphereGeometry(0.25 + s * 0.12, 6, 6),
                    new THREE.MeshBasicMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.65 - s * 0.15 })
                );
                puff.position.set(-1.2 + s * 0.15, 5.2 + s * 0.55, -0.8 + s * 0.1);
                houseGroup.add(puff);
            }
        }

        this.scene.add(houseGroup);

        // Add collider box for house
        this.colliders.push({
            type: 'box',
            x: config.x,
            z: config.z,
            hw: 2.5,
            hd: 2.2,
            height: 4.5
        });
    }

    createMarketStall(x, y, z, rotY) {
        const stall = new THREE.Group();
        stall.position.set(x, y, z);
        stall.rotation.y = rotY;

        // Counter
        const counter = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.1, 1.4), this.matPlanks);
        counter.position.y = 0.55;
        counter.castShadow = true;
        stall.add(counter);

        // Poles
        const poleGeom = new THREE.CylinderGeometry(0.06, 0.06, 2.3, 6);
        [[-1.3, -0.6], [-1.3, 0.6], [1.3, -0.6], [1.3, 0.6]].forEach(([px, pz]) => {
            const pole = new THREE.Mesh(poleGeom, this.matWood);
            pole.position.set(px, 1.15, pz);
            pole.castShadow = true;
            stall.add(pole);
        });

        // Striped Awning
        const awning = new THREE.Mesh(
            new THREE.BoxGeometry(3.0, 0.2, 1.8),
            new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.8 })
        );
        awning.position.set(0, 2.3, 0);
        awning.rotation.x = 0.15;
        awning.castShadow = true;
        stall.add(awning);

        // Produce baskets
        for (let b = 0; b < 2; b++) {
            const basket = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.25, 0.35, 8), this.matWood);
            basket.position.set(-0.6 + b * 1.2, 1.25, 0);
            stall.add(basket);

            // Apples / Oranges in basket
            const fruitColor = b === 0 ? 0xef4444 : 0xf97316;
            const fruit = new THREE.Mesh(new THREE.SphereGeometry(0.18, 6, 6), new THREE.MeshBasicMaterial({ color: fruitColor }));
            fruit.position.set(-0.6 + b * 1.2, 1.45, 0);
            stall.add(fruit);
        }

        this.scene.add(stall);

        this.colliders.push({
            type: 'box',
            x, z,
            hw: 1.6,
            hd: 1.0,
            height: 2.2
        });
    }

    createLampPost(x, y, z) {
        const lamp = new THREE.Group();
        lamp.position.set(x, y, z);

        // Wooden post
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 2.8, 8), this.matWood);
        post.position.y = 1.4;
        post.castShadow = true;
        lamp.add(post);

        // Iron lantern bracket & housing
        const lanternHousing = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.5, 0.4), this.matStone);
        lanternHousing.position.set(0.3, 2.8, 0);
        lamp.add(lanternHousing);

        // Glowing core
        const core = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.35, 0.28), this.matLanternGlow);
        core.position.set(0.3, 2.8, 0);
        lamp.add(core);

        // Warm Point Light
        const pLight = new THREE.PointLight(0xfef08a, 1.2, 10, 1.8);
        pLight.position.set(0.3, 2.8, 0);
        lamp.add(pLight);

        this.scene.add(lamp);
        this.lamps.push({ light: pLight, core });

        this.colliders.push({
            type: 'cylinder',
            x, z,
            radius: 0.3,
            height: 3
        });
    }

    createFenceSection(startX, startY, startZ, count, rotY) {
        const cos = Math.cos(rotY);
        const sin = Math.sin(rotY);
        for (let i = 0; i < count; i++) {
            const x = startX + i * 1.2 * cos;
            const z = startZ + i * 1.2 * sin;
            const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.1, 6), this.matWood);
            post.position.set(x, startY + 0.55, z);
            post.castShadow = true;
            this.scene.add(post);

            if (i < count - 1) {
                const rail = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.1, 0.06), this.matWood);
                rail.position.set(x + 0.6 * cos, startY + 0.7, z + 0.6 * sin);
                rail.rotation.y = rotY;
                this.scene.add(rail);
            }
        }
    }

    buildBridge() {
        // Arched wooden bridge crossing the river at x = 0, z = -8
        this.bridgeGroup = new THREE.Group();
        this.bridgeGroup.position.set(0, 0, -8);

        const plankCount = 14;
        const bridgeWidth = 8.0;
        const plankW = bridgeWidth / plankCount;

        for (let i = 0; i < plankCount; i++) {
            const t = (i / (plankCount - 1)) * 2 - 1; // -1 to 1
            const archY = 0.25 + (1 - t * t) * 0.8;
            const bz = t * 3.8;

            const plank = new THREE.Mesh(
                new THREE.BoxGeometry(2.6, 0.12, plankW * 0.9),
                this.matPlanks
            );
            plank.position.set(0, archY, bz);
            plank.rotation.x = -t * 0.25;
            plank.castShadow = true;
            plank.receiveShadow = true;
            this.bridgeGroup.add(plank);

            // Railing posts
            if (i % 3 === 0) {
                [-1.3, 1.3].forEach(rx => {
                    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.9, 6), this.matWood);
                    post.position.set(rx, archY + 0.45, bz);
                    post.castShadow = true;
                    this.bridgeGroup.add(post);
                });
            }
        }

        // Bridge side rails
        [-1.3, 1.3].forEach(rx => {
            const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 8.0), this.matWood);
            rail.position.set(rx, 1.3, 0);
            rail.castShadow = true;
            this.bridgeGroup.add(rail);
        });

        this.scene.add(this.bridgeGroup);
    }

    buildRuins() {
        // Ancient stone columns and elevated floating platform at North-East (x: 18, z: 16)
        const ruinsGroup = new THREE.Group();
        ruinsGroup.position.set(18, 0, 16);

        // Big stone platform
        const platGeom = new THREE.CylinderGeometry(5.5, 6.0, 1.8, 12);
        const platform = new THREE.Mesh(platGeom, this.matStoneMoss);
        platform.position.y = 3.6;
        platform.receiveShadow = true;
        platform.castShadow = true;
        ruinsGroup.add(platform);

        // Stone steps leading up
        for (let s = 0; s < 6; s++) {
            const step = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.6, 1.0), this.matStone);
            step.position.set(0, s * 0.6 + 0.3, -5.5 + s * 0.9);
            step.receiveShadow = true;
            step.castShadow = true;
            ruinsGroup.add(step);
        }

        // 4 Ancient Pillars
        const pillarGeom = new THREE.CylinderGeometry(0.45, 0.5, 4.5, 8);
        [[-3, -3], [-3, 3], [3, -3], [3, 3]].forEach(([px, pz], idx) => {
            const pillar = new THREE.Mesh(pillarGeom, this.matStone);
            pillar.position.set(px, 5.8, pz);
            if (idx === 1) {
                // One broken pillar
                pillar.scale.y = 0.5;
                pillar.position.y = 4.7;
            }
            pillar.castShadow = true;
            ruinsGroup.add(pillar);
        });

        this.scene.add(ruinsGroup);
    }

    buildVegetation() {
        // Stylized low-poly trees, rocks and flowers
        // Trees
        const treeCoords = [
            { x: -14, z: 6, type: 'oak' },
            { x: -18, z: -8, type: 'pine' },
            { x: -8, z: 14, type: 'oak' },
            { x: -12, z: 18, type: 'autumn' },
            { x: 14, z: -6, type: 'oak' },
            { x: 18, z: -14, type: 'pine' },
            { x: 22, z: 2, type: 'autumn' },
            { x: 8, z: -16, type: 'pine' },
            { x: -4, z: -16, type: 'pine' },
            { x: -20, z: 2, type: 'oak' }
        ];

        treeCoords.forEach(t => {
            const gy = this.getGroundHeight(t.x, t.z);
            this.createStylizedTree(t.x, gy, t.z, t.type);
            this.colliders.push({
                type: 'cylinder',
                x: t.x, z: t.z,
                radius: 0.5,
                height: 5
            });
        });

        // Boulders / Rocks
        const rockCoords = [
            { x: -6, z: -4, s: 0.9 },
            { x: 7, z: -5, s: 1.2 },
            { x: -12, z: -12, s: 1.4 },
            { x: 14, z: 8, s: 1.1 },
            { x: -16, z: 12, s: 0.8 }
        ];

        rockCoords.forEach(r => {
            const gy = this.getGroundHeight(r.x, r.z);
            const rock = new THREE.Mesh(
                new THREE.DodecahedronGeometry(r.s, 1),
                this.matStone
            );
            rock.position.set(r.x, gy + r.s * 0.6, r.z);
            rock.rotation.set(Math.random(), Math.random(), Math.random());
            rock.castShadow = true;
            rock.receiveShadow = true;
            this.scene.add(rock);
            this.colliders.push({
                type: 'cylinder',
                x: r.x, z: r.z,
                radius: r.s * 0.8,
                height: r.s
            });
        });

        // Wildflower patches
        const flowerColors = [0xef4444, 0xfacc15, 0x3b82f6, 0xa855f7, 0xec4899];
        for (let i = 0; i < 40; i++) {
            const fx = (Math.random() - 0.5) * 50;
            const fz = (Math.random() - 0.5) * 50;
            if (Math.hypot(fx, fz) < 6 || Math.abs(fz + 8) < 3.5) continue; // avoid plaza and river
            const fy = this.getGroundHeight(fx, fz);
            const flower = new THREE.Mesh(
                new THREE.ConeGeometry(0.14, 0.22, 5),
                new THREE.MeshBasicMaterial({ color: flowerColors[i % flowerColors.length] })
            );
            flower.position.set(fx, fy + 0.1, fz);
            flower.rotation.x = (Math.random() - 0.5) * 0.3;
            this.scene.add(flower);
        }
    }

    createStylizedTree(x, y, z, type = 'oak') {
        const tree = new THREE.Group();
        tree.position.set(x, y, z);

        // Trunk
        const trunkGeom = new THREE.CylinderGeometry(0.25, 0.4, 2.5, 7);
        const trunk = new THREE.Mesh(trunkGeom, this.matWood);
        trunk.position.y = 1.25;
        trunk.castShadow = true;
        tree.add(trunk);

        // Foliage based on type
        if (type === 'pine') {
            const tiers = 3;
            for (let t = 0; t < tiers; t++) {
                const cone = new THREE.Mesh(
                    new THREE.ConeGeometry(1.8 - t * 0.4, 1.6, 7),
                    this.matFoliagePine
                );
                cone.position.y = 2.2 + t * 1.0;
                cone.castShadow = true;
                tree.add(cone);
            }
        } else {
            // Oak / Autumn spherical low-poly clusters
            const foliageMat = type === 'autumn' ? this.matFoliageAutumn : this.matFoliage;
            const mainFoliage = new THREE.Mesh(new THREE.DodecahedronGeometry(1.6, 1), foliageMat);
            mainFoliage.position.y = 3.2;
            mainFoliage.castShadow = true;
            tree.add(mainFoliage);

            // Secondary puff
            const sideFoliage = new THREE.Mesh(new THREE.DodecahedronGeometry(1.1, 1), foliageMat);
            sideFoliage.position.set(0.6, 3.8, 0.4);
            sideFoliage.castShadow = true;
            tree.add(sideFoliage);
        }

        this.scene.add(tree);
    }

    /**
     * Accurate ground height calculation considering hills, bridge, and ruins
     */
    getGroundHeight(x, z) {
        // Bridge check
        if (Math.abs(x) < 1.3 && Math.abs(z + 8) < 3.8) {
            const t = (z + 8) / 3.8;
            return 0.25 + (1 - t * t) * 0.8;
        }

        // Ruins high platform & steps check
        const rdx = x - 18;
        const rdz = z - 16;
        const ruinsDist = Math.hypot(rdx, rdz);
        if (ruinsDist < 5.5) {
            return 4.5; // Top platform
        }
        // Ruins staircase
        if (Math.abs(rdx) < 1.2 && rdz >= -6.0 && rdz <= 0) {
            const stepIdx = Math.floor((rdz + 6.0) / 0.9);
            return Math.min(4.5, (stepIdx + 1) * 0.6);
        }

        // Plaza / Town Center is flat ground at y = 0
        const plazaDist = Math.hypot(x, z);
        if (plazaDist < 7.5) {
            return 0.0;
        }

        // River Depression
        const riverDist = Math.abs(z + 8 - Math.sin(x * 0.15) * 3);
        if (riverDist < 4.0) {
            return -0.65; // Water surface / bed
        }

        // Natural Hills
        let h = Math.sin(x * 0.1) * Math.cos(z * 0.1) * 1.5 + Math.sin(x * 0.22 + 1) * 0.8;

        // Ruined hill base
        if (ruinsDist < 12) {
            h += (12 - ruinsDist) * 0.35;
        }

        return Math.max(0, h * 0.8);
    }

    /**
     * Identifies surface type for footstep sounds
     */
    getSurfaceType(x, z) {
        if (Math.abs(x) < 1.3 && Math.abs(z + 8) < 3.8) return 'wood';
        if (Math.hypot(x, z) < 8.0) return 'stone';
        if (Math.hypot(x - 18, z - 16) < 6.0) return 'stone';
        if (Math.abs(z + 8) < 4.0) return 'water';
        return 'grass';
    }

    /**
     * Update Day / Night cycle
     */
    update(dt) {
        if (this.timeCycleActive) {
            this.timeOfDay = (this.timeOfDay + dt * 0.01 * this.cycleSpeed) % 1.0;
        }
        this.applyTimeOfDay(this.timeOfDay);
    }

    setTimeOfDay(val) {
        this.timeOfDay = Math.max(0, Math.min(1, val));
        this.applyTimeOfDay(this.timeOfDay);
    }

    applyTimeOfDay(t) {
        // Sun Orbit
        const sunAngle = t * Math.PI * 2 - Math.PI / 2;
        const sunDist = 50;
        this.dirLight.position.x = Math.cos(sunAngle) * sunDist;
        this.dirLight.position.y = Math.sin(sunAngle) * sunDist;
        this.dirLight.position.z = Math.sin(sunAngle * 0.5) * 30;

        const isNight = Math.sin(sunAngle) < 0;
        const elevation = Math.sin(sunAngle); // -1 to 1

        let skyColor, fogColor, sunColor, sunIntensity, hemiSky, hemiGround;

        if (elevation > 0.2) {
            // Daytime
            skyColor = new THREE.Color(0x7dd3fc);
            fogColor = new THREE.Color(0xbae6fd);
            sunColor = new THREE.Color(0xfff7ed);
            sunIntensity = 1.1;
            hemiSky = 0xbae6fd;
            hemiGround = 0x365314;
        } else if (elevation > -0.1) {
            // Golden Sunset / Sunrise
            const factor = (elevation + 0.1) / 0.3;
            skyColor = new THREE.Color().lerpColors(new THREE.Color(0x1e1b4b), new THREE.Color(0xf97316), factor);
            fogColor = new THREE.Color().lerpColors(new THREE.Color(0x312e81), new THREE.Color(0xfb923c), factor);
            sunColor = new THREE.Color(0xfbbf24);
            sunIntensity = 0.8;
            hemiSky = 0xfdba74;
            hemiGround = 0x7c2d12;
        } else {
            // Nighttime
            skyColor = new THREE.Color(0x090d16);
            fogColor = new THREE.Color(0x0f172a);
            sunColor = new THREE.Color(0x60a5fa); // Moonlight
            sunIntensity = 0.25;
            hemiSky = 0x1e293b;
            hemiGround = 0x022c22;
        }

        this.scene.background = skyColor;
        this.scene.fog.color = fogColor;
        this.dirLight.color = sunColor;
        this.dirLight.intensity = sunIntensity;
        this.hemiLight.color.setHex(hemiSky);
        this.hemiLight.groundColor.setHex(hemiGround);

        // Turn lamps on at dusk/night
        const lampsOn = elevation < 0.15;
        this.lamps.forEach(l => {
            l.light.intensity = lampsOn ? 1.4 : 0;
            l.core.material.color.setHex(lampsOn ? 0xfef08a : 0x78716c);
        });
    }
}
