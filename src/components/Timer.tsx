import { useEffect, useRef } from 'react';

interface TimerProps {
  seconds: number;
  totalSeconds: number;
  onTimeout: () => void;
}

export default function Timer({ seconds, totalSeconds, onTimeout }: TimerProps) {
  const calledRef = useRef(false);
  const pct = seconds / totalSeconds;

  useEffect(() => {
    if (seconds <= 0 && !calledRef.current) {
      calledRef.current = true;
      onTimeout();
    }
    if (seconds > 0) calledRef.current = false;
  }, [seconds, onTimeout]);

  const color =
    pct > 0.5 ? '#22C55E' : pct > 0.1 ? '#EAB308' : '#EF4444';
  const urgent = pct <= 0.1;

  const radius = 28;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - pct);

  return (
    <div
      className={`relative flex items-center justify-center w-20 h-20 ${urgent ? 'animate-bounce' : ''}`}
    >
      <svg width="80" height="80" className="-rotate-90">
        <circle cx="40" cy="40" r={radius} stroke="#e5e7eb" strokeWidth="6" fill="none" />
        <circle
          cx="40"
          cy="40"
          r={radius}
          stroke={color}
          strokeWidth="6"
          fill="none"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 0.9s linear, stroke 0.3s' }}
        />
      </svg>
      <span
        className="absolute text-xl font-bold"
        style={{ color }}
      >
        {seconds}
      </span>
    </div>
  );
}
