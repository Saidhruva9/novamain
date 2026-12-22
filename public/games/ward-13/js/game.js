import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/GLTFLoader.js';
import { HorrorAudioEngine } from './audio.js';
import { PlayerController } from './player.js';
import { CCTVSystem } from './cctv.js';
import { StoryManager } from './story.js';

export class Ward13Game {
    constructor() {
        this.container = document.getElementById('game-container');
        this.clock = new THREE.Clock();

        // Subsystems
        this.audio = new HorrorAudioEngine();
        this.cctv = new CCTVSystem();
        this.story = new StoryManager(
            this.audio,
            this.cctv,
            (monologue) => this.updateMonologueUI(monologue),
            (objective, count) => this.updateObjectiveUI(objective, count)
        );

        // Scene, Camera, Renderer
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.player = null;

        // Model references
        this.gltfScene = null;
        this.door13Mesh = null;
        this.doorExitMesh = null;
        this.wheelchairNode = null;
        this.breakerNode = null;
        this.reelLNode = null;
        this.reelRNode = null;
        this.mirrorMesh = null;

        // Lights
        this.ambientLight = null;
        this.hallwayLights = [];

        // Interactive entities
        this.interactiveItems = [];
        this.isReelsSpinning = false;
        this.wheelchairMoving = false;
        this.wheelchairStartPos = null;
        this.wheelchairTargetZ = null;

        // Mirror particles
        this.particleSystem = null;

        // UI references
        this.ui = {
            crosshair: document.getElementById('crosshair'),
            prompt: document.getElementById('interaction-prompt'),
            objective: document.getElementById('current-objective'),
            counter: document.getElementById('inspection-counter'),
            monologue: document.getElementById('monologue-text'),
            batteryFill: document.getElementById('battery-fill'),
            docModal: document.getElementById('document-modal'),
            docTitle: document.getElementById('doc-modal-title'),
            docAuthor: document.getElementById('doc-modal-author'),
            docDate: document.getElementById('doc-modal-date'),
            docBody: document.getElementById('doc-modal-body'),
            cctvModal: document.getElementById('cctv-modal'),
            cctvCanvas: document.getElementById('cctv-canvas'),
            journalModal: document.getElementById('journal-modal'),
            journalList: document.getElementById('journal-list'),
            journalView: document.getElementById('journal-view'),
            pauseModal: document.getElementById('pause-modal'),
            victoryModal: document.getElementById('victory-modal'),
            victoryTime: document.getElementById('victory-time'),
            victoryDocs: document.getElementById('victory-docs'),
            victoryRank: document.getElementById('victory-rank'),
            loadingScreen: document.getElementById('loading-screen'),
            loadingBar: document.getElementById('loading-progress-bar'),
            loadingText: document.getElementById('loading-text'),
            startScreen: document.getElementById('start-screen'),
            sensSlider: document.getElementById('sensitivity-slider'),
            volumeSlider: document.getElementById('volume-slider')
        };

        this.init();
    }

    init() {
        // 1. Three.js Scene Setup
        this.scene = new THREE.Scene();
        // Clean atmospheric hospital tone (matching St. Dymphna reference)
        this.scene.background = new THREE.Color(0x203028);
        this.scene.fog = new THREE.Fog(0x203028, 12, 60);

        // 2. Camera
        this.camera = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.1, 120);
        this.camera.position.set(0, 1.75, 2.3); // Spawn Point
        this.camera.rotation.set(0, 0, 0); // Face down corridor towards negative Z (Reception, Wards, Room 13)

        // 3. Renderer
        this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = 1.35; // Bright, vibrant cinematic exposure
        this.container.appendChild(this.renderer.domElement);

        // 4. CCTV system init
        this.cctv.init(this.ui.cctvCanvas);

        // 5. Player Controller
        this.player = new PlayerController(this.camera, this.renderer.domElement, this.audio);
        this.scene.add(this.camera);

        // 6. Lights
        this.setupLights();

        // 7. Load GLB Model
        this.loadModel();

        // 8. Event Listeners & UI Binding
        this.setupUIEvents();

        // 9. Resize listener
        window.addEventListener('resize', () => this.onWindowResize());

        // 10. Start Animation Loop
        this.animate();
    }

    setupLights() {
        // Natural hospital ambient illumination (Hemisphere light provides soft sky & floor bounce)
        this.hemiLight = new THREE.HemisphereLight(0xddeee6, 0x5a6d62, 1.25);
        this.scene.add(this.hemiLight);

        // Soft downward directional light
        this.dirLight = new THREE.DirectionalLight(0xf4f9f2, 0.7);
        this.dirLight.position.set(2, 8, -10);
        this.scene.add(this.dirLight);

        // Overhead fluorescent lighting fixtures for each bay (bright, warm hospital fluorescent)
        const lightPositions = [
            { x: 0, y: 3.1, z: 1.0, color: 0xf5fbf2, intensity: 2.2, name: 'reception' },
            { x: -3.5, y: 2.8, z: 0.0, color: 0xfff6dc, intensity: 1.8, name: 'receptionDesk' },
            { x: 0, y: 3.1, z: -8.0, color: 0xf0faee, intensity: 2.0, name: 'wardB' },
            { x: 0, y: 3.1, z: -16.0, color: 0xebf8eb, intensity: 1.8, name: 'wardC' },
            { x: 0, y: 3.1, z: -24.0, color: 0xf0faee, intensity: 2.0, name: 'records' },
            { x: -4.5, y: 3.1, z: -32.0, color: 0xff6655, intensity: 1.8, name: 'security' }, // Emergency amber/red until breaker
            { x: 0, y: 3.3, z: -41.0, color: 0xe8f5ec, intensity: 1.6, name: 'room13' },
            { x: 0, y: 3.3, z: -51.0, color: 0x88bbdd, intensity: 1.4, name: 'mirrorRoom' }
        ];

        lightPositions.forEach(cfg => {
            const light = new THREE.PointLight(cfg.color, cfg.intensity, 20, 1.4);
            light.position.set(cfg.x, cfg.y, cfg.z);
            this.scene.add(light);
            this.hallwayLights.push({ light, cfg, baseIntensity: cfg.intensity });
        });
    }

    loadModel() {
        const loader = new GLTFLoader();
        this.ui.loadingText.innerText = "Loading Ward 13 Architecture...";

        loader.load(
            'ward13.glb',
            (gltf) => {
                this.gltfScene = gltf.scene;
                this.scene.add(this.gltfScene);

                // Setup materials, identify key nodes and configure interactions
                this.processModelNodes(this.gltfScene);

                // Setup Mirror Reflection Shader effect
                this.setupMirrorEffect();

                // Setup particle dust motes
                this.setupAtmosphericParticles();

                // Hide loading screen, show Start prompt
                this.ui.loadingScreen.classList.add('hidden');
                this.ui.startScreen.classList.remove('hidden');
            },
            (progress) => {
                if (progress.total > 0) {
                    const pct = Math.floor((progress.loaded / progress.total) * 100);
                    this.ui.loadingBar.style.width = pct + '%';
                    this.ui.loadingText.innerText = `Loading Assets (${pct}%)...`;
                }
            },
            (error) => {
                console.error("Error loading GLB:", error);
                this.ui.loadingText.innerText = "Error loading 3D assets: " + error.message;
            }
        );
    }

    processModelNodes(root) {
        root.traverse((child) => {
            if (child.isMesh && child.material) {
                child.material.roughness = THREE.MathUtils.clamp(child.material.roughness ?? 0.65, 0.25, 0.85);
                child.material.metalness = THREE.MathUtils.clamp(child.material.metalness ?? 0.1, 0.0, 0.35);
                if (child.material.map) {
                    child.material.map.colorSpace = THREE.SRGBColorSpace;
                }
            }

            const name = child.name || '';

            // 1. Identify Room 13 Door
            if (name === 'wardDoor' || name === 'Room 13 functioning door') {
                this.door13Mesh = child;
            }

            // 2. Identify Exit Door in Mirror
            if (name === 'wardDoor_3' || name === 'The closed door in the mirror') {
                this.doorExitMesh = child;
            }

            // 3. Wheelchair
            if (name === 'Rusted observation wheelchair' || name === 'wheelchair') {
                if (!this.wheelchairNode) this.wheelchairNode = child;
            }

            // 4. Breaker Switch Lever
            if (name === 'breaker') {
                this.breakerNode = child;
            }

            // 5. Tape Recorder Reels
            if (name === 'reelL') this.reelLNode = child;
            if (name === 'reelR') this.reelRNode = child;

            // 6. Observation Mirror Frame / Glass
            if (name === 'observationMirror' || name === 'Room 13 cracked mirror frame') {
                this.mirrorMesh = child;
            }
        });

        // Register interactive entities
        this.interactiveItems = [
            {
                id: 'clipboard',
                name: 'Night Inspection Clipboard',
                prompt: 'Press [E] to Collect Night Inspection Clipboard',
                position: new THREE.Vector3(-5.00, 1.31, 0.00),
                enabled: true,
                onInteract: () => this.openDocument('clipboard')
            },
            {
                id: 'bedTag',
                name: 'Patient Bed 01 Tag',
                prompt: 'Press [E] to Inspect Patient Bed 01 Tag',
                position: new THREE.Vector3(-4.80, 0.98, -8.00),
                enabled: true,
                onInteract: () => this.openDocument('bedTag')
            },
            {
                id: 'wheelchair',
                name: 'Observation Wheelchair',
                prompt: 'Press [E] to Examine Observation Wheelchair',
                position: new THREE.Vector3(0.83, 0.75, -15.00),
                enabled: true,
                onInteract: () => this.interactWheelchairItem()
            },
            {
                id: 'patientFolder',
                name: 'Patient 404 Medical Dossier',
                prompt: 'Press [E] to Examine Patient 404 Dossier',
                position: new THREE.Vector3(5.00, 1.12, -24.00),
                enabled: true,
                onInteract: () => this.openDocument('patientFolder')
            },
            {
                id: 'breaker',
                name: 'Auxiliary Power Breaker',
                prompt: 'Press [E] to Throw Power Breaker',
                position: new THREE.Vector3(-6.06, 1.16, -32.23),
                enabled: true,
                onInteract: () => this.interactBreaker()
            },
            {
                id: 'cctvTerminal',
                name: 'Security Surveillance Console',
                prompt: 'Press [E] to Access CCTV Surveillance Terminal',
                position: new THREE.Vector3(-5.00, 1.05, -32.00),
                enabled: true,
                onInteract: () => this.openCCTV()
            },
            {
                id: 'door13',
                name: 'Room 13 Door',
                prompt: 'Press [E] to Breach Room 13',
                position: new THREE.Vector3(0.00, 1.86, -36.00),
                enabled: true,
                onInteract: () => this.interactDoor13()
            },
            {
                id: 'patientFolder_2',
                name: 'Room 13 Personal Incident Log',
                prompt: 'Press [E] to Read Dr. Vance Incident Log',
                position: new THREE.Vector3(-2.60, 1.16, -40.50),
                enabled: true,
                onInteract: () => this.openDocument('patientFolder_2')
            },
            {
                id: 'tapeRecorder',
                name: 'Reel-to-Reel Tape Recorder',
                prompt: 'Press [E] to Play Dr. Vance Audio Reel',
                position: new THREE.Vector3(2.70, 0.72, -42.00),
                enabled: true,
                onInteract: () => this.interactTapeRecorder()
            },
            {
                id: 'mirrorPortal',
                name: 'The Shattered Observation Mirror',
                prompt: 'Press [E] to Step into the Reflected Chamber',
                position: new THREE.Vector3(0.00, 1.64, -46.10),
                enabled: false,
                onInteract: () => this.enterMirrorRealm()
            },
            {
                id: 'exitDoor',
                name: 'The Door in the Mirror',
                prompt: 'Press [E] to Unlock Exit and Escape',
                position: new THREE.Vector3(0.00, 1.86, -56.00),
                enabled: false,
                onInteract: () => this.escapeFacility()
            }
        ];
    }

    setupMirrorEffect() {
        if (!this.mirrorMesh) return;
        // Make the mirror glass surface slightly glossy and translucent
        this.mirrorMesh.traverse(child => {
            if (child.isMesh && child.material) {
                child.material.roughness = 0.05;
                child.material.metalness = 0.9;
                child.material.color.setHex(0x224433);
            }
        });
    }

    setupAtmosphericParticles() {
        const particleCount = 200;
        const geometry = new THREE.BufferGeometry();
        const positions = new Float32Array(particleCount * 3);

        for (let i = 0; i < particleCount; i++) {
            positions[i * 3] = (Math.random() - 0.5) * 12; // X
            positions[i * 3 + 1] = 0.3 + Math.random() * 3.0; // Y
            positions[i * 3 + 2] = -56 + Math.random() * 60; // Z
        }

        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

        const material = new THREE.PointsMaterial({
            color: 0x88ffaa,
            size: 0.035,
            transparent: true,
            opacity: 0.35,
            blending: THREE.AdditiveBlending
        });

        this.particleSystem = new THREE.Points(geometry, material);
        this.scene.add(this.particleSystem);
    }

    // ------------------------------------------------------------------------
    // STORY INTERACTIONS
    // ------------------------------------------------------------------------
    postMilestoneScore(bonus = 0) {
        try {
            if (window.parent && window.parent !== window) {
                const elapsedSec = Math.floor((Date.now() - (this.story.startTime || Date.now())) / 1000);
                const docPts = (this.story.collectedDocuments?.length || 0) * 500;
                const liveScore = Math.max(100, docPts + bonus);
                window.parent.postMessage({
                    type: 'NOVA_GAME_SCORE',
                    gameId: 'ward-13',
                    score: liveScore,
                    duration: elapsedSec,
                    verified: true
                }, '*');
            }
        } catch (e) {}
    }

    openDocument(docId) {
        const doc = this.story.readDocument(docId);
        if (!doc) return;

        this.postMilestoneScore(100);

        this.ui.docTitle.innerText = doc.title;
        this.ui.docAuthor.innerText = doc.author;
        this.ui.docDate.innerText = doc.date;
        this.ui.docBody.innerHTML = doc.content.trim().replace(/\n/g, '<br>');

        this.player.resetInputs();
        this.ui.docModal.classList.remove('hidden');
        try { this.player.controls.unlock(); } catch (err) {}
        this.updateObjectiveUI();
    }

    closeDocument() {
        this.ui.docModal.classList.add('hidden');
        try {
            const p = this.player.controls.lock();
            if (p && typeof p.catch === 'function') p.catch(() => {});
        } catch (err) {}
    }

    interactBreaker() {
        if (this.story.state.breakerThrown) return;

        const success = this.story.throwBreaker();
        if (success) {
            // Animate breaker lever downward
            if (this.breakerNode) {
                this.breakerNode.rotation.x = Math.PI * 0.45;
            }

            // Power up lights
            this.hallwayLights.forEach(({ light, cfg }) => {
                if (cfg.name === 'security') {
                    light.color.setHex(0x88ffaa); // Change emergency red to energized green
                }
                light.intensity = cfg.intensity * 1.6;
            });
            this.scene.fog.color.setHex(0x061109);
            this.player.triggerFlicker(1.5);

            // Unlock Room 13 door barrier and swing mesh slightly open so passage is visibly clear
            this.player.door13Unlocked = true;
            this.story.state.room13Unlocked = true;
            if (this.door13Mesh) {
                this.door13Mesh.position.x += 1.8;
                this.door13Mesh.rotation.y = -Math.PI * 0.4;
            }
            const doorItem = this.interactiveItems.find(i => i.id === 'door13');
            if (doorItem) doorItem.enabled = false;

            const item = this.interactiveItems.find(i => i.id === 'breaker');
            if (item) item.prompt = 'Breaker Engaged [POWER ONLINE]';

            this.showNotification("AUXILIARY POWER RESTORED - ROOM 13 MAG-LOCK RELEASED");
            this.updateObjectiveUI();
            this.postMilestoneScore(300);
        }
    }

    openCCTV() {
        this.player.resetInputs();
        this.ui.cctvModal.classList.remove('hidden');
        try { this.player.controls.unlock(); } catch (err) {}
        this.cctv.isOpen = true;
    }

    closeCCTV() {
        this.ui.cctvModal.classList.add('hidden');
        try {
            const p = this.player.controls.lock();
            if (p && typeof p.catch === 'function') p.catch(() => {});
        } catch (err) {}
        this.cctv.isOpen = false;
    }

    interactDoor13() {
        if (!this.story.state.breakerThrown) {
            this.audio.playKeycardBeep(false);
            this.showNotification("CONTAINMENT MAG-LOCK ENGAGED - RESTORE POWER FIRST");
            return;
        }

        if (!this.story.state.room13Unlocked) {
            this.story.state.room13Unlocked = true;
            this.player.door13Unlocked = true;
            this.audio.playDoorOpen();

            // Swing door mesh open
            if (this.door13Mesh) {
                this.door13Mesh.position.x += 1.8;
                this.door13Mesh.rotation.y = -Math.PI * 0.4;
            }

            const doorItem = this.interactiveItems.find(i => i.id === 'door13');
            if (doorItem) doorItem.enabled = false;

            this.story.advanceObjective(4);
            this.showNotification("ROOM 13 OBSERVATION CHAMBER UNLOCKED");
            this.updateObjectiveUI();
            this.postMilestoneScore(600);
        }
    }

    interactTapeRecorder() {
        if (!this.story.state.breakerThrown) {
            this.showNotification("NO POWER - ENGAGE SECURITY WARD BREAKER FIRST");
            return;
        }

        if (this.story.state.tapePlayed) {
            this.showNotification("TAPE HAS FINISHED PLAYING");
            return;
        }

        this.showNotification("PLAYING AUDIO LOG: DR. ARTHUR VANCE...");
        this.isReelsSpinning = true;

        const tapeItem = this.interactiveItems.find(i => i.id === 'tapeRecorder');
        if (tapeItem) tapeItem.prompt = 'Audio Log Playing... [LISTENING]';

        this.story.playTape(() => {
            this.isReelsSpinning = false;
            if (tapeItem) tapeItem.prompt = 'Audio Log Complete';

            // Enable mirror portal interaction & dissolve physical barrier
            this.player.mirrorUnlocked = true;
            const mirrorItem = this.interactiveItems.find(i => i.id === 'mirrorPortal');
            if (mirrorItem) mirrorItem.enabled = true;

            // Illuminate mirror with glowing emerald / cosmic light
            if (this.mirrorMesh) {
                const mirrorLight = new THREE.PointLight(0x00ffaa, 3.5, 8.0);
                mirrorLight.position.set(0, 1.8, -45.5);
                this.scene.add(mirrorLight);
            }

            this.showNotification("THE MIRROR BOUNDARY HAS DESTABILIZED - WALK THROUGH THE GLASS");
            this.updateObjectiveUI();
        });
    }

    enterMirrorRealm() {
        if (this.story.state.inMirrorRealm) return;
        this.story.crossMirror();

        // Teleport / push player forward through the mirror plane
        this.camera.position.z = -47.5;
        this.player.mirrorUnlocked = true;

        // Shift world atmosphere to supernatural Reflected Realm
        this.scene.background.setHex(0x160309);
        this.scene.fog.color.setHex(0x160309);
        this.scene.fog.density = 0.055;

        // Invert hallway lights to crimson & spectral cyan
        this.hallwayLights.forEach(({ light }) => {
            light.color.setHex(0xff2244);
            light.intensity = 1.8;
        });

        // Mirror realm particles turn crimson/ember
        if (this.particleSystem) {
            this.particleSystem.material.color.setHex(0xff4466);
            this.particleSystem.material.opacity = 0.6;
        }

        // Enable final exit door interaction
        const exitItem = this.interactiveItems.find(i => i.id === 'exitDoor');
        if (exitItem) exitItem.enabled = true;

        this.showNotification("REALITY INVERTED - ENTERED REFLECTED WARD 13");
        this.updateObjectiveUI();
        this.postMilestoneScore(1200);
    }

    escapeFacility() {
        const stats = this.story.escape();
        if (!stats) return;

        this.player.controls.unlock();
        this.ui.victoryTime.innerText = stats.time;
        this.ui.victoryDocs.innerText = stats.docsFound;
        this.ui.victoryRank.innerText = stats.rank;
        this.ui.victoryModal.classList.remove('hidden');

        // Post score and completion telemetry to NOVA platform
        try {
            if (window.parent && window.parent !== window) {
                const elapsedSec = Math.floor((Date.now() - (this.story.startTime || Date.now())) / 1000);
                const score = Math.max(100, 10000 - elapsedSec * 5 + (this.story.collectedDocuments.length || 0) * 500);
                window.parent.postMessage({
                    type: 'NOVA_GAME_SCORE',
                    gameId: 'ward-13',
                    score: score,
                    duration: elapsedSec,
                    verified: true
                }, '*');
            }
        } catch (e) {
            console.warn('[Ward 13] Failed to post score to parent:', e);
        }
    }

    // ------------------------------------------------------------------------
    // SCRIPTED PARANORMAL EVENTS
    // ------------------------------------------------------------------------
    triggerWheelchairEvent() {
        if (this.story.state.wheelchairJumpScareTriggered) return;
        this.story.state.wheelchairJumpScareTriggered = true;

        this.audio.playWheelchairCreak();
        this.audio.playJumpscareStinger();
        this.player.triggerFlicker(2.5);

        // Move wheelchair forward down the hallway by 1.6 meters
        if (this.wheelchairNode) {
            this.wheelchairMoving = true;
            this.wheelchairStartPos = this.wheelchairNode.position.clone();
            this.wheelchairTargetZ = this.wheelchairNode.position.z + 1.8;
        }
    }

    // ------------------------------------------------------------------------
    // UI & INPUT BINDINGS
    // ------------------------------------------------------------------------
    setupUIEvents() {
        // Start Game button
        document.getElementById('start-btn').addEventListener('click', () => {
            this.ui.startScreen.classList.add('hidden');
            this.audio.init();
            this.player.controls.lock();
            this.updateObjectiveUI();
        });

        // Resume from pause
        document.getElementById('resume-btn').addEventListener('click', () => {
            this.ui.pauseModal.classList.add('hidden');
            this.player.controls.lock();
        });

        // Restart game
        document.querySelectorAll('.btn-restart').forEach(btn => {
            btn.addEventListener('click', () => window.location.reload());
        });

        // Pointer Lock state changes
        this.player.controls.addEventListener('lock', () => {
            this.ui.pauseModal.classList.add('hidden');
        });

        // Toggle pause on Escape key
        window.addEventListener('keydown', (e) => {
            if (e.code === 'Escape') {
                if (!this.ui.startScreen.classList.contains('hidden') ||
                    !this.ui.victoryModal.classList.contains('hidden')) {
                    return;
                }

                if (!this.ui.docModal.classList.contains('hidden')) {
                    this.closeDocument();
                } else if (!this.ui.cctvModal.classList.contains('hidden')) {
                    this.closeCCTV();
                } else if (!this.ui.journalModal.classList.contains('hidden')) {
                    this.toggleJournal();
                } else {
                    // Toggle pause menu
                    const isPaused = !this.ui.pauseModal.classList.contains('hidden');
                    if (isPaused) {
                        this.ui.pauseModal.classList.add('hidden');
                        try { this.player.controls.lock(); } catch(err) {}
                    } else {
                        this.ui.pauseModal.classList.remove('hidden');
                        try { this.player.controls.unlock(); } catch(err) {}
                    }
                }
            }
        });

        // Sensitivity slider (applies to pointer lock, drag-look, touch-look, and arrow keys)
        this.ui.sensSlider.addEventListener('input', (e) => {
            const sens = parseFloat(e.target.value);
            this.player.lookSensitivity = sens;
            this.player.controls.pointerSpeed = sens;
        });

        // Audio volume slider
        this.ui.volumeSlider.addEventListener('input', (e) => {
            const vol = parseFloat(e.target.value);
            if (this.audio.masterGainNode) {
                this.audio.masterGainNode.gain.setValueAtTime(vol, this.audio.ctx.currentTime);
            }
        });

        // Close Document modal
        document.getElementById('close-doc-btn').addEventListener('click', () => this.closeDocument());

        // CCTV camera buttons
        document.querySelectorAll('.cctv-cam-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const camId = parseInt(btn.dataset.cam, 10);
                if (!Number.isNaN(camId)) {
                    this.cctv.setCamera(camId);
                    this.audio.playKeycardBeep(true);
                }
            });
        });
        document.getElementById('close-cctv-btn').addEventListener('click', () => this.closeCCTV());

        // Interact (E) & Journal (J / Tab) with modal guards
        window.addEventListener('keydown', (e) => {
            const startOpen = !this.ui.startScreen.classList.contains('hidden');
            const victoryOpen = !this.ui.victoryModal.classList.contains('hidden');
            if (startOpen || victoryOpen) return;

            if (e.code === 'KeyE') {
                if (this.player.isModalOpen()) return;
                const item = this.player.hoveredObject;
                if (item && item.onInteract) {
                    item.onInteract();
                }
            } else if (e.code === 'KeyJ' || e.code === 'Tab') {
                e.preventDefault();
                this.toggleJournal();
            }
        });

        // Mobile touch controls wiring
        const bindHold = (id, prop) => {
            const el = document.getElementById(id);
            if (!el) return;
            const on = (e) => { e.preventDefault(); this.player[prop] = true; };
            const off = (e) => { e.preventDefault(); this.player[prop] = false; };
            el.addEventListener('pointerdown', on);
            el.addEventListener('pointerup', off);
            el.addEventListener('pointercancel', off);
            el.addEventListener('pointerleave', off);
        };
        bindHold('m-fwd', 'moveForward');
        bindHold('m-back', 'moveBackward');
        bindHold('m-left', 'moveLeft');
        bindHold('m-right', 'moveRight');

        const mInteract = document.getElementById('m-interact');
        if (mInteract) {
            mInteract.addEventListener('click', () => {
                const item = this.player.hoveredObject;
                if (item && item.onInteract) item.onInteract();
            });
        }
        const mFlash = document.getElementById('m-flashlight');
        if (mFlash) {
            mFlash.addEventListener('click', () => this.player.toggleFlashlight());
        }
        const mJournal = document.getElementById('m-journal');
        if (mJournal) {
            mJournal.addEventListener('click', () => this.toggleJournal());
        }
        const mPause = document.getElementById('m-pause');
        if (mPause) {
            mPause.addEventListener('click', () => {
                this.player.resetInputs();
                this.ui.pauseModal.classList.remove('hidden');
                try { this.player.controls.unlock(); } catch (err) {}
            });
        }

        document.getElementById('close-journal-btn').addEventListener('click', () => this.toggleJournal());
    }

    toggleJournal() {
        const isHidden = this.ui.journalModal.classList.contains('hidden');
        if (isHidden) {
            this.player.resetInputs();
            this.renderJournal();
            this.ui.journalModal.classList.remove('hidden');
            try { this.player.controls.unlock(); } catch (err) {}
            this.audio.playPaperRustle();
        } else {
            this.ui.journalModal.classList.add('hidden');
            try {
                const p = this.player.controls.lock();
                if (p && typeof p.catch === 'function') p.catch(() => {});
            } catch (err) {}
        }
    }

    renderJournal() {
        this.ui.journalList.innerHTML = '';
        const docs = this.story.collectedDocuments;

        if (docs.length === 0) {
            this.ui.journalList.innerHTML = '<li class="empty-hint">No medical records or files collected yet. Inspect clipboards and desks throughout Ward 13.</li>';
            this.ui.journalView.innerHTML = '<p class="empty-hint">Select a dossier on the left to read its contents.</p>';
            return;
        }

        docs.forEach((doc, idx) => {
            const li = document.createElement('li');
            li.className = 'journal-item';
            li.innerHTML = `<strong>${doc.title}</strong><br><small>${doc.category} - ${doc.date}</small>`;
            li.addEventListener('click', () => {
                this.ui.journalView.innerHTML = `
                    <h3>${doc.title}</h3>
                    <p class="journal-meta">Author: ${doc.author} | Date: ${doc.date}</p>
                    <hr>
                    <div class="journal-text">${doc.content.trim().replace(/\n/g, '<br>')}</div>
                `;
                this.audio.playPaperRustle();
            });
            this.ui.journalList.appendChild(li);

            // Auto select first
            if (idx === 0) {
                li.click();
            }
        });
    }

    interactWheelchairItem() {
        this.triggerWheelchairEvent();
        this.story.inspectWheelchair();
        const item = this.interactiveItems.find(i => i.id === 'wheelchair');
        if (item) item.prompt = 'Rusted Wheelchair [INSPECTED]';
    }

    updateMonologueUI(text) {
        if (this.ui.monologue) {
            this.ui.monologue.style.opacity = '0';
            setTimeout(() => {
                this.ui.monologue.innerHTML = `&ldquo;${text}&rdquo;`;
                this.ui.monologue.style.opacity = '1';
            }, 200);
        }
    }

    updateObjectiveUI(objectiveText, inspectionCount) {
        if (this.ui.objective) {
            this.ui.objective.innerText = objectiveText || this.story.currentObjectiveText;
        }
        if (this.ui.counter) {
            const count = inspectionCount !== undefined ? inspectionCount : this.story.inspectionCount;
            this.ui.counter.innerText = `INSPECTION ${count} / 5`;
        }
    }

    showNotification(text) {
        const notif = document.getElementById('game-notification');
        notif.innerText = text;
        notif.classList.remove('hidden');
        notif.classList.add('show');
        setTimeout(() => {
            notif.classList.remove('show');
            setTimeout(() => notif.classList.add('hidden'), 500);
        }, 3500);
    }

    onWindowResize() {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
    }

    // ------------------------------------------------------------------------
    // MAIN GAME TICK
    // ------------------------------------------------------------------------
    animate() {
        requestAnimationFrame(() => this.animate());

        const delta = Math.min(this.clock.getDelta(), 0.1);

        // 1. Player Update
        this.player.update(delta);

        // 2. Flashlight battery HUD
        this.ui.batteryFill.style.width = this.player.flashlightBattery + '%';
        if (this.player.flashlightBattery < 20) {
            this.ui.batteryFill.style.backgroundColor = '#ff2222';
        }

        // 3. Raycast Interaction Check
        const hovered = this.player.checkInteraction(this.interactiveItems);
        if (hovered) {
            this.ui.prompt.innerText = hovered.prompt;
            this.ui.prompt.classList.remove('hidden');
            this.ui.crosshair.classList.add('interact-active');
        } else {
            this.ui.prompt.classList.add('hidden');
            this.ui.crosshair.classList.remove('interact-active');
        }

        // 4. Check Wheelchair Paranormal Trigger (when player approaches Z <= -13.5)
        if (this.camera.position.z <= -13.5 && !this.story.state.wheelchairJumpScareTriggered) {
            this.triggerWheelchairEvent();
        }

        // Animate wheelchair rolling forward
        if (this.wheelchairMoving && this.wheelchairNode) {
            this.wheelchairNode.position.z += delta * 1.4;
            if (this.wheelchairNode.position.z >= this.wheelchairTargetZ) {
                this.wheelchairMoving = false;
            }
        }

        // 5. Spin Tape Reels
        if (this.isReelsSpinning) {
            if (this.reelLNode) this.reelLNode.rotation.y += delta * 6;
            if (this.reelRNode) this.reelRNode.rotation.y += delta * 6;
        }

        // 6. Check Mirror Crossing Transition (when mirror is active and player steps past Z = -46.0)
        if (this.story.state.mirrorActive && !this.story.state.inMirrorRealm && this.camera.position.z <= -46.0) {
            this.enterMirrorRealm();
        }

        // 7. Atmospheric particles gentle float
        if (this.particleSystem) {
            const positions = this.particleSystem.geometry.attributes.position.array;
            for (let i = 0; i < positions.length; i += 3) {
                positions[i + 1] += Math.sin(this.clock.elapsedTime + i) * 0.002;
            }
            this.particleSystem.geometry.attributes.position.needsUpdate = true;
        }

        // 8. CCTV system render if terminal open
        if (this.cctv.isOpen) {
            this.cctv.render();
        }

        // 9. Render 3D Scene
        this.renderer.render(this.scene, this.camera);
    }
}

// Instantiate game safely regardless of script load timing
if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', () => new Ward13Game());
} else {
    new Ward13Game();
}
