"use client";

import { useEffect, useEffectEvent, useRef, type ReactNode } from "react";
import './PrizeWheel.css';

export type WheelOption = { id?: string; label: string; color: string };

const SIZE = 720;
const CENTER = SIZE / 2;
const OUTER_RADIUS = 332;
const HUB_RADIUS = 23;

function textColor(hex: string): string {
  const value = hex.replace("#", "");
  const red = parseInt(value.slice(0, 2), 16);
  const green = parseInt(value.slice(2, 4), 16);
  const blue = parseInt(value.slice(4, 6), 16);
  return (red * 299 + green * 587 + blue * 114) / 1000 < 145
    ? "#fff2b8"
    : "#4312a0";
}

const questionColors = ['#eadbfd', '#ffd565', '#85ddca', '#ffa38d', '#a9c9ff'];

function paintWheel(canvas: HTMLCanvasElement, options: WheelOption[], numbered: boolean) {
  const context = canvas.getContext("2d");
  if (!context) return;
  context.clearRect(0, 0, SIZE, SIZE);

  const step = (2 * Math.PI) / Math.max(options.length, 1);
  options.forEach((option, index) => {
    const start = -Math.PI / 2 + index * step;
    const end = start + step;
    const middle = start + step / 2;

    context.beginPath();
    context.moveTo(CENTER, CENTER);
    context.arc(CENTER, CENTER, OUTER_RADIUS, start, end);
    context.closePath();
    context.fillStyle = numbered ? questionColors[index % questionColors.length] : option.color;
    context.fill();
    context.strokeStyle = "#fffdf5";
    context.lineWidth = 6;
    context.stroke();

    if (numbered) return;
    const labelRadius = 205;
    context.save();
    context.translate(
      CENTER + Math.cos(middle) * labelRadius,
      CENTER + Math.sin(middle) * labelRadius,
    );
    context.rotate(Math.cos(middle) < 0 ? middle + Math.PI : middle);
    context.fillStyle = textColor(option.color);
    context.font = `900 ${options.length > 10 ? 25 : options.length > 6 ? 30 : 36}px Arial, Helvetica, sans-serif`;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(option.label, 0, 0, 215);
    context.restore();
  });

  context.beginPath();
  context.arc(CENTER, CENTER, OUTER_RADIUS + 5, 0, 2 * Math.PI);
  context.strokeStyle = numbered ? "#241b3d" : "#07343a";
  context.lineWidth = 14;
  context.stroke();

  context.beginPath();
  context.arc(CENTER, CENTER, OUTER_RADIUS - 7, 0, 2 * Math.PI);
  context.strokeStyle = numbered ? "#fff9e7" : "#fff073";
  context.lineWidth = 5;
  context.stroke();

  context.beginPath();
  context.arc(CENTER, CENTER, HUB_RADIUS, 0, 2 * Math.PI);
  context.fillStyle = "#fffdf5";
  context.fill();
  context.strokeStyle = "#f4db80";
  context.lineWidth = 4;
  context.stroke();
}

export function PrizeWheel({
  options,
  result = null,
  stamp = 0,
  durationMs = 2400,
  showLegend = true,
  numbered = false,
  marquee = false,
  idleMotion = true,
  turns,
  onStopped,
  children,
}: {
  options: WheelOption[];
  result?: string | null;
  stamp?: number;
  durationMs?: number;
  showLegend?: boolean;
  numbered?: boolean;
  marquee?: boolean;
  idleMotion?: boolean;
  turns?: number;
  onStopped?: () => void;
  children?: ReactNode;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const rotor = useRef<HTMLDivElement>(null);
  const notifyStop = useEffectEvent(() => onStopped?.());
  const selectedIndex =
    result == null ? -1 : options.findIndex((option) => option.id === result);

  useEffect(() => {
    if (canvas.current) paintWheel(canvas.current, options, numbered);
  }, [options, numbered]);

  const drift = marquee && idleMotion && selectedIndex < 0 && options.length > 1;
  useEffect(() => {
    const disc = rotor.current;
    if (!disc) return;
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    let animations: Animation[] = [];

    function freeze() {
      if (!disc || !animations.length) return;
      const matrix = new DOMMatrixReadOnly(getComputedStyle(disc).transform);
      const angle = Math.atan2(matrix.b, matrix.a) * 180 / Math.PI;
      disc.style.transform = `rotate(${angle}deg)`;
      animations.forEach(animation => { animation.onfinish = null; animation.cancel(); });
      animations = [];
    }

    function move() {
      if (!disc) return;
      freeze();
      const matrix = new DOMMatrixReadOnly(getComputedStyle(disc).transform);
      const from = Math.atan2(matrix.b, matrix.a) * 180 / Math.PI;
      if (selectedIndex < 0 && (!drift || media.matches)) return;
      const target = selectedIndex < 0 ? from + 360 :
        270 - ((selectedIndex + .5) * 360) / options.length;
      const fullTurns = turns ?? (durationMs > 2400 ? 6 : 4);
      const to = selectedIndex < 0 ? target : from + fullTurns * 360 + ((target - from + 720) % 360);
      const timing: KeyframeAnimationOptions = selectedIndex < 0
        ? { duration: 14000, iterations: Infinity, easing: 'linear' }
        : { duration: media.matches ? 0 : durationMs, easing: turns ? 'cubic-bezier(.18,.48,.28,1)' : 'cubic-bezier(.16,.65,.14,1)', fill: 'forwards' };
      const spin = disc.animate([{ transform: `rotate(${from}deg)` }, { transform: `rotate(${to}deg)` }], timing);
      if (selectedIndex >= 0) spin.onfinish = () => notifyStop();
      animations.push(spin);
      disc.querySelectorAll('.wheel-sector-number').forEach(label => {
        animations.push(label.animate([{ rotate: `${-from}deg` }, { rotate: `${-to}deg` }], timing));
      });
    }
    move();
    media.addEventListener('change', move);
    return () => { freeze(); media.removeEventListener('change', move); };
  }, [selectedIndex, stamp, options.length, durationMs, drift, turns]);

  return (
    <div className="prize-wheel-layout">
      <div data-drift={drift} className={`prize-wheel-stage${marquee ? ' wheel-marquee' : ''}`}>
        <div className="prize-wheel-disc" ref={rotor}>
          <canvas
            ref={canvas}
            width={SIZE}
            height={SIZE}
            role="img"
            aria-label={`Roleta com ${options.length} opções`}
          />
          {numbered && options.length <= 16 && options.map((option, index) => {
            const angle = ((index + .5) * 2 * Math.PI) / options.length - Math.PI / 2;
            return <span key={option.id} className="wheel-sector-number" aria-hidden="true" style={{
              left: `${50 + 31 * Math.cos(angle)}%`, top: `${50 + 31 * Math.sin(angle)}%`,
            }}>{option.label.replace(/^Pergunta /, '')}</span>;
          })}
        </div>
        {marquee && <svg className="wheel-trim" viewBox="0 0 720 720" aria-hidden="true" focusable="false">
          <circle cx="360" cy="360" r="343" fill="none" stroke="#24354c" strokeWidth="25" />
          <circle cx="360" cy="360" r="355" fill="none" stroke="#eeb45b" strokeWidth="4" />
          <circle className="wheel-comet" cx="360" cy="360" r="343" fill="none" stroke="#ffd065" strokeWidth="15" strokeLinecap="round" strokeDasharray="210 1946" />
          <circle className="wheel-comet" cx="360" cy="360" r="343" fill="none" stroke="#70ece4" strokeWidth="10" strokeLinecap="round" strokeDasharray="120 2036" strokeDashoffset="-1078" />
          {Array.from({ length: 32 }, (_, i) => {
            const angle = i * Math.PI / 16;
            return <circle key={i} className="wheel-lamp" cx={360 + 343 * Math.cos(angle)} cy={360 + 343 * Math.sin(angle)}
              r="5" fill={i % 2 ? '#ffe5a0' : '#fff8e3'} style={{ animationDelay: `${i * -.11}s` }} />;
          })}
          <circle cx="360" cy="360" r="39" fill="#21384b" stroke="#ffdd83" strokeWidth="6" />
          <path className="wheel-hub-star" d="m360 335 6 18 18 7-18 6-6 18-7-18-18-6 18-7z" fill="#fff1b4" />
        </svg>}
        <svg
          className="prize-wheel-pointer"
          viewBox="0 0 110 90"
          aria-hidden="true"
          focusable="false"
        >
          <path d="M7 13H49L101 45 49 77H7Z" fill="#f7e45a" />
          <path d="M3 20H46L91 45 46 70H3Z" fill="#063a3b" />
        </svg>
        {children}
      </div>
      {showLegend && <div className="legend">
        {options.map((option, index) => (
          <div className="legend-item" key={option.id || index}>
            <span className="legend-dot" style={{ background: option.color }} />
            {option.label || `Opção ${index + 1}`}
          </div>
        ))}
      </div>}
    </div>
  );
}
