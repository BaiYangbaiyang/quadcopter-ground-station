// 飞机驾驶舱风格姿态仪

class AttitudeIndicator {
    constructor(containerId) {
        this.container = document.getElementById(containerId);
        if (!this.container) {
            console.error('找不到姿态仪容器:', containerId);
            return;
        }

        this.roll = 0;
        this.pitch = 0;
        this.yaw = 0;

        this.createCanvas();
        this.draw();
    }

    createCanvas() {
        this.canvas = document.createElement('canvas');
        this.canvas.width = 300;
        this.canvas.height = 300;
        this.canvas.style.width = '100%';
        this.canvas.style.height = 'auto';
        this.canvas.style.maxWidth = '300px';
        this.container.appendChild(this.canvas);
        this.ctx = this.canvas.getContext('2d');
    }

    setAttitude(roll, pitch, yaw) {
        this.roll = roll;
        this.pitch = pitch;
        this.yaw = yaw;
        this.draw();
    }

    draw() {
        const ctx = this.ctx;
        const w = this.canvas.width;
        const h = this.canvas.height;
        const cx = w / 2;
        const cy = h / 2;
        const radius = Math.min(w, h) / 2 - 10;

        ctx.clearRect(0, 0, w, h);

        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.clip();

        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(this.roll * Math.PI / 180);

        const pitchOffset = this.pitch * 2;
        // 增大绘制区域，确保不会露出黑色背景
        const drawSize = radius * 3;
        const skyGradient = ctx.createLinearGradient(0, -drawSize + pitchOffset, 0, drawSize + pitchOffset);
        skyGradient.addColorStop(0, '#1e3a5f');
        skyGradient.addColorStop(0.5, '#3b82f6');
        skyGradient.addColorStop(0.5, '#8b5a2b');
        skyGradient.addColorStop(1, '#654321');

        ctx.fillStyle = skyGradient;
        ctx.fillRect(-drawSize, -drawSize + pitchOffset, drawSize * 2, drawSize * 2);

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-radius, pitchOffset);
        ctx.lineTo(radius, pitchOffset);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
        ctx.lineWidth = 1;
        for (let i = -60; i <= 60; i += 10) {
            if (i === 0) continue;
            const y = i * 2 + pitchOffset;
            const lineWidth = i % 20 === 0 ? 30 : 15;
            ctx.beginPath();
            ctx.moveTo(-lineWidth, y);
            ctx.lineTo(lineWidth, y);
            ctx.stroke();

            if (i % 20 === 0) {
                ctx.fillStyle = '#ffffff';
                ctx.font = '10px Arial';
                ctx.textAlign = 'right';
                ctx.fillText(Math.abs(i).toString(), -lineWidth - 5, y + 3);
                ctx.textAlign = 'left';
                ctx.fillText(Math.abs(i).toString(), lineWidth + 5, y + 3);
            }
        }

        ctx.restore();

        ctx.restore();

        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.strokeStyle = '#333';
        ctx.lineWidth = 4;
        ctx.stroke();

        ctx.save();
        ctx.translate(cx, cy);

        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-40, 0);
        ctx.lineTo(-15, 0);
        ctx.moveTo(15, 0);
        ctx.lineTo(40, 0);
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -20);
        ctx.stroke();

        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.arc(0, 0, 5, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();

        ctx.save();
        ctx.translate(cx, cy);

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 12px Arial';
        ctx.textAlign = 'center';

        for (let i = 0; i < 12; i++) {
            const angle = (i * 30 - 90) * Math.PI / 180;
            const x1 = Math.cos(angle) * (radius - 15);
            const y1 = Math.sin(angle) * (radius - 15);
            const x2 = Math.cos(angle) * (radius - 5);
            const y2 = Math.sin(angle) * (radius - 5);

            ctx.beginPath();
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);
            ctx.stroke();
        }

        ctx.font = '10px Arial';
        const rollAngles = [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330];
        rollAngles.forEach((angle, i) => {
            const displayAngle = angle <= 180 ? angle : angle - 360;
            const rad = (angle - 90) * Math.PI / 180;
            const x = Math.cos(rad) * (radius - 25);
            const y = Math.sin(rad) * (radius - 25);
            ctx.fillText(Math.abs(displayAngle).toString(), x, y + 4);
        });

        ctx.restore();

        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(this.roll * Math.PI / 180);

        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.moveTo(0, -radius + 8);
        ctx.lineTo(-8, -radius + 20);
        ctx.lineTo(8, -radius + 20);
        ctx.closePath();
        ctx.fill();

        ctx.restore();

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 14px Arial';
        ctx.textAlign = 'center';
        ctx.fillText(`R: ${this.roll.toFixed(1)}°`, cx, h - 10);
    }
}

window.AttitudeIndicator = AttitudeIndicator;
