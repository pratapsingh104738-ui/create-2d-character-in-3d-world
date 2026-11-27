/**
 * 2D Character in 3D World Controller
 * Manages 2D sprite rendering, paper cutout 3D mesh, paper-mario flip effects,
 * shadow casting, animation state machine, and physical movement.
 */
class Character2D {
    constructor(scene, particleManager) {
        this.scene = scene;
        this.particleManager = particleManager;

        // Character Configuration
        this.currentType = 'knight'; // 'knight', 'mage', 'cat', 'paper'
        this.billboardMode = 'y-axis'; // 'y-axis', 'full', 'fixed'
        this.paperOutline = true;
        this.paperThickness = 0.04;

        // Physics & Transform State
        this.position = new THREE.Vector3(0, 0, 0);
        this.velocity = new THREE.Vector3(0, 0, 0);
        this.facing = 1; // 1 = right, -1 = left
        this.targetFlipAngle = 0; // for 3D paper rotation
        this.currentFlipAngle = 0;
        this.isGrounded = true;
        this.speed = 7.0;
        this.sprintSpeed = 11.5;
        this.jumpForce = 10.5;
        this.gravity = 24.0;
        this.bounds = { radius: 0.5, height: 1.6 };

        // Animation State
        this.state = 'idle'; // 'idle', 'walk', 'jump', 'fall', 'attack', 'dance'
        this.animTime = 0;
        this.currentFrame = 0;
        this.attackTimer = 0;
        this.attackCooldown = 0;
        this.danceTimer = 0;

        // Visual Mesh Hierarchy
        this.root = new THREE.Group();
        this.scene.add(this.root);

        // Load Sprites
        this.textures = {};
        this.loadCharacterSprites();

        // Build 2D Paper Plane & Shadow
        this.buildMesh();
        this.buildDropShadow();
    }

    loadCharacterSprites() {
        this.textures = window.spriteGenerator.getCharacterTextures(this.currentType, this.paperOutline);
    }

    switchType(type) {
        if (this.currentType === type) return;
        this.currentType = type;
        this.loadCharacterSprites();
        this.updateTexture();
        // Play bounce effect when changing character
        this.squash(1.3, 0.7);
        if (window.soundEngine) window.soundEngine.playBounce();
    }

    setBillboardMode(mode) {
        this.billboardMode = mode;
        if (mode === 'fixed') {
            this.meshGroup.rotation.y = 0;
        }
    }

    buildMesh() {
        this.meshGroup = new THREE.Group();
        this.root.add(this.meshGroup);

        // Character plane geometry: 1.6m high, 1.6m wide
        const geom = new THREE.PlaneGeometry(1.6, 1.6);

        // Double-sided standard material with alphaTest for authentic 3D shadow projection!
        this.material = new THREE.MeshStandardMaterial({
            map: this.textures.idle[0],
            transparent: true,
            alphaTest: 0.35,
            side: THREE.DoubleSide,
            roughness: 0.7,
            metalness: 0.1,
            shadowSide: THREE.DoubleSide
        });

        this.plane = new THREE.Mesh(geom, this.material);
        this.plane.position.y = 0.8; // pivot at feet
        this.plane.castShadow = true;
        this.plane.receiveShadow = false;
        this.meshGroup.add(this.plane);

        // Paper Backing / Thickness Plate (adds real Paper Mario 3D thickness feel!)
        const backGeom = new THREE.PlaneGeometry(1.6, 1.6);
        const backMat = new THREE.MeshStandardMaterial({
            color: 0xf1f5f9,
            roughness: 0.9,
            side: THREE.BackSide,
            shadowSide: THREE.DoubleSide
        });
        this.backPlane = new THREE.Mesh(backGeom, backMat);
        this.backPlane.position.set(0, 0.8, -this.paperThickness * 0.5);
        this.backPlane.castShadow = true;
        this.meshGroup.add(this.backPlane);
    }

    buildDropShadow() {
        // Blob shadow beneath feet for crystal-clear depth perception
        const canvas = document.createElement('canvas');
        canvas.width = 64;
        canvas.height = 64;
        const ctx = canvas.getContext('2d');
        const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 30);
        grad.addColorStop(0, 'rgba(0, 0, 0, 0.55)');
        grad.addColorStop(0.6, 'rgba(0, 0, 0, 0.25)');
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 64, 64);

        const shadowTex = new THREE.CanvasTexture(canvas);
        const shadowGeom = new THREE.PlaneGeometry(1.2, 0.8);
        const shadowMat = new THREE.MeshBasicMaterial({
            map: shadowTex,
            transparent: true,
            depthWrite: false,
            polygonOffset: true,
            polygonOffsetFactor: -1
        });

        this.dropShadow = new THREE.Mesh(shadowGeom, shadowMat);
        this.dropShadow.rotation.x = -Math.PI / 2;
        this.dropShadow.position.y = 0.02;
        this.root.add(this.dropShadow);
    }

    squash(sx, sy) {
        this.meshGroup.scale.set(sx, sy, 1);
    }

    jump() {
        if (!this.isGrounded) return;
        this.velocity.y = this.jumpForce;
        this.isGrounded = false;
        this.state = 'jump';
        this.animTime = 0;
        this.squash(0.75, 1.3);

        if (window.soundEngine) window.soundEngine.playJump();
        if (this.particleManager) {
            this.particleManager.createDust(this.position, 0.35);
        }
    }

    attack() {
        if (this.attackTimer > 0) return;
        this.attackTimer = 0.28;
        this.state = 'attack';
        this.animTime = 0;
        this.squash(1.25, 0.85);

        if (window.soundEngine) window.soundEngine.playAttack();
    }

    dance() {
        if (this.state === 'dance') return;
        this.danceTimer = 1.8;
        this.state = 'dance';
        if (window.soundEngine) window.soundEngine.playTalk();
    }

    update(dt, input, camera, world) {
        // Handle Action Timers
        if (this.attackTimer > 0) {
            this.attackTimer -= dt;
            if (this.attackTimer <= 0) {
                this.state = this.isGrounded ? 'idle' : 'fall';
            }
        }

        if (this.danceTimer > 0) {
            this.danceTimer -= dt;
            if (this.danceTimer <= 0) {
                this.state = 'idle';
            }
        }

        // Horizontal Movement Input relative to Camera orientation
        const moveDir = new THREE.Vector3();
        if (input.moveX !== 0 || input.moveZ !== 0) {
            // Camera forward/right on XZ plane
            const camForward = new THREE.Vector3();
            camera.getWorldDirection(camForward);
            camForward.y = 0;
            camForward.normalize();

            const camRight = new THREE.Vector3();
            camRight.crossVectors(new THREE.Vector3(0, 1, 0), camForward).normalize();

            moveDir.addScaledVector(camRight, -input.moveX);
            moveDir.addScaledVector(camForward, -input.moveZ);
            moveDir.normalize();

            // Set Facing Direction & Paper Flip target
            // Calculate screen-space movement or camera-relative horizontal movement
            const dotRight = moveDir.dot(camRight);
            if (Math.abs(dotRight) > 0.1) {
                const newFacing = dotRight < 0 ? 1 : -1;
                if (newFacing !== this.facing) {
                    this.facing = newFacing;
                    this.targetFlipAngle += Math.PI; // Full paper flip rotation
                }
            }
        }

        const isSprinting = input.sprint;
        const currentSpeed = isSprinting ? this.sprintSpeed : this.speed;

        this.velocity.x = moveDir.x * currentSpeed;
        this.velocity.z = moveDir.z * currentSpeed;

        // Apply Gravity
        this.velocity.y -= this.gravity * dt;

        // Proposed new position
        const newPos = this.position.clone();
        newPos.x += this.velocity.x * dt;
        newPos.y += this.velocity.y * dt;
        newPos.z += this.velocity.z * dt;

        // World Height & Collision check
        const groundHeight = world ? world.getGroundHeight(newPos.x, newPos.z) : 0;

        if (newPos.y <= groundHeight) {
            newPos.y = groundHeight;
            if (!this.isGrounded && this.velocity.y < -3) {
                // Landing impact!
                this.squash(1.3, 0.7);
                if (window.soundEngine) window.soundEngine.playLand();
                if (this.particleManager) {
                    this.particleManager.createDust(newPos, 0.4);
                }
            }
            this.velocity.y = 0;
            this.isGrounded = true;
        } else {
            this.isGrounded = false;
        }

        // World boundary clamp
        const worldRadius = 38;
        if (newPos.length() > worldRadius) {
            newPos.setLength(worldRadius);
        }

        this.position.copy(newPos);
        this.root.position.copy(this.position);

        // Update Drop Shadow position and scale based on height
        const heightAboveGround = this.position.y - groundHeight;
        this.dropShadow.position.y = groundHeight + 0.02 - this.position.y;
        const shadowScale = Math.max(0.3, 1.0 - heightAboveGround * 0.12);
        this.dropShadow.scale.set(shadowScale, shadowScale, 1);
        this.dropShadow.material.opacity = Math.max(0.1, 0.6 - heightAboveGround * 0.08);

        // Dust trail when moving on ground
        const isMoving = (this.velocity.x * this.velocity.x + this.velocity.z * this.velocity.z) > 0.5;
        if (this.isGrounded && isMoving) {
            this.stepTimer = (this.stepTimer || 0) + dt;
            const stepInterval = isSprinting ? 0.2 : 0.32;
            if (this.stepTimer >= stepInterval) {
                this.stepTimer = 0;
                if (this.particleManager) {
                    this.particleManager.createDust(this.position, isSprinting ? 0.3 : 0.2);
                }
                if (window.soundEngine) {
                    const surface = world ? world.getSurfaceType(this.position.x, this.position.z) : 'grass';
                    window.soundEngine.playStep(surface);
                }
            }
        }

        // Determine Animation State
        if (this.attackTimer > 0) {
            this.state = 'attack';
        } else if (this.danceTimer > 0) {
            this.state = 'dance';
        } else if (!this.isGrounded) {
            this.state = this.velocity.y > 0 ? 'jump' : 'fall';
        } else if (isMoving) {
            this.state = 'walk';
        } else {
            this.state = 'idle';
        }

        // Billboard & 3D Paper Orientation
        this.updateBillboard(camera, dt);

        // Smooth Squash & Stretch decay back to 1.0
        this.meshGroup.scale.x = THREE.MathUtils.lerp(this.meshGroup.scale.x, 1, dt * 10);
        this.meshGroup.scale.y = THREE.MathUtils.lerp(this.meshGroup.scale.y, 1, dt * 10);

        // Advance Animation Frames
        this.updateAnimation(dt);
    }

    updateBillboard(camera, dt) {
        // Smooth Paper Mario 3D Flip
        this.currentFlipAngle = THREE.MathUtils.lerp(this.currentFlipAngle, this.targetFlipAngle, dt * 18);

        if (this.billboardMode === 'y-axis') {
            // Y-axis billboard (faces camera azimuth while standing upright)
            const camPos = camera.position.clone();
            camPos.y = this.root.position.y;
            this.root.lookAt(camPos);
            // Apply flip rotation
            this.meshGroup.rotation.y = this.currentFlipAngle;
        } else if (this.billboardMode === 'full') {
            // Full spherical billboard
            this.root.quaternion.copy(camera.quaternion);
            this.meshGroup.rotation.y = this.currentFlipAngle;
        } else {
            // Fixed world plane (Paper diorama mode)
            this.root.rotation.set(0, 0, 0);
            this.meshGroup.rotation.y = this.currentFlipAngle;
        }

        // Paper tilt flutter while running
        const isRunning = this.state === 'walk';
        const targetTilt = isRunning ? (this.facing * 0.08) : 0;
        this.meshGroup.rotation.z = THREE.MathUtils.lerp(this.meshGroup.rotation.z, targetTilt, dt * 8);
    }

    updateAnimation(dt) {
        this.animTime += dt;

        let animList = this.textures.idle;
        let fps = 6;

        if (this.state === 'walk') {
            animList = this.textures.walk;
            fps = 10;
        } else if (this.state === 'jump') {
            animList = this.textures.jump;
            this.currentFrame = 0;
            this.material.map = animList[0];
            return;
        } else if (this.state === 'fall') {
            animList = this.textures.jump;
            this.currentFrame = 1;
            this.material.map = animList[1] || animList[0];
            return;
        } else if (this.state === 'attack') {
            animList = this.textures.attack;
            fps = 12;
        } else if (this.state === 'dance') {
            animList = this.textures.walk;
            fps = 14;
            this.meshGroup.rotation.z = Math.sin(this.animTime * 14) * 0.2;
        }

        const frameIdx = Math.floor(this.animTime * fps) % animList.length;
        if (frameIdx !== this.currentFrame || this.material.map !== animList[frameIdx]) {
            this.currentFrame = frameIdx;
            this.material.map = animList[frameIdx];
            this.material.needsUpdate = true;
        }
    }

    updateTexture() {
        if (this.textures && this.textures.idle) {
            this.material.map = this.textures.idle[0];
            this.material.needsUpdate = true;
        }
    }
}
