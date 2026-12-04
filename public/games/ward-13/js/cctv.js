// ============================================================================
// WARD 13: CCTV SECURITY SURVEILLANCE SYSTEM
// Real-time canvas procedural terminal with static, scanlines, and camera views
// ============================================================================

export class CCTVSystem {
    constructor() {
        this.currentCam = 1;
        this.isPowered = false;
        this.isOpen = false;
        this.canvas = null;
        this.ctx = null;
        this.animationFrame = null;
        this.noiseTime = 0;
    }

    init(canvasElement) {
        this.canvas = canvasElement;
        this.ctx = this.canvas.getContext('2d');
        this.canvas.width = 640;
        this.canvas.height = 480;
    }

    setPower(powered) {
        this.isPowered = powered;
    }

    setCamera(camId) {
        this.currentCam = camId;
    }

    render() {
        if (!this.ctx || !this.canvas) return;
        const width = this.canvas.width;
        const height = this.canvas.height;
        const ctx = this.ctx;

        ctx.fillStyle = '#050a06';
        ctx.fillRect(0, 0, width, height);

        if (!this.isPowered) {
            // No signal screen
            ctx.fillStyle = '#111';
            ctx.fillRect(0, 0, width, height);
            ctx.fillStyle = '#444';
            ctx.font = '24px monospace';
            ctx.textAlign = 'center';
            ctx.fillText('NO SIGNAL - AUXILIARY POWER OFFLINE', width / 2, height / 2);
            ctx.font = '14px monospace';
            ctx.fillText('ENGAGE SECURITY BREAKER TO RESTORE TERMINAL', width / 2, height / 2 + 35);
            return;
        }

        this.noiseTime += 0.05;

        // Render synthetic camera scenes
        if (this.currentCam === 1) {
            // Cam 1: Main Corridor
            this.drawHallwayScene(ctx, width, height);
        } else if (this.currentCam === 2) {
            // Cam 2: Room 13 Interior
            this.drawRoom13Scene(ctx, width, height);
        } else if (this.currentCam === 3) {
            // Cam 3: The Mirror Chamber
            this.drawMirrorScene(ctx, width, height);
        }

        // CRT scanlines overlay
        ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
        for (let y = 0; y < height; y += 4) {
            ctx.fillRect(0, y, width, 2);
        }

        // Random noise grain / static
        const imgData = ctx.getImageData(0, 0, width, height);
        const data = imgData.data;
        const noiseAmount = Math.random() > 0.92 ? 80 : 35; // intermittent static bursts
        for (let i = 0; i < data.length; i += 16) {
            const noise = (Math.random() - 0.5) * noiseAmount;
            data[i] = Math.min(255, Math.max(0, data[i] + noise));
            data[i+1] = Math.min(255, Math.max(0, data[i+1] + noise * 1.5)); // green phosphor tint
            data[i+2] = Math.min(255, Math.max(0, data[i+2] + noise));
        }
        ctx.putImageData(imgData, 0, 0);

        // Security OSD HUD
        ctx.fillStyle = '#00ff66';
        ctx.font = 'bold 16px "Courier New", monospace';
        ctx.textAlign = 'left';

        // Camera Title & Location
        const camTitles = {
            1: 'CAM-01: WARD CORRIDOR (Z-16)',
            2: 'CAM-02: ROOM 13 OBSERVATION (Z-41)',
            3: 'CAM-03: CRACKED MIRROR INTERFACE (Z-46)'
        };
        ctx.fillText(camTitles[this.currentCam], 20, 30);

        // Date and timestamp
        const now = new Date();
        const timeStr = now.toTimeString().split(' ')[0] + '.' + Math.floor(now.getMilliseconds() / 100);
        ctx.fillText('1984-11-24 ' + timeStr, 20, 52);

        // Blinking REC dot
        if (Math.sin(this.noiseTime * 5) > 0) {
            ctx.fillStyle = '#ff2222';
            ctx.beginPath();
            ctx.arc(width - 70, 26, 6, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#ff2222';
            ctx.font = 'bold 14px "Courier New", monospace';
            ctx.fillText('REC', width - 58, 31);
        }

        // Camera frame border
        ctx.strokeStyle = '#00aa44';
        ctx.lineWidth = 2;
        ctx.strokeRect(10, 10, width - 20, height - 20);

        // Crosshairs in corners
        const cornerSize = 15;
        ctx.beginPath();
        // Top Left
        ctx.moveTo(30, 20); ctx.lineTo(30, 20 + cornerSize);
        ctx.moveTo(20, 30); ctx.lineTo(20 + cornerSize, 30);
        // Bottom Right
        ctx.moveTo(width - 30, height - 20); ctx.lineTo(width - 30, height - 20 - cornerSize);
        ctx.moveTo(width - 20, height - 30); ctx.lineTo(width - 20 - cornerSize, height - 30);
        ctx.stroke();
    }

    drawHallwayScene(ctx, width, height) {
        // Perspective corridor lines
        ctx.fillStyle = '#061309';
        ctx.fillRect(0, 0, width, height);

        ctx.strokeStyle = '#184422';
        ctx.lineWidth = 3;

        // Vanishing point at center
        const vpX = width / 2;
        const vpY = height / 2;

        ctx.beginPath();
        // Ceiling & floor edges
        ctx.moveTo(40, 40); ctx.lineTo(vpX, vpY);
        ctx.moveTo(width - 40, 40); ctx.lineTo(vpX, vpY);
        ctx.moveTo(40, height - 40); ctx.lineTo(vpX, vpY);
        ctx.moveTo(width - 40, height - 40); ctx.lineTo(vpX, vpY);
        ctx.stroke();

        // Corridor pillars
        [0.2, 0.45, 0.7].forEach(t => {
            const topY = 40 + (vpY - 40) * t;
            const botY = height - 40 - (height - 40 - vpY) * t;
            const leftX = 40 + (vpX - 40) * t;
            const rightX = width - 40 - (width - 40 - vpX) * t;

            ctx.strokeStyle = '#0e2b16';
            ctx.strokeRect(leftX, topY, rightX - leftX, botY - topY);
        });

        // Wheelchair silhouette in distance
        ctx.fillStyle = '#041006';
        ctx.fillRect(vpX - 18, vpY + 20, 36, 45);
        ctx.beginPath();
        ctx.arc(vpX - 16, vpY + 55, 16, 0, Math.PI * 2);
        ctx.arc(vpX + 16, vpY + 55, 16, 0, Math.PI * 2);
        ctx.stroke();
    }

    drawRoom13Scene(ctx, width, height) {
        ctx.fillStyle = '#08160c';
        ctx.fillRect(0, 0, width, height);

        // Medical bed outline
        ctx.strokeStyle = '#1a5526';
        ctx.lineWidth = 2;
        ctx.strokeRect(width * 0.48, height * 0.5, 140, 75);

        // Desk outline
        ctx.strokeRect(width * 0.15, height * 0.55, 110, 65);

        // Tape recorder on medical trolley
        ctx.fillStyle = '#103318';
        ctx.fillRect(width * 0.65, height * 0.45, 55, 45);
        // Spinning reels silhouette
        const angle = this.noiseTime * 3;
        ctx.beginPath();
        ctx.arc(width * 0.65 + 16, height * 0.45 + 18, 10, 0, Math.PI * 2);
        ctx.arc(width * 0.65 + 38, height * 0.45 + 18, 10, 0, Math.PI * 2);
        ctx.stroke();

        // Observation mirror in back wall
        ctx.strokeStyle = '#33cc66';
        ctx.lineWidth = 4;
        ctx.strokeRect(width * 0.35, height * 0.22, 190, 130);
    }

    drawMirrorScene(ctx, width, height) {
        // High tension eerie view: close up of mirror reflection
        ctx.fillStyle = '#020904';
        ctx.fillRect(0, 0, width, height);

        // Mirror frame
        ctx.strokeStyle = '#00ff88';
        ctx.lineWidth = 5;
        ctx.strokeRect(width * 0.2, height * 0.15, width * 0.6, height * 0.7);

        // Diagonal crack across mirror
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(width * 0.3, height * 0.15);
        ctx.lineTo(width * 0.48, height * 0.48);
        ctx.lineTo(width * 0.42, height * 0.65);
        ctx.lineTo(width * 0.7, height * 0.85);
        ctx.stroke();

        // Phantom silhouette flickering in the reflection!
        if (Math.sin(this.noiseTime * 2) > 0.3) {
            ctx.fillStyle = 'rgba(0, 255, 100, 0.18)';
            ctx.beginPath();
            ctx.arc(width * 0.5, height * 0.45, 38, 0, Math.PI * 2); // head
            ctx.fill();
            ctx.fillRect(width * 0.42, height * 0.52, 52, 90); // torso
        }
    }
}
