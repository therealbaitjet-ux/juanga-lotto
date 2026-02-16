'use client';

import { useState } from 'react';
import { useLottoStore } from '@/store/lottoStore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatTicketNumber } from '@/lib/rng';
import { Loader2, Ticket, DollarSign } from 'lucide-react';

const TICKET_COSTS = [
  { value: 100, label: '$1', credits: 100 },
  { value: 500, label: '$5', credits: 500 },
  { value: 1000, label: '$10', credits: 1000 },
  { value: 5000, label: '$50', credits: 5000 },
];

export function TicketPurchase() {
  const [ticketNumber, setTicketNumber] = useState('');
  const [selectedCost, setSelectedCost] = useState(100);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  
  const { 
    demoBalance, 
    realBalance, 
    isDemoMode, 
    purchaseTicket,
    currentDraw,
  } = useLottoStore();
  
  const currentBalance = isDemoMode ? demoBalance : realBalance;
  
  const handleNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/\D/g, '').slice(0, 4);
    setTicketNumber(value);
    setError(null);
    setSuccess(false);
  };
  
  const handleRandom = () => {
    const random = Math.floor(Math.random() * 10000);
    setTicketNumber(formatTicketNumber(random));
    setError(null);
    setSuccess(false);
  };
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);
    
    const number = parseInt(ticketNumber, 10);
    
    if (isNaN(number) || number < 0 || number > 9999) {
      setError('Please enter a valid 4-digit number (0000-9999)');
      return;
    }
    
    if (!currentDraw) {
      setError('No active draw available');
      return;
    }
    
    setIsLoading(true);
    
    const result = await purchaseTicket(number, selectedCost);
    
    setIsLoading(false);
    
    if (result.success) {
      setSuccess(true);
      setTicketNumber('');
    } else {
      setError(result.error || 'Purchase failed');
    }
  };
  
  const canAfford = currentBalance >= selectedCost;
  
  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Ticket className="h-5 w-5" />
          Buy Ticket
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Ticket Number Input */}
          <div className="space-y-2">
            <Label htmlFor="ticketNumber">Your Lucky Number</Label>
            <div className="flex gap-2">
              <Input
                id="ticketNumber"
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={4}
                placeholder="0000"
                value={ticketNumber}
                onChange={handleNumberChange}
                className="text-center text-2xl font-mono tracking-widest"
                disabled={isLoading}
              />
              <Button
                type="button"
                variant="outline"
                onClick={handleRandom}
                disabled={isLoading}
              >
                Random
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              Enter a 4-digit number (0000-9999)
            </p>
          </div>
          
          {/* Cost Selection */}
          <div className="space-y-2">
            <Label>Ticket Price</Label>
            <div className="grid grid-cols-4 gap-2">
              {TICKET_COSTS.map((cost) => (
                <Button
                  key={cost.value}
                  type="button"
                  variant={selectedCost === cost.value ? 'default' : 'outline'}
                  onClick={() => setSelectedCost(cost.value)}
                  disabled={isLoading}
                  className="relative"
                >
                  {cost.label}
                  {currentBalance < cost.value && (
                    <span className="absolute -top-1 -right-1 w-2 h-2 bg-red-500 rounded-full" />
                  )}
                </Button>
              ))}
            </div>
          </div>
          
          {/* Balance Display */}
          <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
            <span className="text-sm text-muted-foreground">Your Balance</span>
            <span className="font-semibold flex items-center gap-1">
              <DollarSign className="h-4 w-4" />
              {(currentBalance / 100).toFixed(2)}
              <span className="text-xs text-muted-foreground ml-1">
                ({isDemoMode ? 'demo' : 'real'})
              </span>
            </span>
          </div>
          
          {/* Error Message */}
          {error && (
            <div className="p-3 bg-red-50 text-red-600 rounded-lg text-sm">
              {error}
            </div>
          )}
          
          {/* Success Message */}
          {success && (
            <div className="p-3 bg-green-50 text-green-600 rounded-lg text-sm">
              Ticket purchased successfully! Good luck!
            </div>
          )}
          
          {/* Submit Button */}
          <Button
            type="submit"
            className="w-full"
            disabled={isLoading || !canAfford || ticketNumber.length !== 4}
          >
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Purchasing...
              </>
            ) : !canAfford ? (
              'Insufficient Balance'
            ) : (
              `Buy Ticket for $${(selectedCost / 100).toFixed(2)}`
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
