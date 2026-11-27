/**
 * UI & HUD Manager
 * Controls HUD score displays, character switcher, camera mode toggles,
 * dialogue modal, audio toggles, and help guide.
 */
class UIManager {
    constructor() {
        this.coinEl = document.getElementById('hud-coins');
        this.gemEl = document.getElementById('hud-gems');
        this.scoreEl = document.getElementById('hud-score');

        this.dialogueBox = document.getElementById('dialogue-box');
        this.dialogueSpeaker = document.getElementById('dialogue-speaker');
        this.dialogueText = document.getElementById('dialogue-text');

        this.initEventListeners();
    }

    initEventListeners() {
        // Character Selector Buttons
        document.querySelectorAll('.char-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const type = btn.getAttribute('data-char');
                this.selectCharacter(type);
            });
        });

        // Camera Mode Selector
        const camSelect = document.getElementById('cam-mode-select');
        if (camSelect) {
            camSelect.addEventListener('change', (e) => {
                if (window.gameApp) {
                    window.gameApp.setCameraMode(e.target.value);
                }
            });
        }

        // Billboard Mode Selector
        const billboardSelect = document.getElementById('billboard-mode-select');
        if (billboardSelect) {
            billboardSelect.addEventListener('change', (e) => {
                if (window.character) {
                    window.character.setBillboardMode(e.target.value);
                }
            });
        }

        // Time of Day Selector / Presets
        document.querySelectorAll('.time-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const time = parseFloat(btn.getAttribute('data-time'));
                if (window.world) {
                    window.world.setTimeOfDay(time);
                }
                document.querySelectorAll('.time-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
            });
        });

        // Audio & Music Toggles
        const btnMute = document.getElementById('btn-mute');
        if (btnMute) {
            btnMute.addEventListener('click', () => {
                const enabled = window.soundEngine ? window.soundEngine.toggleMute() : true;
                btnMute.innerHTML = enabled ? '🔊 Sound: ON' : '🔇 Sound: OFF';
                btnMute.classList.toggle('off', !enabled);
            });
        }

        const btnMusic = document.getElementById('btn-music');
        if (btnMusic) {
            btnMusic.addEventListener('click', () => {
                const playing = window.soundEngine ? window.soundEngine.toggleBGM() : false;
                btnMusic.innerHTML = playing ? '🎵 Music: ON' : '🎶 Music: OFF';
                btnMusic.classList.toggle('active', playing);
            });
        }

        // Dialogue Box Close / Advance
        if (this.dialogueBox) {
            this.dialogueBox.addEventListener('click', () => {
                this.hideDialogue();
            });
        }

        // Help Modal Toggle
        const btnHelp = document.getElementById('btn-help');
        const helpModal = document.getElementById('help-modal');
        const btnCloseHelp = document.getElementById('btn-close-help');

        if (btnHelp && helpModal) {
            btnHelp.addEventListener('click', () => {
                helpModal.classList.toggle('hidden');
            });
        }
        if (btnCloseHelp && helpModal) {
            btnCloseHelp.addEventListener('click', () => {
                helpModal.classList.add('hidden');
            });
        }
    }

    selectCharacter(type) {
        document.querySelectorAll('.char-btn').forEach(b => {
            b.classList.toggle('active', b.getAttribute('data-char') === type);
        });
        if (window.character) {
            window.character.switchType(type);
        }
    }

    updateHUD(coins, gems, score) {
        if (this.coinEl) this.coinEl.textContent = coins;
        if (this.gemEl) this.gemEl.textContent = gems;
        if (this.scoreEl) this.scoreEl.textContent = score;
    }

    showDialogue(speaker, text) {
        if (!this.dialogueBox) return;
        this.dialogueSpeaker.textContent = speaker;
        this.dialogueText.textContent = text;
        this.dialogueBox.classList.remove('hidden');

        // Auto-dismiss after 6 seconds if not clicked
        clearTimeout(this.dialogueTimeout);
        this.dialogueTimeout = setTimeout(() => {
            this.hideDialogue();
        }, 6000);
    }

    hideDialogue() {
        if (this.dialogueBox) {
            this.dialogueBox.classList.add('hidden');
        }
    }
}

window.uiManager = new UIManager();
