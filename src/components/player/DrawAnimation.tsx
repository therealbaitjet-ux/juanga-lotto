'use client';

import { useState, useEffect, useRef } from 'react';
import { useLottoStore } from '@/store/lottoStore';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { formatTicketNumber } from '@/lib/rng';
import { Play, RotateCcw, Sparkles } from 'lucide-react';

interface DrawAnimationProps {
  onComplete?: () => void;
}

export function DrawAnimation({ onComplete }: DrawAnimationProps) {
  const { isDrawing, drawResult, setIsDrawing, setDrawResult, recentDraws } = useLottoStore();
  const [displayNumbers, setDisplayNumbers] = useState([0, 0, 0, 0]);
  const [isRevealed, setIsRevealed] = useState(false);
  const animationRef = useRef<NodeJS.Timeout | null>(null);
  
  const lastCompletedDraw = recentDraws.find(d => d.status === 'COMPLETED');
  
  useEffect(() => {
    return () => {
      if (animationRef.current) {
        clearInterval(animationRef.current);
      }
    };
  }, []);
  
  const startAnimation = () => {
    setIsDrawing(true);
    setIsRevealed(false);
    setDrawResult(null);
    
    // Generate random numbers for animation
    animationRef.current = setInterval(() => {
      setDisplayNumbers([
        Math.floor(Math.random() * 10),
        Math.floor(Math.random() * 10),
        Math.floor(Math.random() * 10),
        Math.floor(Math.random() * 10),
      ]);
    }, 50);
    
    // Stop after 3 seconds and reveal result
    setTimeout(() => {
      if (animationRef.current) {
        clearInterval(animationRef.current);
      }
      
      // Use the most recent draw result or generate a random one for demo
      const result = lastCompletedDraw?.winningNumber ?? Math.floor(Math.random() * 10000);
      setDrawResult(result);
      
      // Animate to final number
      const digits = result.toString().padStart(4, '0').split('').map(Number);
      setDisplayNumbers(digits);
      setIsRevealed(true);
      setIsDrawing(false);
      onComplete?.();
    }, 3000);
  };
  
  const reset = () => {
    setIsDrawing(false);
    setDrawResult(null);
    setIsRevealed(false);
    setDisplayNumbers([0, 0, 0, 0]);
  };
  
  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Sparkles className="h-5 w-5" />
          Live Draw
        </CardTitle>
      </CardHeader>
      <CardContent>
        {/* Draw Display */}
        <div className="flex justify-center gap-2 mb-6">
          {displayNumbers.map((digit, index) => (
            <DigitSlot
              key={index}
              digit={digit}
              isRolling={isDrawing}
              isRevealed={isRevealed}
              delay={index * 200}
            />
          ))}
        </div>
        
        {/* Controls */}
        <div className="flex justify-center gap-2">
          {!isDrawing && !isRevealed && (
            <Button onClick={startAnimation} size="lg" className="gap-2">
              <Play className="h-4 w-4" />
              Watch Draw
            </Button>
          )}
          
          {isRevealed && (
            <Button onClick={reset} variant="outline" size="lg" className="gap-2">
              <RotateCcw className="h-4 w-4" />
              Watch Again
            </Button>
          )}
        </div>
        
        {/* Result Display */}
        {isRevealed && drawResult !== null && (
          <div className="mt-6 text-center animate-in fade-in slide-in-from-bottom-4 duration-500">
            <p className="text-sm text-muted-foreground mb-1">Winning Number</p>
            <p className="text-3xl font-bold font-mono">
              {formatTicketNumber(drawResult)}
            </p>
            {lastCompletedDraw && (
              <p className="text-xs text-muted-foreground mt-2">
                Draw: {lastCompletedDraw.drawId}
              </p>
            )}
          </div>
        )}
        
        {/* Provably Fair Info */}
        {lastCompletedDraw?.serverSeedHash && (
          <div className="mt-4 p-3 bg-muted rounded-lg">
            <p className="text-xs font-semibold text-muted-foreground mb-1">
              Provably Fair
            </p>
            <p className="text-xs text-muted-foreground break-all">
              Hash: {lastCompletedDraw.serverSeedHash.slice(0, 32)}...
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

interface DigitSlotProps {
  digit: number;
  isRolling: boolean;
  isRevealed: boolean;
  delay: number;
}

function DigitSlot({ digit, isRolling, isRevealed, delay }: DigitSlotProps) {
  return (
    <div
      className={`
        relative w-16 h-20 sm:w-20 sm:h-24 
        bg-gradient-to-b from-primary/10 to-primary/5
        border-2 border-primary/20 rounded-lg
        flex items-center justify-center
        overflow-hidden
        ${isRolling ? 'animate-pulse' : ''}
        ${isRevealed ? 'border-primary shadow-lg shadow-primary/20' : ''}
      `}
      style={{
        animationDelay: `${delay}ms`,
      }}
    >
      {/* Background gradient for slot machine effect */}
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-primary/5 to-transparent" />
      
      {/* Digit */}
      <span
        className={`
          text-4xl sm:text-5xl font-bold font-mono
          transition-all duration-300
          ${isRolling ? 'blur-sm scale-110' : 'blur-0 scale-100'}
          ${isRevealed ? 'text-primary scale-110' : 'text-foreground'}
        `}
      >
        {digit}
      </span>
      
      {/* Top/bottom lines for slot machine aesthetic */}
      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-b from-black/10 to-transparent" />
      <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-t from-black/10 to-transparent" />
    </div>
  );
}
