/**
 * Main Application Orchestrator
 * Three.js setup, camera modes, collision resolution, and master game loop.
 */
class GameApp {
    constructor() {
        this.container = document.getElementById('canvas-container');
        this.clock = new THREE.Clock();

        this.cameraMode = 'orbit'; // 'orbit', 'papermario', 'isometric', 'topdown'
        this.cameraTarget = new THREE.Vector3(0, 1.2, 0);

        this.initThree();
        this.initSubsystems();
        this.initEvents();

        this.animate = this.animate.bind(this);
        requestAnimationFrame(this.animate);
    }

    initThree() {
        // Scene
        this.scene = new THREE.Scene();

        // Camera
        this.camera = new THREE.PerspectiveCamera(
            50,
            window.innerWidth / window.innerHeight,
            0.1,
            250
        );
        this.camera.position.set(0, 10, 15);

        // Renderer
        this.renderer = new THREE.WebGLRenderer({
            antialias: true,
            powerPreference: 'high-performance'
        });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = 1.05;

        this.container.appendChild(this.renderer.domElement);
    }

    initSubsystems() {
        // Particle Manager
        this.particleManager = new ParticleManager(this.scene);

        // 3D World Environment
        this.world = new World3D(this.scene);
        window.world = this.world;

        // 2D Character
        this.character = new Character2D(this.scene, this.particleManager);
        window.character = this.character;

        // Interactive Props & NPCs
        this.propsManager = new PropsManager(this.scene, this.particleManager, this.world);
        window.propsManager = this.propsManager;

        // Controls Manager
        this.controls = new ControlsManager(this.renderer.domElement);
        window.controls = this.controls;
    }

    initEvents() {
        window.addEventListener('resize', () => {
            this.camera.aspect = window.innerWidth / window.innerHeight;
            this.camera.updateProjectionMatrix();
            this.renderer.setSize(window.innerWidth, window.innerHeight);
        });
    }

    setCameraMode(mode) {
        this.cameraMode = mode;
    }

    resolveCollisions() {
        const pPos = this.character.position;
        const pRadius = this.character.bounds.radius;

        this.world.colliders.forEach(col => {
            if (col.type === 'box') {
                // Axis-aligned box collision
                const dx = pPos.x - col.x;
                const dz = pPos.z - col.z;
                const minX = -col.hw - pRadius;
                const maxX = col.hw + pRadius;
                const minZ = -col.hd - pRadius;
                const maxZ = col.hd + pRadius;

                if (dx > minX && dx < maxX && dz > minZ && dz < maxZ && pPos.y < col.height) {
                    // Push out along closest axis
                    const overlapX = dx > 0 ? maxX - dx : minX - dx;
                    const overlapZ = dz > 0 ? maxZ - dz : minZ - dz;

                    if (Math.abs(overlapX) < Math.abs(overlapZ)) {
                        pPos.x += overlapX;
                    } else {
                        pPos.z += overlapZ;
                    }
                }
            } else if (col.type === 'cylinder') {
                const dx = pPos.x - col.x;
                const dz = pPos.z - col.z;
                const dist = Math.hypot(dx, dz);
                const minDist = col.radius + pRadius;

                if (dist < minDist && pPos.y < col.height) {
                    const pushFactor = (minDist - dist) / dist;
                    pPos.x += dx * pushFactor;
                    pPos.z += dz * pushFactor;
                }
            }
        });
    }

    updateCamera(dt) {
        // Smoothly track character
        const targetPos = this.character.position.clone();
        targetPos.y += 1.0;
        this.cameraTarget.lerp(targetPos, dt * 8);

        if (this.cameraMode === 'orbit') {
            // Free Orbit follow camera
            const yaw = this.controls.camYaw;
            const pitch = this.controls.camPitch;
            const dist = this.controls.camDistance;

            const camX = this.cameraTarget.x + Math.sin(yaw) * Math.cos(pitch) * dist;
            const camY = this.cameraTarget.y + Math.sin(pitch) * dist;
            const camZ = this.cameraTarget.z + Math.cos(yaw) * Math.cos(pitch) * dist;

            this.camera.position.lerp(new THREE.Vector3(camX, camY, camZ), dt * 10);
            this.camera.lookAt(this.cameraTarget);

        } else if (this.cameraMode === 'papermario') {
            // Locked Paper Mario 2.5D Side-Perspective Rail Cam
            const railDistance = 14.0;
            const camPos = new THREE.Vector3(
                this.cameraTarget.x + 2.0,
                this.cameraTarget.y + 6.0,
                this.cameraTarget.z + railDistance
            );
            this.camera.position.lerp(camPos, dt * 6);
            this.camera.lookAt(this.cameraTarget);

        } else if (this.cameraMode === 'isometric') {
            // Classic Isometric 45-degree angle
            const isoDist = 16.0;
            const camPos = new THREE.Vector3(
                this.cameraTarget.x + isoDist * 0.7,
                this.cameraTarget.y + isoDist * 0.8,
                this.cameraTarget.z + isoDist * 0.7
            );
            this.camera.position.lerp(camPos, dt * 6);
            this.camera.lookAt(this.cameraTarget);

        } else if (this.cameraMode === 'topdown') {
            // Top-down tactical ARPG view
            const camPos = new THREE.Vector3(
                this.cameraTarget.x,
                this.cameraTarget.y + 18.0,
                this.cameraTarget.z + 4.0
            );
            this.camera.position.lerp(camPos, dt * 8);
            this.camera.lookAt(this.cameraTarget);
        }
    }

    animate() {
        requestAnimationFrame(this.animate);

        const dt = Math.min(this.clock.getDelta(), 0.1);

        // Update Controls
        this.controls.update();

        // Handle Character Actions
        if (this.controls.jump) {
            this.character.jump();
            this.controls.jump = false; // consume trigger
        }
        if (this.controls.attack) {
            this.character.attack();
            this.propsManager.checkAttackHit(this.character.position);
            this.controls.attack = false;
        }
        if (this.controls.interact) {
            this.propsManager.interactNearest(this.character.position);
            this.controls.interact = false;
        }
        if (this.controls.dance) {
            this.character.dance();
            this.controls.dance = false;
        }

        // Update Character
        this.character.update(dt, this.controls, this.camera, this.world);

        // Collision Check & Pushback
        this.resolveCollisions();

        // Update Camera
        this.updateCamera(dt);

        // Update World Environment
        this.world.update(dt);

        // Update Props & Collectibles
        this.propsManager.update(dt, this.character, this.camera);

        // Update Particles & Debris
        this.particleManager.update(dt);

        // Render Frame
        this.renderer.render(this.scene, this.camera);
    }
}

// Boot application upon DOM ready
window.addEventListener('DOMContentLoaded', () => {
    window.gameApp = new GameApp();
});
