# WARD 13: THE ECHO IN THE MIRROR

> A First-Person 3D Psychological Horror & Escape Room Adventure powered by Three.js and WebGL.

---

## 📖 Synopsis
You arrive at a decommissioned psychiatric observation facility following a faint electromagnetic distress beacon. The moment you step across the threshold, the emergency containment airlock seals shut behind you. Auxiliary power is dead, and the ward is cloaked in darkness. 

As you navigate the decaying hallways of Ward 13, you discover clinical notes regarding **Subject #404** and a cracked observation mirror in Room 13 that ceased to reflect reality—and instead opened a gateway to another plane.

---

## 🕹️ Controls

| Action | Key / Control |
|---|---|
| **Move** | `W`, `A`, `S`, `D` |
| **Sprint** | `Left Shift` |
| **Look Around** | `Mouse` (Pointer Lock) or `Arrow Keys` / `Click & Drag` |
| **Interact / Examine** | `E` |
| **Toggle Flashlight** | `F` |
| **Open Dossier Archive** | `J` or `Tab` |
| **Pause / Settings** | `ESC` |

---

## 🗺️ Facility Map & Progression

1. **Reception Ward (Z: 0 to +4)**
   - Start in front of the locked containment exit doors.
   - Approach the reception counter and inspect the **Night Inspection Clipboard** (`[E]`) to learn about the facility lockdown and power outage.
2. **Main Corridor & Patient Wards (Z: -8 to -16)**
   - Move past Patient Ward B and C.
   - Beware the rusted observation wheelchair in the corridor.
3. **Records Ward (Z: -24)**
   - Retrieve **Subject #404's Confidential Medical File** from the records bed.
4. **Security Ward & Surveillance Console (Z: -32)**
   - Locate the **Circuit Breaker** on the security console and throw the lever (`[E]`).
   - Facility power surges back to life: lights flicker on and the Room 13 magnetic lock disengages.
   - Access the **CCTV Security Surveillance Terminal** to monitor CAM 01 (Corridor), CAM 02 (Room 13), and CAM 03 (Mirror).
5. **Room 13 Observation Chamber (Z: -36 to -46)**
   - Open the heavy airlock door to enter Room 13.
   - Read Dr. Vance's personal incident log on the desk.
   - Interact with the **Reel-to-Reel Tape Recorder** on the medical trolley to play Dr. Vance's voice recording.
6. **The Shattered Mirror & Reflected Realm (Z: -46 to -56)**
   - The tape frequencies destabilize the cracked mirror, turning it into a shimmering portal.
   - Step directly through the mirror pane into the inverted **Reflected Chamber**.
   - Navigate to the **Door in the Mirror** (Z: -56) to unlock the final exit and escape!

---

## 🚀 How to Run & Play

1. **Quick Launch:**
   Double-click `play_game.bat` or run:
   ```bash
   python -m http.server 8080
   ```
2. Open your browser and navigate to:
   ```
   http://localhost:8080/index.html
   ```
3. Click **ENTER FACILITY** to start!

---

## 🛠️ Technology Stack
- **Three.js (r160)** for WebGL 3D rendering, tone mapping, lighting, and camera management.
- **GLTFLoader** parsing the comprehensive 3D level model (`ward13.glb`).
- **Procedural Web Audio API Sound Engine** synthesizing footsteps, fluorescent ballast buzz, sub-bass drones, breaker sparks, tape motor whirl, jumpscare stingers, and dynamic heartbeats with zero external audio assets required.
- **Canvas-based CCTV Surveillance System** with real-time scanlines, phosphor tint, static bursts, and camera views.
- **Responsive Retro HUD & Dossier Archive** with authentic classified document styling.
