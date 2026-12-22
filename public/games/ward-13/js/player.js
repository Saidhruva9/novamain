import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/PointerLockControls.js';

export class PlayerController {
    constructor(camera, domElement, audio) {
        this.camera = camera;
        this.camera.rotation.order = 'YXZ'; // Prevent gimbal-lock roll/tilt when looking around
        this.domElement = domElement;
        this.audio = audio;

        this.controls = new PointerLockControls(camera, domElement);
        this.lookSensitivity = 1.0;

        // Movement state
        this.moveForward = false;
        this.moveBackward = false;
        this.moveLeft = false;
        this.moveRight = false;
        this.turnLeft = false;
        this.turnRight = false;
        this.turnUp = false;
        this.turnDown = false;
        this.isSprinting = false;

        // Drag look state (for when pointer lock is not active or on touch screens)
        this.isMouseDown = false;
        this.prevMouseX = 0;
        this.prevMouseY = 0;
        this.lookTouchId = null;
        this.prevTouchX = 0;
        this.prevTouchY = 0;

        this.velocity = new THREE.Vector3();
        this.direction = new THREE.Vector3();

        // Speeds
        this.walkSpeed = 3.6;
        this.sprintSpeed = 6.2;
        this.baseEyeHeight = 1.75;

        // Head bob
        this.bobTimer = 0;
        this.bobAmount = 0.045;
        this.stepDistance = 0;
        this.nextStepThreshold = 1.8;

        // Flashlight
        this.flashlightOn = true;
        this.flashlightBattery = 100;
        this.flashlightLight = null;
        this.flashlightTarget = null;
        this.flashlightFlickerTimer = 0;
        this.isFlickering = false;

        // Interactive raycaster
        this.raycaster = new THREE.Raycaster();
        this.centerPoint = new THREE.Vector2(0, 0);
        this.hoveredObject = null;
        this.hoveredPrompt = '';

        // Barriers state (can be unlocked during game)
        this.door13Unlocked = false;
        this.mirrorUnlocked = false;
        this.exitUnlocked = false;

        this.setupFlashlight();
        this.setupEventListeners();
    }

    setupFlashlight() {
        // Bright, cinematic spotlight cone matching reference visual
        this.flashlightLight = new THREE.SpotLight(0xfffaee, 5.0, 32, Math.PI / 4.8, 0.55, 1.2);
        this.flashlightLight.position.set(0.15, -0.1, 0.05);

        this.flashlightTarget = new THREE.Object3D();
        this.flashlightTarget.position.set(0, 0, -6);

        this.camera.add(this.flashlightLight);
        this.camera.add(this.flashlightTarget);
        this.flashlightLight.target = this.flashlightTarget;

        // Player immediate forward fill light (ensures clean view of items in front)
        this.glowLight = new THREE.PointLight(0xf2f8f0, 0.9, 7.5, 1.5);
        this.camera.add(this.glowLight);
    }

    toggleFlashlight() {
        this.flashlightOn = !this.flashlightOn;
        this.flashlightLight.visible = this.flashlightOn;
        this.glowLight.visible = this.flashlightOn;
        if (this.audio) this.audio.playFlashlightClick(this.flashlightOn);
    }

    triggerFlicker(durationSec = 2.0) {
        this.isFlickering = true;
        this.flashlightFlickerTimer = durationSec;
    }

    isModalOpen() {
        const ids = ['pause-modal', 'start-screen', 'document-modal', 'cctv-modal', 'journal-modal', 'victory-modal'];
        return ids.some((id) => {
            const el = document.getElementById(id);
            return el && !el.classList.contains('hidden');
        });
    }

    resetInputs() {
        this.moveForward = false;
        this.moveBackward = false;
        this.moveLeft = false;
        this.moveRight = false;
        this.turnLeft = false;
        this.turnRight = false;
        this.turnUp = false;
        this.turnDown = false;
        this.isSprinting = false;
        this.isMouseDown = false;
        this.velocity.set(0, 0, 0);
    }

    setupEventListeners() {
        const onKeyDown = (event) => {
            if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'Tab'].includes(event.code)) {
                event.preventDefault();
            }
            if (this.isModalOpen()) return;
            switch (event.code) {
                case 'KeyW':
                    this.moveForward = true;
                    break;
                case 'KeyA':
                    this.moveLeft = true;
                    break;
                case 'KeyS':
                    this.moveBackward = true;
                    break;
                case 'KeyD':
                    this.moveRight = true;
                    break;
                case 'ArrowLeft':
                    this.turnLeft = true;
                    break;
                case 'ArrowRight':
                    this.turnRight = true;
                    break;
                case 'ArrowUp':
                    this.moveForward = true;
                    break;
                case 'ArrowDown':
                    this.moveBackward = true;
                    break;
                case 'ShiftLeft':
                case 'ShiftRight':
                    this.isSprinting = true;
                    break;
                case 'KeyF':
                    this.toggleFlashlight();
                    break;
            }
        };

        const onKeyUp = (event) => {
            switch (event.code) {
                case 'KeyW':
                    this.moveForward = false;
                    break;
                case 'KeyA':
                    this.moveLeft = false;
                    break;
                case 'KeyS':
                    this.moveBackward = false;
                    break;
                case 'KeyD':
                    this.moveRight = false;
                    break;
                case 'ArrowLeft':
                    this.turnLeft = false;
                    break;
                case 'ArrowRight':
                    this.turnRight = false;
                    break;
                case 'ArrowUp':
                    this.moveForward = false;
                    break;
                case 'ArrowDown':
                    this.moveBackward = false;
                    break;
                case 'ShiftLeft':
                case 'ShiftRight':
                    this.isSprinting = false;
                    break;
            }
        };

        // Click on canvas to drag-look or lock pointer (only during active play)
        this.domElement.addEventListener('mousedown', (e) => {
            if (this.isModalOpen()) return;
            this.isMouseDown = true;
            this.prevMouseX = e.clientX;
            this.prevMouseY = e.clientY;
            if (!this.controls.isLocked) {
                try {
                    const p = this.controls.lock();
                    if (p && typeof p.catch === 'function') p.catch(() => {});
                } catch(err) {}
            }
        });

        window.addEventListener('mouseup', () => {
            this.isMouseDown = false;
        });

        // Click and drag look support (gimbal-free YXZ order)
        window.addEventListener('mousemove', (e) => {
            if (!this.controls.isLocked && this.isMouseDown && !this.isModalOpen()) {
                const deltaX = e.clientX - this.prevMouseX;
                const deltaY = e.clientY - this.prevMouseY;
                this.prevMouseX = e.clientX;
                this.prevMouseY = e.clientY;

                const s = 0.0035 * this.lookSensitivity;
                this.camera.rotation.order = 'YXZ';
                this.camera.rotation.y -= deltaX * s;
                this.camera.rotation.x = Math.max(-Math.PI / 2.4, Math.min(Math.PI / 2.4, this.camera.rotation.x - deltaY * s));
                this.camera.rotation.z = 0;
            }
        });

        // Touch drag-to-look support for mobile / tablet
        this.domElement.addEventListener('touchstart', (e) => {
            if (this.isModalOpen() || this.lookTouchId !== null) return;
            const t = e.changedTouches[0];
            if (!t) return;
            this.lookTouchId = t.identifier;
            this.prevTouchX = t.clientX;
            this.prevTouchY = t.clientY;
        }, { passive: true });

        this.domElement.addEventListener('touchmove', (e) => {
            if (this.lookTouchId === null || this.isModalOpen()) return;
            for (const t of e.changedTouches) {
                if (t.identifier === this.lookTouchId) {
                    const dx = t.clientX - this.prevTouchX;
                    const dy = t.clientY - this.prevTouchY;
                    this.prevTouchX = t.clientX;
                    this.prevTouchY = t.clientY;
                    const s = 0.0045 * this.lookSensitivity;
                    this.camera.rotation.order = 'YXZ';
                    this.camera.rotation.y -= dx * s;
                    this.camera.rotation.x = Math.max(-Math.PI / 2.4, Math.min(Math.PI / 2.4, this.camera.rotation.x - dy * s));
                    this.camera.rotation.z = 0;
                    break;
                }
            }
        }, { passive: true });

        const endTouch = (e) => {
            for (const t of e.changedTouches) {
                if (t.identifier === this.lookTouchId) {
                    this.lookTouchId = null;
                    break;
                }
            }
        };
        this.domElement.addEventListener('touchend', endTouch, { passive: true });
        this.domElement.addEventListener('touchcancel', endTouch, { passive: true });

        window.addEventListener('blur', () => this.resetInputs());
        window.addEventListener('keydown', onKeyDown);
        window.addEventListener('keyup', onKeyUp);
    }

    // ------------------------------------------------------------------------
    // COLLISION & BOUNDARY SYSTEM
    // ------------------------------------------------------------------------
    isPointInBounds(pos) {
        const x = pos.x;
        const z = pos.z;

        // 1. Check solid obstacles first
        const obstacles = [
            // Reception Desk
            { minX: -6.2, maxX: -3.8, minZ: -0.6, maxZ: 1.0 },
            // Rusted Wheelchair in corridor
            { minX: 0.1, maxX: 1.5, minZ: -16.0, maxZ: -14.2 },
            // Patient Bed 01
            { minX: -5.4, maxX: -4.1, minZ: -9.2, maxZ: -6.8 },
            // Patient Bed 02
            { minX: 4.1, maxX: 5.4, minZ: -9.2, maxZ: -6.8 },
            // Patient Bed 03
            { minX: -5.4, maxX: -4.1, minZ: -17.2, maxZ: -14.8 },
            // Records Patient Bed
            { minX: 4.3, maxX: 5.6, minZ: -25.2, maxZ: -22.8 },
            // Security monitoring console
            { minX: -6.3, maxX: -3.6, minZ: -32.6, maxZ: -31.4 },
            // Room 13 desk
            { minX: -3.4, maxX: -1.7, minZ: -41.3, maxZ: -40.0 },
            // Room 13 patient bed
            { minX: 0.6, maxX: 3.0, minZ: -41.2, maxZ: -39.8 },
            // Room 13 tape recorder trolley
            { minX: 2.2, maxX: 3.2, minZ: -42.4, maxZ: -41.6 },
            // Reflected bed in mirror realm
            { minX: 0.6, maxX: 3.0, minZ: -52.2, maxZ: -50.8 }
        ];

        // Conditional doors & barriers
        if (!this.door13Unlocked) {
            // Door to Room 13 barrier
            obstacles.push({ minX: -2.2, maxX: 2.2, minZ: -36.4, maxZ: -35.6 });
        }
        if (!this.mirrorUnlocked) {
            // Cracked mirror physical barrier
            obstacles.push({ minX: -1.8, maxX: 1.8, minZ: -46.3, maxZ: -45.7 });
        }
        if (!this.exitUnlocked) {
            // Exit door in the mirror barrier
            obstacles.push({ minX: -2.2, maxX: 2.2, minZ: -56.4, maxZ: -55.6 });
        }
        // Front entrance sealed exit barrier
        obstacles.push({ minX: -2.5, maxX: 2.5, minZ: 3.6, maxZ: 5.0 });

        for (const obs of obstacles) {
            const pad = 0.4; // player collision radius
            if (x >= obs.minX - pad && x <= obs.maxX + pad &&
                z >= obs.minZ - pad && z <= obs.maxZ + pad) {
                return false; // Hit solid obstacle
            }
        }

        // 2. Walkable Rooms & Corridors (continuous overlap — zero invisible doorway snags)
        // Zone A: Front Entrance & Reception (Z: [-5.2, 3.6])
        if (z >= -5.2 && z <= 3.6 && x >= -6.8 && x <= 6.8) {
            return true;
        }

        // Zone B: Central Hallway & Side Wards (Z: [-36.2, -4.5])
        if (z >= -36.2 && z <= -4.5) {
            // Generous central corridor connecting every room
            if (x >= -2.9 && x <= 2.9) return true;

            // Ward B bay (Z: [-12.0, -4.5])
            if (z >= -12.0 && z <= -4.5 && x >= -6.8 && x <= 6.8) return true;

            // Ward C bay (Z: [-20.0, -12.0])
            if (z >= -20.0 && z <= -12.0 && x >= -6.8 && x <= 6.8) return true;

            // Records bay (Z: [-28.0, -20.0])
            if (z >= -28.0 && z <= -20.0 && x >= -6.8 && x <= 6.8) return true;

            // Security bay (Z: [-36.2, -28.0])
            if (z >= -36.2 && z <= -28.0 && x >= -6.8 && x <= 6.8) return true;

            return false;
        }

        // Zone C: Room 13 Observation Chamber (Z: [-46.2, -35.8])
        if (z >= -46.2 && z <= -35.8 && x >= -4.2 && x <= 4.2) {
            return true;
        }

        // Zone D: Reflected Mirror Realm (Z: [-56.4, -45.8])
        if (z >= -56.4 && z <= -45.8 && x >= -4.2 && x <= 4.2) {
            return true;
        }

        return false;
    }

    update(delta) {
        // Freeze movement and camera rotation while any modal/pause/start screen is open
        if (this.isModalOpen()) {
            this.velocity.set(0, 0, 0);
            return;
        }

        // Keyboard turn (Arrow keys, gimbal-free YXZ order)
        this.camera.rotation.order = 'YXZ';
        const turnSpeed = 2.2 * this.lookSensitivity;
        if (this.turnLeft) this.camera.rotation.y += delta * turnSpeed;
        if (this.turnRight) this.camera.rotation.y -= delta * turnSpeed;
        if (this.turnUp) this.camera.rotation.x = Math.min(Math.PI / 2.4, this.camera.rotation.x + delta * 1.5 * this.lookSensitivity);
        if (this.turnDown) this.camera.rotation.x = Math.max(-Math.PI / 2.4, this.camera.rotation.x - delta * 1.5 * this.lookSensitivity);
        this.camera.rotation.z = 0;

        // Flashlight battery & flicker
        if (this.flashlightOn && this.flashlightBattery > 0) {
            this.flashlightBattery = Math.max(0, this.flashlightBattery - delta * 0.05);
        }

        if (this.isFlickering) {
            this.flashlightFlickerTimer -= delta;
            if (this.flashlightFlickerTimer <= 0) {
                this.isFlickering = false;
                this.flashlightLight.intensity = 2.8;
            } else {
                this.flashlightLight.intensity = Math.random() > 0.4 ? 2.8 : 0.3 + Math.random() * 0.5;
            }
        }

        // Movement dampening
        this.velocity.x -= this.velocity.x * 10.0 * delta;
        this.velocity.z -= this.velocity.z * 10.0 * delta;

        this.direction.z = Number(this.moveForward) - Number(this.moveBackward);
        this.direction.x = Number(this.moveRight) - Number(this.moveLeft);
        if (this.direction.lengthSq() > 0) this.direction.normalize();

        const currentSpeed = this.isSprinting ? this.sprintSpeed : this.walkSpeed;

        if (this.moveForward || this.moveBackward) {
            this.velocity.z -= this.direction.z * currentSpeed * 10.0 * delta;
        }
        if (this.moveLeft || this.moveRight) {
            this.velocity.x -= this.direction.x * currentSpeed * 10.0 * delta;
        }

        // Calculate proposed move along X and Z separately for smooth sliding along walls
        const forwardVector = new THREE.Vector3();
        this.camera.getWorldDirection(forwardVector);
        forwardVector.y = 0;
        forwardVector.normalize();

        const rightVector = new THREE.Vector3();
        rightVector.crossVectors(forwardVector, new THREE.Vector3(0, 1, 0)).normalize();

        const moveDelta = new THREE.Vector3();
        moveDelta.addScaledVector(rightVector, -this.velocity.x * delta);
        moveDelta.addScaledVector(forwardVector, -this.velocity.z * delta);

        const currentPos = this.camera.position.clone();
        
        // Test X motion
        const testPosX = currentPos.clone().add(new THREE.Vector3(moveDelta.x, 0, 0));
        if (this.isPointInBounds(testPosX)) {
            this.camera.position.x = testPosX.x;
        }

        // Test Z motion
        const testPosZ = currentPos.clone().add(new THREE.Vector3(0, 0, moveDelta.z));
        if (this.isPointInBounds(testPosZ)) {
            this.camera.position.z = testPosZ.z;
        }

        // Head bobbing & footsteps
        const speed = Math.sqrt(this.velocity.x * this.velocity.x + this.velocity.z * this.velocity.z);
        if (speed > 0.2) {
            const bobFreq = this.isSprinting ? 12 : 8;
            this.bobTimer += delta * bobFreq;
            this.camera.position.y = this.baseEyeHeight + Math.sin(this.bobTimer) * this.bobAmount;

            this.stepDistance += delta * speed;
            if (this.stepDistance >= (this.isSprinting ? 1.4 : 1.9)) {
                this.stepDistance = 0;
                if (this.audio) this.audio.playFootstep(this.isSprinting);
            }
        } else {
            this.camera.position.y = THREE.MathUtils.lerp(this.camera.position.y, this.baseEyeHeight, delta * 6);
        }
    }

    // ------------------------------------------------------------------------
    // RAYCASTING INTERACTION
    // ------------------------------------------------------------------------
    checkInteraction(interactiveItems) {
        // If modal open, do not interact
        const pauseOpen = !document.getElementById('pause-modal').classList.contains('hidden');
        const startOpen = !document.getElementById('start-screen').classList.contains('hidden');
        const docOpen = !document.getElementById('document-modal').classList.contains('hidden');
        const cctvOpen = !document.getElementById('cctv-modal').classList.contains('hidden');
        const journalOpen = !document.getElementById('journal-modal').classList.contains('hidden');
        const victoryOpen = !document.getElementById('victory-modal').classList.contains('hidden');

        if (pauseOpen || startOpen || docOpen || cctvOpen || journalOpen || victoryOpen) {
            this.hoveredObject = null;
            this.hoveredPrompt = '';
            return null;
        }

        this.raycaster.setFromCamera(this.centerPoint, this.camera);
        const playerPos = this.camera.position;

        let closest = null;
        let minDistance = 2.8; // interaction distance in meters

        for (const item of interactiveItems) {
            if (!item.enabled) continue;
            const dist = playerPos.distanceTo(item.position);
            if (dist < minDistance) {
                // Raycast check or cone check
                const toItem = item.position.clone().sub(playerPos).normalize();
                const camDir = new THREE.Vector3();
                this.camera.getWorldDirection(camDir);
                const dot = camDir.dot(toItem);
                
                // If player is looking roughly towards the item (within ~40 degree cone)
                if (dot > 0.72) {
                    minDistance = dist;
                    closest = item;
                }
            }
        }

        this.hoveredObject = closest;
        this.hoveredPrompt = closest ? closest.prompt : '';
        return closest;
    }
}
