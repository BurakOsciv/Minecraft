/* Full-screen Gold Coin & Voxel Confetti Celebration Burst */
(() => {
  const canvas = document.getElementById('confettiCanvas');
  if (!canvas) {
    window.GoldConfetti = { burst() {} };
    return;
  }
  const ctx = canvas.getContext('2d');
  let particles = [];
  let rafId = null;

  function resize() {
    canvas.width = window.innerWidth * Math.min(window.devicePixelRatio || 1, 2);
    canvas.height = window.innerHeight * Math.min(window.devicePixelRatio || 1, 2);
    ctx.setTransform(Math.min(window.devicePixelRatio || 1, 2), 0, 0, Math.min(window.devicePixelRatio || 1, 2), 0, 0);
  }

  window.addEventListener('resize', resize);
  resize();

  const COLORS = ['#FFE156', '#FBBF24', '#F59E0B', '#4ADE80', '#38BDF8', '#FB7185', '#FFFBEB'];

  function spawn(count = 90) {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const origins = [
      { x: w * 0.5, y: h * 0.42 },
      { x: w * 0.25, y: h * 0.55 },
      { x: w * 0.75, y: h * 0.55 }
    ];

    for (let i = 0; i < count; i++) {
      const origin = origins[i % origins.length];
      const angle = Math.random() * Math.PI * 2;
      const speed = 5 + Math.random() * 11;
      const isCoin = Math.random() < 0.38;
      particles.push({
        x: origin.x + (Math.random() - 0.5) * 40,
        y: origin.y + (Math.random() - 0.5) * 24,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - (6 + Math.random() * 5),
        gravity: isCoin ? 0.34 : 0.26,
        drag: 0.985,
        size: isCoin ? 8 + Math.random() * 6 : 7 + Math.random() * 7,
        color: isCoin ? '#FFE156' : COLORS[Math.floor(Math.random() * COLORS.length)],
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.28,
        spinPhase: Math.random() * Math.PI * 2,
        isCoin,
        life: 1,
        decay: 0.008 + Math.random() * 0.008
      });
    }
  }

  function tick() {
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

    particles = particles.filter((p) => p.life > 0 && p.y < window.innerHeight + 60);

    for (const p of particles) {
      p.vx *= p.drag;
      p.vy += p.gravity;
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vRot;
      p.spinPhase += 0.16;
      p.life -= p.decay;

      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);

      if (p.isCoin) {
        const sx = Math.max(0.25, Math.abs(Math.cos(p.spinPhase)));
        ctx.scale(sx, 1);
        ctx.beginPath();
        ctx.arc(0, 0, p.size, 0, Math.PI * 2);
        ctx.fillStyle = '#FFE156';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = '#2A1A0F';
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(-p.size * 0.2, -p.size * 0.2, p.size * 0.35, 0, Math.PI * 2);
        ctx.fillStyle = '#FFFBEB';
        ctx.fill();
      } else {
        ctx.fillStyle = p.color;
        ctx.strokeStyle = '#2A1A0F';
        ctx.lineWidth = 2;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
        ctx.strokeRect(-p.size / 2, -p.size / 2, p.size, p.size);
      }
      ctx.restore();
    }

    if (particles.length > 0) {
      rafId = requestAnimationFrame(tick);
    } else {
      rafId = null;
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    }
  }

  window.GoldConfetti = {
    burst(count = 110) {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      spawn(count);
      if (!rafId) {
        rafId = requestAnimationFrame(tick);
      }
    }
  };
})();
