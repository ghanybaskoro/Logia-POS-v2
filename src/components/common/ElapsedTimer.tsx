import React, { useState, useEffect } from 'react';
import { KITCHEN_LATE_THRESHOLD_MINUTES } from '@/config/constants';

interface ElapsedTimerProps {
  startTime: string;
  className?: string;
}

export function ElapsedTimer({ startTime, className = '' }: ElapsedTimerProps) {
  const [elapsed, setElapsed] = useState('');
  const [minutes, setMinutes] = useState(0);

  useEffect(() => {
    const update = () => {
      const start = new Date(startTime).getTime();
      const diff = Math.max(0, Date.now() - start);
      const totalMinutes = Math.floor(diff / 60000);
      const secs = Math.floor((diff % 60000) / 1000);
      setMinutes(totalMinutes);
      setElapsed(`${totalMinutes}:${secs.toString().padStart(2, '0')}`);
    };

    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [startTime]);

  const color =
    minutes >= KITCHEN_LATE_THRESHOLD_MINUTES
      ? 'text-error'
      : minutes >= 10
        ? 'text-warning'
        : 'text-success';

  return <span className={`font-mono text-sm ${color} ${className}`}>{elapsed}</span>;
}
