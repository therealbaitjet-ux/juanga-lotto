'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import { useLottoStore } from '@/store/lottoStore';
import { CountdownTimer } from '@/components/player/CountdownTimer';
import { TicketPurchase } from '@/components/player/TicketPurchase';
import { MyTickets } from '@/components/player/MyTickets';
import { DrawAnimation } from '@/components/player/DrawAnimation';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  Trophy, 
  Clock, 
  Info, 
  DollarSign, 
  Shield, 
  AlertTriangle,
  User
} from 'lucide-react';

export function PlayerLayout() {
  const { data: session, status } = useSession();
  const { 
    currentDraw, 
    recentDraws, 
    demoBalance, 
    isDemoMode, 
    setDemoMode, 
    refreshData 
  } = useLottoStore();
  
  const [nextDrawTime, setNextDrawTime] = useState<Date | null>(null);
  
  useEffect(() => {
    refreshData();
    
    // Calculate next draw time
    const now = new Date();
    const etNow = new Date(now.toLocaleString('en-US', { timeZone: 'America/New_York' }));
    const currentHour = etNow.getHours();
    
    let nextHour: number;
    let daysToAdd = 0;
    
    if (currentHour < 16) {
      nextHour = 16;
    } else if (currentHour < 20) {
      nextHour = 20;
    } else {
      nextHour = 16;
      daysToAdd = 1;
    }
    
    const nextDraw = new Date(etNow);
    nextDraw.setHours(nextHour, 0, 0, 0);
    nextDraw.setDate(nextDraw.getDate() + daysToAdd);
    
    setNextDrawTime(new Date(nextDraw.toLocaleString('en-US', { timeZone: 'UTC' })));
  }, [refreshData]);
  
  const lastWinningNumber = recentDraws.find(d => d.status === 'COMPLETED')?.winningNumber;
  
  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted/20">
      {/* Header */}
      <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Trophy className="h-8 w-8 text-primary" />
              <div>
                <h1 className="text-2xl font-bold">Juanga Lotto</h1>
                <p className="text-xs text-muted-foreground">4-Digit Daily Lottery</p>
              </div>
            </div>
            
            <div className="flex items-center gap-4">
              {/* Mode Toggle */}
              <div className="flex items-center gap-2">
                <Badge variant={isDemoMode ? 'secondary' : 'default'}>
                  {isDemoMode ? 'DEMO' : 'REAL'}
                </Badge>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setDemoMode(!isDemoMode)}
                >
                  Switch
                </Button>
              </div>
              
              {/* Balance */}
              <div className="hidden sm:flex items-center gap-2 px-3 py-1 bg-muted rounded-lg">
                <DollarSign className="h-4 w-4 text-muted-foreground" />
                <span className="font-semibold">
                  ${(demoBalance / 100).toFixed(2)}
                </span>
              </div>
              
              {/* User */}
              {session?.user ? (
                <div className="flex items-center gap-2">
                  <User className="h-5 w-5 text-muted-foreground" />
                  <span className="hidden sm:inline text-sm">{session.user.email}</span>
                </div>
              ) : (
                <Button size="sm" variant="outline">Sign In</Button>
              )}
            </div>
          </div>
        </div>
      </header>
      
      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        {/* Alerts */}
        {isDemoMode && (
          <Alert className="mb-6 bg-blue-50 border-blue-200">
            <Info className="h-4 w-4 text-blue-600" />
            <AlertDescription className="text-blue-800">
              You're playing in <strong>DEMO MODE</strong> with fake credits. 
              All winnings and purchases are simulated.
            </AlertDescription>
          </Alert>
        )}
        
        {!isDemoMode && (
          <Alert className="mb-6 bg-yellow-50 border-yellow-200">
            <AlertTriangle className="h-4 w-4 text-yellow-600" />
            <AlertDescription className="text-yellow-800">
              ⚠️ <strong>REAL MONEY MODE</strong> - You are using real funds. 
              Please gamble responsibly.
            </AlertDescription>
          </Alert>
        )}
        
        {/* Hero Section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          {/* Countdown */}
          <Card className="lg:col-span-2">
            <CardContent className="p-6">
              {nextDrawTime && (
                <CountdownTimer 
                  targetTime={nextDrawTime}
                  onComplete={() => refreshData()}
                />
              )}
            </CardContent>
          </Card>
          
          {/* Last Winner */}
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center gap-2 mb-2">
                <Clock className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm text-muted-foreground">Last Winning Number</span>
              </div>
              {lastWinningNumber !== undefined ? (
                <div className="text-center">
                  <span className="text-5xl font-bold font-mono text-primary">
                    {lastWinningNumber?.toString().padStart(4, '0') || '????'}
                  </span>
                </div>
              ) : (
                <div className="text-center text-muted-foreground">
                  No draws completed yet
                </div>
              )}
            </CardContent>
          </Card>
        </div>
        
        {/* Game Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <TicketPurchase />
          <DrawAnimation onComplete={() => refreshData()} />
        </div>
        
        {/* Tickets Section */}
        <div className="max-w-2xl">
          <MyTickets />
        </div>
        
        {/* Footer Info */}
        <footer className="mt-12 pt-8 border-t">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-sm text-muted-foreground">
            <div>
              <h4 className="font-semibold text-foreground mb-2 flex items-center gap-2">
                <Shield className="h-4 w-4" />
                Provably Fair
              </h4>
              <p>
                Our draws use a commit-reveal system with cryptographic hashing. 
                The server seed hash is published before each draw.
              </p>
            </div>
            <div>
              <h4 className="font-semibold text-foreground mb-2 flex items-center gap-2">
                <Clock className="h-4 w-4" />
                Draw Schedule
              </h4>
              <p>
                Draws occur daily at 4:00 PM and 8:00 PM Eastern Time. 
                All times are automatically adjusted for Daylight Saving Time.
              </p>
            </div>
            <div>
              <h4 className="font-semibold text-foreground mb-2 flex items-center gap-2">
                <Trophy className="h-4 w-4" />
                Payouts
              </h4>
              <p>
                Win 5000x your ticket price with an exact match! 
                All prizes are paid out automatically after each draw.
              </p>
            </div>
          </div>
          
          {/* Legal Notice */}
          <div className="mt-8 p-4 bg-muted rounded-lg text-xs text-muted-foreground">
            <p className="font-semibold mb-1">Legal Notice:</p>
            <p>
              This is a demonstration application. Running a real-money lottery requires 
              proper licensing and compliance with local gambling regulations. By using 
              this application, you acknowledge that you are of legal gambling age in your 
              jurisdiction. Please gamble responsibly.
            </p>
          </div>
        </footer>
      </main>
    </div>
  );
}
