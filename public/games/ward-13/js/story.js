// ============================================================================
// WARD 13: STORY, LORE, INSPECTION SYSTEM & MONOLOGUE MANAGER
// Faithful to the St. Dymphna Hospital Night Shift aesthetic
// ============================================================================

export const DOCUMENTS = {
    clipboard: {
        id: 'clipboard',
        title: 'NIGHT SHIFT INSPECTION LOG',
        author: 'Dr. Arthur Vance, Senior Facility Director',
        date: 'November 23, 1984 - 02:40 HRS',
        category: 'Inspection Report',
        content: `
[FACILITY ACCESS LOG // ST. DYMPHNA HOSPITAL - WARD 13]

STATUS: EMERGENCY CONTAINMENT LOCKDOWN ACTIVE.
ALL EXTERIOR ACCESS PORTALS PERMANENTLY SEALED BY PROTOCOL 9.

1. Auxiliary power grid tripped at 01:15 HRS. The primary circuit breaker is located in the Security Ward console (Z-32 down the main hallway).
2. All ward doors, including the Room 13 observation airlock, remain sealed by electro-magnetic fail-safes until the Security Ward breaker is engaged.
3. Patient 404's dossier has been transferred to the Records Ward (Z-24). Review containment precautions before approaching the Room 13 observation partition.

WARNING: If you experience auditory resonance or see movement in stationary reflective surfaces, do not panic. Avoid looking directly into the cracked observation glass in Room 13 without auxiliary power online.
        `
    },
    bedTag: {
        id: 'bedTag',
        title: 'PATIENT BED 01 - CHART TAG',
        author: 'Night Nursing Station',
        date: 'November 18, 1984',
        category: 'Patient Chart',
        content: `
BED: 01-B | STATUS: EVACUATED
DIAGNOSIS: Auditory hallucinations related to mirror reflections.
NURSE NOTE:
"Patient repeatedly complained of hearing rhythmic tapping from behind the corridor walls.
Mattress temperature measured 38.5°C even 4 hours after room was vacated.
Do not assign new admissions to this wing until air filtration is inspected."
        `
    },
    patientFolder: {
        id: 'patientFolder',
        title: 'CONFIDENTIAL FILE - SUBJECT #404',
        author: 'Department of Anomalous Psychiatry',
        date: 'October 14, 1984',
        category: 'Medical Dossier',
        content: `
SUBJECT: #404 (NAME REDACTED)
CONDITION: ACUTE DISSOCIATIVE REFLECTION SYNDROME

CLINICAL NOTES:
Subject was admitted following claims that his reflection in Room 13's mirror began lagging by 3 to 5 seconds.
Subsequent biometric readings revealed impossible anomalies: whenever Subject stood before the mirror, heart rate and EEG rhythms were mirrored inversely.

INCIDENT RECORD 11/12:
During 60Hz magnetic excitation tests, Subject stood from the hospital bed, walked to the cracked mirror, and literally placed his hand *inside* the glass surface.
By 02:14 HRS, Subject completely vanished through the mirror pane.
Corridor cameras recorded no exit through the hallway. The glass surface registered internal temperatures below 4°C.

Dr. Vance prepared an analog frequency audio log on the Room 13 reel recorder. Power must be restored from the Security Ward to operate the playback unit.
        `
    },
    patientFolder_2: {
        id: 'patientFolder_2',
        title: 'FINAL INCIDENT LOG 13-B: THE REFLECTION',
        author: 'Dr. Arthur Vance (Personal Dictation)',
        date: 'November 24, 1984 - 04:00 HRS',
        category: 'Personal Log',
        content: `
[SCRATCHED HANDWRITTEN NOTES]

God forgive us. We did not build an observation mirror.
We cracked open an interface between two identical realities.
The entity in the mirror was never a reflection. It was a counterpart waiting on the other side.

When the containment breaker engages and the resonance tape is played, the boundary dissolves completely.
If you are trapped inside this ward, understand this:
You cannot leave through the reception entrance. That door leads nowhere in our phase of reality.
Your only exit is behind the mirror.
You must walk directly into the glass into the Reflected Chamber.
On the other side, at the far wall, lies the Closed Door. It is the only true exit from Ward 13.

Cross the threshold. Do not look back.
        `
    }
};

export class StoryManager {
    constructor(audio, cctv, onMonologueChange, onObjectiveChange) {
        this.audio = audio;
        this.cctv = cctv;
        this.onMonologueChange = onMonologueChange;
        this.onObjectiveChange = onObjectiveChange;

        this.inspectionCount = 0;
        this.totalInspections = 5;

        this.state = {
            clipboardRead: false,
            bedTagRead: false,
            wheelchairChecked: false,
            recordsRead: false,
            breakerThrown: false,
            room13Unlocked: false,
            room13FileRead: false,
            tapePlayed: false,
            mirrorActive: false,
            inMirrorRealm: false,
            gameWon: false,
            wheelchairJumpScareTriggered: false
        };

        this.collectedDocuments = [];
        this.startTime = Date.now();

        // Initial setup
        this.currentMonologue = "Complete the night inspection. Check every room. Do not enter Room 13.";
        this.currentObjectiveText = "Collect the clipboard in reception, on the left.";
    }

    setMonologue(text) {
        this.currentMonologue = text;
        if (this.onMonologueChange) this.onMonologueChange(text);
    }

    setObjective(text) {
        this.currentObjectiveText = text;
        if (this.onObjectiveChange) this.onObjectiveChange(text, this.inspectionCount);
    }

    readDocument(docId) {
        const doc = DOCUMENTS[docId];
        if (!doc) return null;

        if (!this.collectedDocuments.some(d => d.id === docId)) {
            this.collectedDocuments.push(doc);
        }

        if (docId === 'clipboard' && !this.state.clipboardRead) {
            this.state.clipboardRead = true;
            this.inspectionCount = Math.max(this.inspectionCount, 1);
            this.setMonologue("The clipboard mentions the auxiliary breaker is down in Security. Better inspect the ward bays.");
            this.setObjective("Check Patient Bed 01 tag in Ward B.");
        } else if (docId === 'bedTag' && !this.state.bedTagRead) {
            this.state.bedTagRead = true;
            this.inspectionCount = Math.max(this.inspectionCount, 2);
            this.setMonologue("These beds have been vacant for 10 years... why are the tags dated recently?");
            this.setObjective("Inspect the observation wheelchair in Ward C.");
        } else if (docId === 'patientFolder' && !this.state.recordsRead) {
            this.state.recordsRead = true;
            this.inspectionCount = Math.max(this.inspectionCount, 4);
            this.setMonologue("Patient 404 stepped through the cracked mirror... What were they researching here?");
            this.setObjective("Restore auxiliary power at Security console (Z-32).");
        } else if (docId === 'patientFolder_2' && !this.state.room13FileRead) {
            this.state.room13FileRead = true;
            this.setMonologue("Vance's final note: 'The mirror is not a reflection, it's a gateway.'");
        }

        if (this.audio) this.audio.playPaperRustle();
        return doc;
    }

    inspectWheelchair() {
        if (!this.state.wheelchairChecked) {
            this.state.wheelchairChecked = true;
            this.inspectionCount = Math.max(this.inspectionCount, 3);
            this.setMonologue("The wheelchair has rusted wheel locks... yet it moved down the hall.");
            this.setObjective("Retrieve Patient 404's dossier from Records Ward (Z-24).");
        }
    }

    throwBreaker() {
        if (this.state.breakerThrown) return false;
        this.state.breakerThrown = true;
        this.state.room13Unlocked = true;
        this.inspectionCount = 5;

        if (this.audio) {
            this.audio.playBreakerThrow();
            setTimeout(() => {
                this.audio.playKeycardBeep(true);
            }, 600);
        }

        if (this.cctv) {
            this.cctv.setPower(true);
        }

        this.setMonologue("Power online. The containment mag-lock on Room 13 just released. Rule was not to enter, but there's no other way.");
        this.setObjective("Breach Room 13: Enter the chamber & listen to the audio log.");
        return true;
    }

    playTape(onDone) {
        if (!this.state.breakerThrown) {
            return { success: false, message: "No power! Engage the breaker in Security Ward first." };
        }
        if (this.state.tapePlayed) {
            return { success: false, message: "The tape has already finished playing." };
        }

        this.state.tapePlayed = true;
        this.setMonologue("Dr. Vance's audio reel is playing... Listen to his voice.");

        if (this.audio) {
            this.audio.playDoctorTapeLog(() => {
                this.activateMirror();
                if (onDone) onDone();
            });
        }
        return { success: true };
    }

    activateMirror() {
        this.state.mirrorActive = true;
        if (this.audio) {
            this.audio.startMirrorHum();
        }
        this.setMonologue("The mirror glass is vibrating and shimmering! The boundary has dissolved. Step through the glass!");
        this.setObjective("Step directly through the cracked observation mirror (Z-46).");
    }

    crossMirror() {
        if (!this.state.mirrorActive) return false;
        this.state.inMirrorRealm = true;

        if (this.audio) {
            this.audio.playRealityWarp();
            this.audio.setHeartbeatRate(110);
        }

        this.setMonologue("Everything is inverted... You're inside the reflection. Head to the Door in the Mirror!");
        this.setObjective("Unlock the Door in the Mirror (Z-56) to escape.");
        return true;
    }

    escape() {
        if (this.state.gameWon) return false;
        this.state.gameWon = true;

        if (this.audio) {
            this.audio.playDoorOpen();
            this.audio.setHeartbeatRate(0);
        }

        const elapsedSec = Math.floor((Date.now() - this.startTime) / 1000);
        const mins = Math.floor(elapsedSec / 60);
        const secs = elapsedSec % 60;
        const timeFormatted = `${mins}m ${secs < 10 ? '0' : ''}${secs}s`;

        return {
            time: timeFormatted,
            docsFound: `${this.collectedDocuments.length}/4`,
            rank: this.collectedDocuments.length >= 3 ? "CHIEF INSPECTOR (S RANK)" : "SURVIVOR (A RANK)"
        };
    }
}
