'use client';

import { useState, useEffect } from 'react';

interface CountdownTimerProps {
  targetTime: Date | string;
  onComplete?: () => void;
}

interface TimeLeft {
  hours: number;
  minutes: number;
  seconds: number;
}

export function CountdownTimer({ targetTime, onComplete }: CountdownTimerProps) {
  const [timeLeft, setTimeLeft] = useState<TimeLeft>({ hours: 0, minutes: 0, seconds: 0 });
  const [isComplete, setIsComplete] = useState(false);

  useEffect(() => {
    const target = new Date(targetTime).getTime();

    const calculateTimeLeft = () => {
      const now = new Date().getTime();
      const difference = target - now;

      if (difference <= 0) {
        setIsComplete(true);
        setTimeLeft({ hours: 0, minutes: 0, seconds: 0 });
        onComplete?.();
        return;
      }

      const hours = Math.floor(difference / (1000 * 60 * 60));
      const minutes = Math.floor((difference % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((difference % (1000 * 60)) / 1000);

      setTimeLeft({ hours, minutes, seconds });
    };

    calculateTimeLeft();
    const timer = setInterval(calculateTimeLeft, 1000);

    return () => clearInterval(timer);
  }, [targetTime, onComplete]);

  const formatNumber = (num: number) => num.toString().padStart(2, '0');

  if (isComplete) {
    return (
      <div className="text-center py-4">
        <span className="text-2xl font-bold text-green-600 animate-pulse">
          Draw in Progress!
        </span>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center">
      <p className="text-sm text-muted-foreground mb-2">Next Draw In</p>
      <div className="flex items-center gap-2">
        <TimeUnit value={timeLeft.hours} label="HOURS" />
        <span className="text-2xl font-bold text-muted-foreground">:</span>
        <TimeUnit value={timeLeft.minutes} label="MINUTES" />
        <span className="text-2xl font-bold text-muted-foreground">:</span>
        <TimeUnit value={timeLeft.seconds} label="SECONDS" />
      </div>
    </div>
  );
}

function TimeUnit({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex flex-col items-center">
      <div className="bg-gradient-to-b from-primary to-primary/80 text-primary-foreground rounded-lg px-4 py-3 min-w-[60px]">
        <span className="text-3xl font-bold tabular-nums">
          {value.toString().padStart(2, '0')}
        </span>
      </div>
      <span className="text-xs text-muted-foreground mt-1 font-medium">
        {label}
      </span>
    </div>
  );
}
