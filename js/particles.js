/**
 * Particle System for environmental effects, movement dust, sparkles, and physics debris.
 */
class ParticleManager {
    constructor(scene) {
        this.scene = scene;
        this.particles = [];
        this.debrisList = [];

        // Materials
        this.dustMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6 });
        this.sparkleMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.9 });
        this.potDebrisMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.8 });
        this.woodDebrisMat = new THREE.MeshStandardMaterial({ color: 0x854d0e, roughness: 0.9 });

        // Fireflies system
        this.initFireflies();
    }

    initFireflies() {
        const count = 35;
        const geom = new THREE.BufferGeometry();
        const positions = new Float32Array(count * 3);
        this.fireflyOrigins = [];

        for (let i = 0; i < count; i++) {
            const x = (Math.random() - 0.5) * 60;
            const y = 1.2 + Math.random() * 3.5;
            const z = (Math.random() - 0.5) * 60;
            positions[i * 3] = x;
            positions[i * 3 + 1] = y;
            positions[i * 3 + 2] = z;
            this.fireflyOrigins.push({ x, y, z, phase: Math.random() * Math.PI * 2, speed: 0.8 + Math.random() * 1.2 });
        }

        geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        const mat = new THREE.PointsMaterial({
            color: 0xa3e635,
            size: 0.35,
            transparent: true,
            opacity: 0.85,
            blending: THREE.AdditiveBlending
        });

        this.fireflies = new THREE.Points(geom, mat);
        this.fireflies.visible = true;
        this.scene.add(this.fireflies);
    }

    createDust(pos, size = 0.25) {
        const count = 3;
        for (let i = 0; i < count; i++) {
            const mesh = new THREE.Mesh(
                new THREE.SphereGeometry(size * (0.6 + Math.random() * 0.4), 6, 6),
                this.dustMat.clone()
            );
            mesh.position.set(
                pos.x + (Math.random() - 0.5) * 0.4,
                pos.y + 0.1,
                pos.z + (Math.random() - 0.5) * 0.4
            );
            this.scene.add(mesh);

            this.particles.push({
                mesh,
                vx: (Math.random() - 0.5) * 0.8,
                vy: 0.4 + Math.random() * 0.6,
                vz: (Math.random() - 0.5) * 0.8,
                growth: 1.02,
                life: 1.0,
                decay: 2.5 + Math.random() * 1.5
            });
        }
    }

    createSparkles(pos, color = 0xfef08a, count = 8) {
        const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1 });
        const geom = new THREE.TetrahedronGeometry(0.12, 0);

        for (let i = 0; i < count; i++) {
            const mesh = new THREE.Mesh(geom, mat.clone());
            mesh.position.copy(pos);
            this.scene.add(mesh);

            const angle = (i / count) * Math.PI * 2 + Math.random() * 0.5;
            const speed = 1.8 + Math.random() * 1.5;

            this.particles.push({
                mesh,
                vx: Math.cos(angle) * speed,
                vy: 1.5 + Math.random() * 2.0,
                vz: Math.sin(angle) * speed,
                growth: 0.96,
                life: 1.0,
                decay: 2.0,
                rotSpeed: (Math.random() - 0.5) * 10
            });
        }
    }

    createDebris(pos, type = 'pot', count = 7) {
        const mat = type === 'pot' ? this.potDebrisMat : this.woodDebrisMat;
        const geom = new THREE.BoxGeometry(0.2, 0.2, 0.2);

        for (let i = 0; i < count; i++) {
            const mesh = new THREE.Mesh(geom, mat);
            mesh.scale.set(0.6 + Math.random() * 0.8, 0.6 + Math.random() * 0.8, 0.6 + Math.random() * 0.8);
            mesh.position.copy(pos);
            mesh.castShadow = true;
            this.scene.add(mesh);

            const angle = Math.random() * Math.PI * 2;
            const hSpeed = 2 + Math.random() * 3;

            this.debrisList.push({
                mesh,
                vx: Math.cos(angle) * hSpeed,
                vy: 3.5 + Math.random() * 3.5,
                vz: Math.sin(angle) * hSpeed,
                rx: (Math.random() - 0.5) * 15,
                ry: (Math.random() - 0.5) * 15,
                life: 2.5
            });
        }
    }

    update(dt) {
        // Update general particles
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.life -= p.decay * dt;

            if (p.life <= 0) {
                this.scene.remove(p.mesh);
                p.mesh.geometry.dispose();
                p.mesh.material.dispose();
                this.particles.splice(i, 1);
                continue;
            }

            p.mesh.position.x += p.vx * dt;
            p.mesh.position.y += p.vy * dt;
            p.mesh.position.z += p.vz * dt;
            p.vy -= 1.8 * dt; // slight downward drift

            if (p.growth) {
                p.mesh.scale.multiplyScalar(p.growth);
            }
            if (p.rotSpeed) {
                p.mesh.rotation.y += p.rotSpeed * dt;
                p.mesh.rotation.x += p.rotSpeed * dt;
            }
            if (p.mesh.material) {
                p.mesh.material.opacity = p.life;
            }
        }

        // Update physics debris
        for (let i = this.debrisList.length - 1; i >= 0; i--) {
            const d = this.debrisList[i];
            d.life -= dt;

            if (d.life <= 0) {
                this.scene.remove(d.mesh);
                d.mesh.geometry.dispose();
                this.debrisList.splice(i, 1);
                continue;
            }

            d.vy -= 16.0 * dt; // Gravity
            d.mesh.position.x += d.vx * dt;
            d.mesh.position.y += d.vy * dt;
            d.mesh.position.z += d.vz * dt;

            d.mesh.rotation.x += d.rx * dt;
            d.mesh.rotation.y += d.ry * dt;

            // Bounce off ground
            if (d.mesh.position.y < 0.1) {
                d.mesh.position.y = 0.1;
                d.vy = -d.vy * 0.45;
                d.vx *= 0.7;
                d.vz *= 0.7;
            }
        }

        // Update fireflies
        if (this.fireflies && this.fireflies.visible) {
            const posAttr = this.fireflies.geometry.attributes.position;
            const time = performance.now() * 0.001;

            for (let i = 0; i < this.fireflyOrigins.length; i++) {
                const o = this.fireflyOrigins[i];
                const x = o.x + Math.sin(time * o.speed + o.phase) * 1.5;
                const y = o.y + Math.cos(time * 0.8 + o.phase) * 0.6;
                const z = o.z + Math.cos(time * o.speed + o.phase) * 1.5;

                posAttr.setXYZ(i, x, y, z);
            }
            posAttr.needsUpdate = true;
        }
    }
}
