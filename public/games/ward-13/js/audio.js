// ============================================================================
// WARD 13: THE ECHO IN THE MIRROR - Procedural Web Audio Engine
// Generates atmospheric horror drones, stingers, tape effects, and Foley
// ============================================================================

export class HorrorAudioEngine {
    constructor() {
        this.ctx = null;
        this.isMuted = false;
        this.masterVolume = 0.8;
        this.ambientGain = null;
        this.sfxGain = null;
        this.voiceGain = null;
        
        // Active looping nodes
        this.ambientNodes = [];
        this.heartbeatTimer = null;
        this.heartbeatBpm = 0;
        this.mirrorDroneNode = null;
        this.mirrorDroneGain = null;
        this.tapeMotorNode = null;
        this.tapeMotorGain = null;
        this.initialized = false;
    }

    init() {
        if (this.initialized && this.ctx) {
            if (this.ctx.state === 'suspended') {
                this.ctx.resume();
            }
            return;
        }

        const AudioContext = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AudioContext();

        // Master Bus
        this.masterGainNode = this.ctx.createGain();
        this.masterGainNode.gain.setValueAtTime(this.masterVolume, this.ctx.currentTime);
        this.masterGainNode.connect(this.ctx.destination);

        // Sub Busses
        this.ambientGain = this.ctx.createGain();
        this.ambientGain.gain.setValueAtTime(0.5, this.ctx.currentTime);
        this.ambientGain.connect(this.masterGainNode);

        this.sfxGain = this.ctx.createGain();
        this.sfxGain.gain.setValueAtTime(0.8, this.ctx.currentTime);
        this.sfxGain.connect(this.masterGainNode);

        this.voiceGain = this.ctx.createGain();
        this.voiceGain.gain.setValueAtTime(1.0, this.ctx.currentTime);
        this.voiceGain.connect(this.masterGainNode);

        this.initialized = true;
        this.startAmbient();
        this.startRandomHospitalAmbience();
    }

    // ------------------------------------------------------------------------
    // AMBIENT ENGINE
    // ------------------------------------------------------------------------
    startAmbient() {
        if (!this.ctx) return;

        // 1. Sub-bass atmospheric drone (55Hz + 58Hz binaural detune)
        const osc1 = this.ctx.createOscillator();
        const osc2 = this.ctx.createOscillator();
        osc1.type = 'sawtooth';
        osc2.type = 'sine';
        osc1.frequency.setValueAtTime(55, this.ctx.currentTime);
        osc2.frequency.setValueAtTime(58.5, this.ctx.currentTime);

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(110, this.ctx.currentTime);
        filter.Q.setValueAtTime(4.0, this.ctx.currentTime);

        // LFO to slowly sweep the ambient filter
        const lfo = this.ctx.createOscillator();
        lfo.type = 'sine';
        lfo.frequency.setValueAtTime(0.08, this.ctx.currentTime);
        const lfoGain = this.ctx.createGain();
        lfoGain.gain.setValueAtTime(40, this.ctx.currentTime);
        lfo.connect(lfoGain);
        lfoGain.connect(filter.frequency);

        const droneGain = this.ctx.createGain();
        droneGain.gain.setValueAtTime(0.35, this.ctx.currentTime);

        osc1.connect(filter);
        osc2.connect(filter);
        filter.connect(droneGain);
        droneGain.connect(this.ambientGain);

        osc1.start();
        osc2.start();
        lfo.start();
        this.ambientNodes.push(osc1, osc2, lfo, droneGain);

        // 2. Fluorescent Ballast Hum (120Hz + harmonics with intermittent micro-glitch)
        const humOsc = this.ctx.createOscillator();
        humOsc.type = 'triangle';
        humOsc.frequency.setValueAtTime(120, this.ctx.currentTime);

        const humFilter = this.ctx.createBiquadFilter();
        humFilter.type = 'bandpass';
        humFilter.frequency.setValueAtTime(360, this.ctx.currentTime);
        humFilter.Q.setValueAtTime(2.0, this.ctx.currentTime);

        const humGain = this.ctx.createGain();
        humGain.gain.setValueAtTime(0.05, this.ctx.currentTime);

        humOsc.connect(humFilter);
        humFilter.connect(humGain);
        humGain.connect(this.ambientGain);
        humOsc.start();
        this.ambientNodes.push(humOsc, humGain);

        // 3. Air duct rumble (filtered noise)
        const bufferSize = this.ctx.sampleRate * 2;
        const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const output = noiseBuffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            output[i] = Math.random() * 2 - 1;
        }

        const whiteNoise = this.ctx.createBufferSource();
        whiteNoise.buffer = noiseBuffer;
        whiteNoise.loop = true;

        const noiseFilter = this.ctx.createBiquadFilter();
        noiseFilter.type = 'bandpass';
        noiseFilter.frequency.setValueAtTime(180, this.ctx.currentTime);
        noiseFilter.Q.setValueAtTime(1.5, this.ctx.currentTime);

        const noiseGain = this.ctx.createGain();
        noiseGain.gain.setValueAtTime(0.06, this.ctx.currentTime);

        whiteNoise.connect(noiseFilter);
        noiseFilter.connect(noiseGain);
        noiseGain.connect(this.ambientGain);
        whiteNoise.start();
        this.ambientNodes.push(whiteNoise, noiseGain);
    }

    startRandomHospitalAmbience() {
        const scheduleNext = () => {
            const delay = 6000 + Math.random() * 12000;
            setTimeout(() => {
                if (!this.initialized || !this.ctx) return;
                const r = Math.random();
                if (r < 0.35) {
                    this.playDistantClang();
                } else if (r < 0.7) {
                    this.playWaterDrip();
                } else {
                    this.playDistantCreak();
                }
                scheduleNext();
            }, delay);
        };
        scheduleNext();
    }

    // ------------------------------------------------------------------------
    // FOLEY & SFX
    // ------------------------------------------------------------------------
    playFootstep(isSprint = false) {
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        const pitchVariation = 0.9 + Math.random() * 0.2;

        // Heel thump
        const osc = this.ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(120 * pitchVariation, now);
        osc.frequency.exponentialRampToValueAtTime(30, now + 0.12);

        const oscGain = this.ctx.createGain();
        oscGain.gain.setValueAtTime(isSprint ? 0.3 : 0.18, now);
        oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

        // Tile scuff (noise)
        const bufferSize = this.ctx.sampleRate * 0.08;
        const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = noiseBuffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.3));
        }

        const noise = this.ctx.createBufferSource();
        noise.buffer = noiseBuffer;

        const noiseFilter = this.ctx.createBiquadFilter();
        noiseFilter.type = 'bandpass';
        noiseFilter.frequency.setValueAtTime(1400 * pitchVariation, now);
        noiseFilter.Q.setValueAtTime(3.0, now);

        const noiseGain = this.ctx.createGain();
        noiseGain.gain.setValueAtTime(isSprint ? 0.15 : 0.08, now);
        noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

        osc.connect(oscGain);
        oscGain.connect(this.sfxGain);

        noise.connect(noiseFilter);
        noiseFilter.connect(noiseGain);
        noiseGain.connect(this.sfxGain);

        osc.start(now);
        osc.stop(now + 0.13);
        noise.start(now);
        noise.stop(now + 0.09);
    }

    playFlashlightClick(turnOn = true) {
        if (!this.ctx) return;
        const now = this.ctx.currentTime;

        const osc = this.ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(turnOn ? 1800 : 1200, now);
        osc.frequency.exponentialRampToValueAtTime(200, now + 0.03);

        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.3, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);

        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(now);
        osc.stop(now + 0.04);
    }

    playPaperRustle() {
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        const dur = 0.35;
        const bufferSize = this.ctx.sampleRate * dur;
        const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = noiseBuffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            const env = Math.sin((i / bufferSize) * Math.PI);
            data[i] = (Math.random() * 2 - 1) * env;
        }

        const noise = this.ctx.createBufferSource();
        noise.buffer = noiseBuffer;

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(2200, now);
        filter.Q.setValueAtTime(1.8, now);

        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(this.sfxGain);
        noise.start(now);
        noise.stop(now + dur);
    }

    playBreakerThrow() {
        if (!this.ctx) return;
        const now = this.ctx.currentTime;

        // 1. Heavy iron lever CLANK
        const clank = this.ctx.createOscillator();
        clank.type = 'sawtooth';
        clank.frequency.setValueAtTime(180, now);
        clank.frequency.exponentialRampToValueAtTime(35, now + 0.25);

        const clankGain = this.ctx.createGain();
        clankGain.gain.setValueAtTime(0.6, now);
        clankGain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

        clank.connect(clankGain);
        clankGain.connect(this.sfxGain);
        clank.start(now);
        clank.stop(now + 0.3);

        // 2. High voltage electrical arc spark
        setTimeout(() => {
            if (!this.ctx) return;
            const sparkTime = this.ctx.currentTime;
            const dur = 0.55;
            const bufferSize = this.ctx.sampleRate * dur;
            const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
            const data = buffer.getChannelData(0);
            for (let i = 0; i < bufferSize; i++) {
                const buzz = Math.sin(i * 0.05) > 0 ? 1 : -1;
                data[i] = (Math.random() * 2 - 1) * 0.7 + buzz * 0.3;
            }

            const spark = this.ctx.createBufferSource();
            spark.buffer = buffer;

            const filter = this.ctx.createBiquadFilter();
            filter.type = 'highpass';
            filter.frequency.setValueAtTime(800, sparkTime);

            const gain = this.ctx.createGain();
            gain.gain.setValueAtTime(0.4, sparkTime);
            gain.gain.exponentialRampToValueAtTime(0.001, sparkTime + dur);

            spark.connect(filter);
            filter.connect(gain);
            gain.connect(this.sfxGain);
            spark.start(sparkTime);
            spark.stop(sparkTime + dur);

            // 3. Power spool up whine
            const powerWhine = this.ctx.createOscillator();
            powerWhine.type = 'sine';
            powerWhine.frequency.setValueAtTime(100, sparkTime + 0.1);
            powerWhine.frequency.exponentialRampToValueAtTime(880, sparkTime + 1.2);

            const whineGain = this.ctx.createGain();
            whineGain.gain.setValueAtTime(0.001, sparkTime + 0.1);
            whineGain.gain.linearRampToValueAtTime(0.2, sparkTime + 0.6);
            whineGain.gain.exponentialRampToValueAtTime(0.001, sparkTime + 1.5);

            powerWhine.connect(whineGain);
            whineGain.connect(this.sfxGain);
            powerWhine.start(sparkTime + 0.1);
            powerWhine.stop(sparkTime + 1.6);
        }, 80);
    }

    playWheelchairCreak() {
        if (!this.ctx) return;
        const now = this.ctx.currentTime;

        // Rusted bearing screech
        const osc = this.ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(650, now);
        osc.frequency.linearRampToValueAtTime(920, now + 0.4);
        osc.frequency.linearRampToValueAtTime(510, now + 0.9);

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(1200, now);
        filter.Q.setValueAtTime(6.0, now);

        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.35, now + 0.2);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 1.1);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.sfxGain);

        osc.start(now);
        osc.stop(now + 1.2);
    }

    playJumpscareStinger() {
        if (!this.ctx) return;
        const now = this.ctx.currentTime;

        // 1. Terrifying tritone discord cluster (C, F#, B, Eb)
        const freqs = [130.81, 185.00, 246.94, 311.13, 622.25, 830.61];
        freqs.forEach(freq => {
            const osc = this.ctx.createOscillator();
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(freq, now);
            osc.frequency.linearRampToValueAtTime(freq * 1.05, now + 1.5);

            const gain = this.ctx.createGain();
            gain.gain.setValueAtTime(0.2, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 2.2);

            osc.connect(gain);
            gain.connect(this.sfxGain);
            osc.start(now);
            osc.stop(now + 2.3);
        });

        // 2. Heavy Sub-drop impact boom
        const boom = this.ctx.createOscillator();
        boom.type = 'sine';
        boom.frequency.setValueAtTime(110, now);
        boom.frequency.exponentialRampToValueAtTime(25, now + 1.2);

        const boomGain = this.ctx.createGain();
        boomGain.gain.setValueAtTime(0.8, now);
        boomGain.gain.exponentialRampToValueAtTime(0.001, now + 1.4);

        boom.connect(boomGain);
        boomGain.connect(this.sfxGain);
        boom.start(now);
        boom.stop(now + 1.5);
    }

    playDoorOpen() {
        if (!this.ctx) return;
        const now = this.ctx.currentTime;

        // Latch release
        const click = this.ctx.createOscillator();
        click.type = 'square';
        click.frequency.setValueAtTime(450, now);
        click.frequency.exponentialRampToValueAtTime(80, now + 0.08);

        const clickGain = this.ctx.createGain();
        clickGain.gain.setValueAtTime(0.3, now);
        clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

        click.connect(clickGain);
        clickGain.connect(this.sfxGain);
        click.start(now);
        click.stop(now + 0.1);

        // Deep heavy door hinge groan
        const groan = this.ctx.createOscillator();
        groan.type = 'sawtooth';
        groan.frequency.setValueAtTime(140, now + 0.05);
        groan.frequency.linearRampToValueAtTime(190, now + 0.5);
        groan.frequency.linearRampToValueAtTime(110, now + 1.2);

        const groanFilter = this.ctx.createBiquadFilter();
        groanFilter.type = 'lowpass';
        groanFilter.frequency.setValueAtTime(400, now + 0.05);

        const groanGain = this.ctx.createGain();
        groanGain.gain.setValueAtTime(0.001, now + 0.05);
        groanGain.gain.linearRampToValueAtTime(0.35, now + 0.3);
        groanGain.gain.exponentialRampToValueAtTime(0.001, now + 1.3);

        groan.connect(groanFilter);
        groanFilter.connect(groanGain);
        groanGain.connect(this.sfxGain);
        groan.start(now + 0.05);
        groan.stop(now + 1.35);
    }

    playKeycardBeep(granted = true) {
        if (!this.ctx) return;
        const now = this.ctx.currentTime;

        if (granted) {
            [880, 1320].forEach((freq, idx) => {
                const osc = this.ctx.createOscillator();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(freq, now + idx * 0.12);
                const gain = this.ctx.createGain();
                gain.gain.setValueAtTime(0.25, now + idx * 0.12);
                gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.12 + 0.1);
                osc.connect(gain);
                gain.connect(this.sfxGain);
                osc.start(now + idx * 0.12);
                osc.stop(now + idx * 0.12 + 0.12);
            });
        } else {
            [220, 220].forEach((freq, idx) => {
                const osc = this.ctx.createOscillator();
                osc.type = 'square';
                osc.frequency.setValueAtTime(freq, now + idx * 0.15);
                const gain = this.ctx.createGain();
                gain.gain.setValueAtTime(0.2, now + idx * 0.15);
                gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.15 + 0.1);
                osc.connect(gain);
                gain.connect(this.sfxGain);
                osc.start(now + idx * 0.15);
                osc.stop(now + idx * 0.15 + 0.12);
            });
        }
    }

    // ------------------------------------------------------------------------
    // HEARTBEAT SYSTEM
    // ------------------------------------------------------------------------
    setHeartbeatRate(bpm) {
        if (this.heartbeatTimer) {
            clearInterval(this.heartbeatTimer);
            this.heartbeatTimer = null;
        }
        this.heartbeatBpm = bpm;
        if (bpm <= 0 || !this.ctx) return;

        const intervalMs = (60 / bpm) * 1000;
        const triggerThump = () => {
            if (!this.ctx) return;
            const now = this.ctx.currentTime;
            
            // Lub
            const o1 = this.ctx.createOscillator();
            o1.type = 'sine';
            o1.frequency.setValueAtTime(65, now);
            o1.frequency.exponentialRampToValueAtTime(32, now + 0.12);
            const g1 = this.ctx.createGain();
            g1.gain.setValueAtTime(0.35, now);
            g1.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
            o1.connect(g1);
            g1.connect(this.sfxGain);
            o1.start(now);
            o1.stop(now + 0.13);

            // Dub (slightly quieter and delayed)
            const o2 = this.ctx.createOscillator();
            o2.type = 'sine';
            o2.frequency.setValueAtTime(55, now + 0.18);
            o2.frequency.exponentialRampToValueAtTime(28, now + 0.3);
            const g2 = this.ctx.createGain();
            g2.gain.setValueAtTime(0.25, now + 0.18);
            g2.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
            o2.connect(g2);
            g2.connect(this.sfxGain);
            o2.start(now + 0.18);
            o2.stop(now + 0.31);
        };

        triggerThump();
        this.heartbeatTimer = setInterval(triggerThump, intervalMs);
    }

    // ------------------------------------------------------------------------
    // TAPE RECORDER MOTOR & VOICELOG
    // ------------------------------------------------------------------------
    startTapeMotor() {
        if (!this.ctx) return;
        const now = this.ctx.currentTime;

        // Mechanical relay click
        const click = this.ctx.createOscillator();
        click.type = 'square';
        click.frequency.setValueAtTime(800, now);
        click.frequency.exponentialRampToValueAtTime(100, now + 0.05);
        const clickGain = this.ctx.createGain();
        clickGain.gain.setValueAtTime(0.4, now);
        clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
        click.connect(clickGain);
        clickGain.connect(this.sfxGain);
        click.start(now);
        click.stop(now + 0.07);

        // Constant motor whirl & tape hiss
        const motorOsc = this.ctx.createOscillator();
        motorOsc.type = 'triangle';
        motorOsc.frequency.setValueAtTime(420, now);

        const motorFilter = this.ctx.createBiquadFilter();
        motorFilter.type = 'bandpass';
        motorFilter.frequency.setValueAtTime(420, now);
        motorFilter.Q.setValueAtTime(5.0, now);

        this.tapeMotorGain = this.ctx.createGain();
        this.tapeMotorGain.gain.setValueAtTime(0.06, now);

        motorOsc.connect(motorFilter);
        motorFilter.connect(this.tapeMotorGain);
        this.tapeMotorGain.connect(this.sfxGain);
        motorOsc.start(now);

        this.tapeMotorNode = motorOsc;
    }

    stopTapeMotor() {
        if (this.tapeMotorNode && this.ctx) {
            const now = this.ctx.currentTime;
            this.tapeMotorGain.gain.linearRampToValueAtTime(0.001, now + 0.2);
            setTimeout(() => {
                try {
                    this.tapeMotorNode.stop();
                    this.tapeMotorNode.disconnect();
                    this.tapeMotorNode = null;
                } catch(e) {}
            }, 250);
        }
    }

    // Synthesized chilling Dr. Vance Voice Log via Web Speech + Bandpass Telephone processing
    playDoctorTapeLog(onComplete) {
        this.startTapeMotor();

        const logPhrases = [
            "Log entry... November 24th.",
            "If you are hearing this tape, the emergency breaker has been engaged.",
            "Listen carefully. The mirror in Room 13... it is not an ordinary observation glass.",
            "Patient 404 was right all along.",
            "When the electrical grid hums at sixty hertz, the glass ceases to be a boundary.",
            "It is a doorway to the reflected ward.",
            "The front exit is permanently sealed by the lockdown system.",
            "Your only path to escape... is through the glass.",
            "Walk directly into the mirror. Do not hesitate."
        ];

        let index = 0;
        const playNext = () => {
            if (index >= logPhrases.length) {
                setTimeout(() => {
                    this.stopTapeMotor();
                    if (onComplete) onComplete();
                }, 1000);
                return;
            }

            const text = logPhrases[index++];
            if ('speechSynthesis' in window) {
                const utter = new SpeechSynthesisUtterance(text);
                utter.rate = 0.85;
                utter.pitch = 0.65;
                utter.volume = 1.0;
                
                // Select an English voice if available
                const voices = window.speechSynthesis.getVoices();
                const engVoice = voices.find(v => v.lang.startsWith('en') && v.name.toLowerCase().includes('male')) ||
                                 voices.find(v => v.lang.startsWith('en'));
                if (engVoice) utter.voice = engVoice;

                utter.onend = () => {
                    setTimeout(playNext, 600);
                };
                utter.onerror = () => {
                    setTimeout(playNext, 600);
                };
                window.speechSynthesis.speak(utter);
            } else {
                // Fallback procedural clicks if speech not supported
                this.playPaperRustle();
                setTimeout(playNext, 1800);
            }
        };

        setTimeout(playNext, 800);
    }

    // ------------------------------------------------------------------------
    // MIRROR PORTAL & REALITY WARP
    // ------------------------------------------------------------------------
    startMirrorHum() {
        if (!this.ctx || this.mirrorDroneNode) return;
        const now = this.ctx.currentTime;

        const osc = this.ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(432, now); // Crystalline harmonic

        // Vibrato LFO
        const lfo = this.ctx.createOscillator();
        lfo.type = 'sine';
        lfo.frequency.setValueAtTime(4.5, now);
        const lfoGain = this.ctx.createGain();
        lfoGain.gain.setValueAtTime(12, now);
        lfo.connect(lfoGain);
        lfoGain.connect(osc.frequency);

        this.mirrorDroneGain = this.ctx.createGain();
        this.mirrorDroneGain.gain.setValueAtTime(0.001, now);
        this.mirrorDroneGain.linearRampToValueAtTime(0.18, now + 2.0);

        osc.connect(this.mirrorDroneGain);
        this.mirrorDroneGain.connect(this.ambientGain);

        osc.start(now);
        lfo.start(now);
        this.mirrorDroneNode = { osc, lfo };
    }

    playRealityWarp() {
        if (!this.ctx) return;
        const now = this.ctx.currentTime;

        // Giant cosmic whoosh + dimensional shatter
        const dur = 2.5;
        const bufferSize = this.ctx.sampleRate * dur;
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = (Math.random() * 2 - 1);
        }

        const noise = this.ctx.createBufferSource();
        noise.buffer = buffer;

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(300, now);
        filter.frequency.exponentialRampToValueAtTime(4000, now + 1.2);
        filter.frequency.exponentialRampToValueAtTime(150, now + dur);
        filter.Q.setValueAtTime(5.0, now);

        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.7, now + 1.0);
        gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(this.sfxGain);
        noise.start(now);
        noise.stop(now + dur);

        // Glass bell resonance
        [528, 852, 963, 1174].forEach(f => {
            const bell = this.ctx.createOscillator();
            bell.type = 'sine';
            bell.frequency.setValueAtTime(f, now + 1.0);
            const bGain = this.ctx.createGain();
            bGain.gain.setValueAtTime(0.3, now + 1.0);
            bGain.gain.exponentialRampToValueAtTime(0.001, now + 3.0);
            bell.connect(bGain);
            bGain.connect(this.sfxGain);
            bell.start(now + 1.0);
            bell.stop(now + 3.1);
        });
    }

    // ------------------------------------------------------------------------
    // RANDOM BACKGROUND DISTANT HOSPITAL SOUNDS
    // ------------------------------------------------------------------------
    playDistantClang() {
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(260 + Math.random() * 80, now);
        osc.frequency.exponentialRampToValueAtTime(40, now + 0.4);

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(600, now);

        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.12, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.7);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.ambientGain);
        osc.start(now);
        osc.stop(now + 0.75);
    }

    playWaterDrip() {
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        osc.type = 'sine';
        const startFreq = 1600 + Math.random() * 400;
        osc.frequency.setValueAtTime(startFreq, now);
        osc.frequency.exponentialRampToValueAtTime(startFreq * 1.5, now + 0.05);

        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.15, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

        osc.connect(gain);
        gain.connect(this.ambientGain);
        osc.start(now);
        osc.stop(now + 0.09);
    }

    playDistantCreak() {
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(140 + Math.random() * 50, now);
        osc.frequency.linearRampToValueAtTime(210, now + 0.6);

        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.08, now + 0.2);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.8);

        osc.connect(gain);
        gain.connect(this.ambientGain);
        osc.start(now);
        osc.stop(now + 0.85);
    }
}
