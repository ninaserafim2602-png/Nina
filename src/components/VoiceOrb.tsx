import { MutableRefObject, useEffect, useRef } from 'react';
import { ConnectionState } from '../hooks/useTeddyLive';

interface VoiceOrbProps {
  status: ConnectionState;
  isTeddySpeaking: boolean;
  isMuted: boolean;
  inputLevelRef: MutableRefObject<number>;
  outputAnalyserRef: MutableRefObject<AnalyserNode | null>;
}

export function VoiceOrb({
  status,
  isTeddySpeaking,
  isMuted,
  inputLevelRef,
  outputAnalyserRef,
}: VoiceOrbProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const size = 220;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.scale(dpr, dpr);

    let rafId = 0;
    let phase = 0;
    let smoothedLevel = 0;
    const freqBuffer = new Uint8Array(64);

    const render = () => {
      phase += 0.025;

      let targetLevel = 0.04;
      if (status === 'connected') {
        if (isTeddySpeaking && outputAnalyserRef.current) {
          outputAnalyserRef.current.getByteFrequencyData(freqBuffer);
          let sum = 0;
          for (let i = 0; i < 24; i++) {
            sum += freqBuffer[i];
          }
          targetLevel = 0.14 + (sum / (24 * 255)) * 0.86;
        } else if (!isMuted) {
          targetLevel = 0.08 + inputLevelRef.current * 0.65;
        }
      } else if (status === 'connecting') {
        targetLevel = 0.12 + Math.sin(phase * 2.5) * 0.06;
      }

      smoothedLevel += (targetLevel - smoothedLevel) * 0.16;

      ctx.clearRect(0, 0, size, size);
      const cx = size / 2;
      const cy = size / 2;

      // Subtle warm parchment halo rings
      const ringCount = 3;
      for (let r = ringCount; r >= 1; r--) {
        const baseRadius = 42 + r * 16 + smoothedLevel * (r * 7);
        ctx.beginPath();
        const points = 72;
        for (let i = 0; i <= points; i++) {
          const angle = (i / points) * Math.PI * 2;
          const wave =
            Math.sin(angle * (r + 2) + phase * (r % 2 === 0 ? 1.4 : -1.1)) *
            (1.5 + smoothedLevel * (4 + r * 2));
          const rad = baseRadius + wave;
          const x = cx + Math.cos(angle) * rad;
          const y = cy + Math.sin(angle) * rad;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();

        if (isTeddySpeaking) {
          ctx.strokeStyle = `rgba(30, 58, 52, ${0.14 + (ringCount - r) * 0.09})`;
          ctx.fillStyle = `rgba(30, 58, 52, ${0.02 + (ringCount - r) * 0.015})`;
        } else if (status === 'connected') {
          ctx.strokeStyle = `rgba(26, 24, 22, ${0.12 + (ringCount - r) * 0.06})`;
          ctx.fillStyle = `rgba(26, 24, 22, ${0.015 + (ringCount - r) * 0.01})`;
        } else {
          ctx.strokeStyle = `rgba(26, 24, 22, ${0.08 + (ringCount - r) * 0.04})`;
          ctx.fillStyle = 'rgba(26, 24, 22, 0.01)';
        }
        ctx.lineWidth = 1.1;
        ctx.fill();
        ctx.stroke();
      }

      // Core monogram emblem disc
      const coreRadius = 38 + smoothedLevel * 5;
      ctx.beginPath();
      ctx.arc(cx, cy, coreRadius, 0, Math.PI * 2);
      ctx.fillStyle = status === 'connected' ? '#1E3A34' : '#1A1816';
      ctx.fill();

      // Subtle inner hairline
      ctx.beginPath();
      ctx.arc(cx, cy, coreRadius - 4, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(250, 247, 242, 0.2)';
      ctx.lineWidth = 0.8;
      ctx.stroke();

      // Letter "T" for Teddy in editorial serif
      ctx.fillStyle = '#FAF7F2';
      ctx.font = '500 28px "Cormorant Garamond", Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('T', cx, cy + 1);

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [status, isTeddySpeaking, isMuted, inputLevelRef, outputAnalyserRef]);

  return (
    <div className="relative flex items-center justify-center">
      <canvas
        ref={canvasRef}
        className="w-[220px] h-[220px]"
        aria-label="Teddy real-time voice visualization"
      />
    </div>
  );
}
