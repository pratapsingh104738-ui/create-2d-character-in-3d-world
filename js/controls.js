/**
 * Input Controls Manager
 * Handles Keyboard, Mouse Orbit/Zoom, Touch Virtual Joystick & Buttons, and Gamepad.
 */
class ControlsManager {
    constructor(domElement) {
        this.domElement = domElement;

        // Input state
        this.moveX = 0;
        this.moveZ = 0;
        this.jump = false;
        this.sprint = false;
        this.attack = false;
        this.interact = false;
        this.dance = false;

        // Camera Orbit Angles
        this.camYaw = 0.8; // horizontal orbit angle (radians)
        this.camPitch = 0.55; // vertical orbit angle (radians)
        this.camDistance = 14.0;
        this.minDistance = 6.0;
        this.maxDistance = 28.0;

        // Mouse Drag tracking
        this.isDragging = false;
        this.lastPointerX = 0;
        this.lastPointerY = 0;

        // Keys state
        this.keys = {};

        // Touch Joystick state
        this.touchJoystick = {
            active: false,
            touchId: null,
            startX: 0,
            startY: 0,
            currX: 0,
            currY: 0,
            radius: 50
        };

        this.initKeyboard();
        this.initMouse();
        this.initTouch();
    }

    initKeyboard() {
        window.addEventListener('keydown', (e) => {
            this.keys[e.code] = true;

            // Character switch shortcuts
            if (e.code === 'Digit1') window.character && window.character.switchType('knight');
            if (e.code === 'Digit2') window.character && window.character.switchType('mage');
            if (e.code === 'Digit3') window.character && window.character.switchType('cat');
            if (e.code === 'Digit4') window.character && window.character.switchType('paper');

            // Quick actions
            if (e.code === 'Space') {
                this.jump = true;
                e.preventDefault();
            }
            if (e.code === 'KeyE' || e.code === 'Enter') {
                this.interact = true;
                this.attack = true;
            }
            if (e.code === 'KeyF') {
                this.dance = true;
            }
            if (e.shiftKey) {
                this.sprint = true;
            }
        });

        window.addEventListener('keyup', (e) => {
            this.keys[e.code] = false;
            if (e.code === 'Space') this.jump = false;
            if (e.code === 'KeyE' || e.code === 'Enter') {
                this.interact = false;
                this.attack = false;
            }
            if (e.code === 'KeyF') this.dance = false;
            if (!e.shiftKey) this.sprint = false;
        });
    }

    initMouse() {
        this.domElement.addEventListener('pointerdown', (e) => {
            // Check if clicking on UI
            if (e.target.closest('#hud, #touch-controls, #dialogue-box, #settings-panel')) return;
            
            this.isDragging = true;
            this.lastPointerX = e.clientX;
            this.lastPointerY = e.clientY;

            // Left click attack / interact if not dragging much
            this.dragDist = 0;
        });

        window.addEventListener('pointermove', (e) => {
            if (!this.isDragging) return;

            const dx = e.clientX - this.lastPointerX;
            const dy = e.clientY - this.lastPointerY;
            this.dragDist += Math.hypot(dx, dy);

            this.camYaw -= dx * 0.006;
            this.camPitch = Math.max(0.15, Math.min(Math.PI * 0.45, this.camPitch - dy * 0.005));

            this.lastPointerX = e.clientX;
            this.lastPointerY = e.clientY;
        });

        window.addEventListener('pointerup', () => {
            if (this.isDragging && this.dragDist < 5) {
                // Was a clean click, trigger attack / interact
                this.attack = true;
                setTimeout(() => { this.attack = false; }, 80);
            }
            this.isDragging = false;
        });

        // Zoom with wheel
        window.addEventListener('wheel', (e) => {
            if (e.target.closest('#dialogue-box, #settings-panel')) return;
            this.camDistance = Math.max(this.minDistance, Math.min(this.maxDistance, this.camDistance + e.deltaY * 0.015));
            e.preventDefault();
        }, { passive: false });
    }

    initTouch() {
        const joyBase = document.getElementById('joystick-base');
        const joyThumb = document.getElementById('joystick-thumb');
        const btnJump = document.getElementById('btn-jump');
        const btnAttack = document.getElementById('btn-attack');
        const btnSprint = document.getElementById('btn-sprint');

        if (!joyBase) return;

        joyBase.addEventListener('touchstart', (e) => {
            e.preventDefault();
            const touch = e.changedTouches[0];
            const rect = joyBase.getBoundingClientRect();
            this.touchJoystick.active = true;
            this.touchJoystick.touchId = touch.identifier;
            this.touchJoystick.startX = rect.left + rect.width / 2;
            this.touchJoystick.startY = rect.top + rect.height / 2;
            this.handleTouchJoystick(touch.clientX, touch.clientY, joyThumb);
        }, { passive: false });

        window.addEventListener('touchmove', (e) => {
            if (!this.touchJoystick.active) return;
            for (let i = 0; i < e.changedTouches.length; i++) {
                const touch = e.changedTouches[i];
                if (touch.identifier === this.touchJoystick.touchId) {
                    this.handleTouchJoystick(touch.clientX, touch.clientY, joyThumb);
                    break;
                }
            }
        }, { passive: false });

        const endJoystick = (e) => {
            for (let i = 0; i < e.changedTouches.length; i++) {
                if (e.changedTouches[i].identifier === this.touchJoystick.touchId) {
                    this.touchJoystick.active = false;
                    this.touchJoystick.touchId = null;
                    this.moveX = 0;
                    this.moveZ = 0;
                    if (joyThumb) joyThumb.style.transform = `translate(0px, 0px)`;
                    break;
                }
            }
        };

        window.addEventListener('touchend', endJoystick);
        window.addEventListener('touchcancel', endJoystick);

        // Mobile Buttons
        if (btnJump) {
            btnJump.addEventListener('touchstart', (e) => {
                e.preventDefault();
                this.jump = true;
            }, { passive: false });
            btnJump.addEventListener('touchend', () => { this.jump = false; });
        }

        if (btnAttack) {
            btnAttack.addEventListener('touchstart', (e) => {
                e.preventDefault();
                this.attack = true;
                this.interact = true;
            }, { passive: false });
            btnAttack.addEventListener('touchend', () => {
                this.attack = false;
                this.interact = false;
            });
        }

        if (btnSprint) {
            btnSprint.addEventListener('touchstart', (e) => {
                e.preventDefault();
                this.sprint = !this.sprint;
                btnSprint.classList.toggle('active', this.sprint);
            }, { passive: false });
        }
    }

    handleTouchJoystick(clientX, clientY, joyThumb) {
        let dx = clientX - this.touchJoystick.startX;
        let dy = clientY - this.touchJoystick.startY;
        const dist = Math.hypot(dx, dy);
        const maxR = this.touchJoystick.radius;

        if (dist > maxR) {
            dx = (dx / dist) * maxR;
            dy = (dy / dist) * maxR;
        }

        if (joyThumb) {
            joyThumb.style.transform = `translate(${dx}px, ${dy}px)`;
        }

        this.moveX = dx / maxR;
        this.moveZ = dy / maxR;
    }

    update() {
        // Read Gamepad if connected
        const gamepads = navigator.getGamepads ? navigator.getGamepads() : [];
        const gp = gamepads[0];
        let gpX = 0, gpZ = 0;

        if (gp) {
            if (Math.abs(gp.axes[0]) > 0.15) gpX = gp.axes[0];
            if (Math.abs(gp.axes[1]) > 0.15) gpZ = gp.axes[1];
            if (gp.buttons[0] && gp.buttons[0].pressed) this.jump = true; // A button
            if (gp.buttons[2] && gp.buttons[2].pressed) this.attack = true; // X button
            if (gp.buttons[10] && gp.buttons[10].pressed) this.sprint = true; // L3
        }

        // Combine Keyboard + Touch Joystick + Gamepad
        let kx = 0;
        let kz = 0;

        if (this.keys['KeyA'] || this.keys['ArrowLeft']) kx -= 1;
        if (this.keys['KeyD'] || this.keys['ArrowRight']) kx += 1;
        if (this.keys['KeyW'] || this.keys['ArrowUp']) kz -= 1;
        if (this.keys['KeyS'] || this.keys['ArrowDown']) kz += 1;

        if (this.touchJoystick.active) {
            this.moveX = this.moveX;
            this.moveZ = this.moveZ;
        } else if (gpX !== 0 || gpZ !== 0) {
            this.moveX = gpX;
            this.moveZ = gpZ;
        } else {
            this.moveX = kx;
            this.moveZ = kz;
        }

        this.sprint = this.sprint || !!(this.keys['ShiftLeft'] || this.keys['ShiftRight']);
    }
}
