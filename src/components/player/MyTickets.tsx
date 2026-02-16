'use client';

import { useEffect } from 'react';
import { useLottoStore } from '@/store/lottoStore';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Ticket, Trophy, Clock, XCircle, CheckCircle } from 'lucide-react';

const statusConfig = {
  PENDING: { color: 'bg-yellow-100 text-yellow-800', icon: Clock },
  ACTIVE: { color: 'bg-blue-100 text-blue-800', icon: Ticket },
  WON: { color: 'bg-green-100 text-green-800', icon: Trophy },
  LOST: { color: 'bg-gray-100 text-gray-800', icon: XCircle },
  EXPIRED: { color: 'bg-red-100 text-red-800', icon: XCircle },
};

export function MyTickets() {
  const { tickets, recentDraws, isLoading, refreshData } = useLottoStore();
  
  useEffect(() => {
    refreshData();
  }, [refreshData]);
  
  // Group tickets by draw
  const groupedTickets = tickets.reduce((acc, ticket) => {
    const draw = recentDraws.find(d => d.drawId === ticket.drawId);
    const groupKey = ticket.drawId;
    
    if (!acc[groupKey]) {
      acc[groupKey] = {
        drawDate: draw?.drawDate || ticket.createdAt,
        timeSlot: draw?.timeSlot || 16,
        status: draw?.status || 'SCHEDULED',
        winningNumber: draw?.winningNumber,
        tickets: [],
      };
    }
    
    acc[groupKey].tickets.push(ticket);
    return acc;
  }, {} as Record<string, {
    drawDate: string | Date;
    timeSlot: number;
    status: string;
    winningNumber: number | null | undefined;
    tickets: typeof tickets;
  }>);
  
  const sortedGroups = Object.entries(groupedTickets).sort(
    (a, b) => new Date(b[1].drawDate).getTime() - new Date(a[1].drawDate).getTime()
  );
  
  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Ticket className="h-5 w-5" />
          My Tickets
        </CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="text-center py-8 text-muted-foreground">
            Loading tickets...
          </div>
        ) : tickets.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <Ticket className="h-12 w-12 mx-auto mb-3 opacity-50" />
            <p>No tickets yet</p>
            <p className="text-sm">Buy your first ticket to get started!</p>
          </div>
        ) : (
          <ScrollArea className="h-[400px]">
            <div className="space-y-4">
              {sortedGroups.map(([drawId, group]) => (
                <DrawGroup
                  key={drawId}
                  drawId={drawId}
                  {...group}
                />
              ))}
            </div>
          </ScrollArea>
        )}
      </CardContent>
    </Card>
  );
}

interface DrawGroupProps {
  drawId: string;
  drawDate: string | Date;
  timeSlot: number;
  status: string;
  winningNumber: number | null | undefined;
  tickets: ReturnType<typeof useLottoStore>['tickets'];
}

function DrawGroup({ drawId, drawDate, timeSlot, status, winningNumber, tickets }: DrawGroupProps) {
  const date = new Date(drawDate);
  const timeLabel = timeSlot === 16 ? '4:00 PM' : '8:00 PM';
  const dateStr = date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
  
  const hasWinner = tickets.some(t => t.isWinner);
  
  return (
    <div className="border rounded-lg p-3">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <span className="font-semibold">{dateStr}</span>
          <span className="text-sm text-muted-foreground">{timeLabel}</span>
          {status === 'COMPLETED' && (
            <Badge variant="outline" className="text-xs">
              Completed
            </Badge>
          )}
        </div>
        {winningNumber !== null && winningNumber !== undefined && (
          <div className="text-sm">
            <span className="text-muted-foreground">Winner: </span>
            <span className="font-mono font-bold text-lg">
              {winningNumber.toString().padStart(4, '0')}
            </span>
          </div>
        )}
      </div>
      
      {hasWinner && (
        <div className="mb-2 p-2 bg-green-50 rounded text-green-700 text-sm flex items-center gap-2">
          <Trophy className="h-4 w-4" />
          <span>You have a winning ticket!</span>
        </div>
      )}
      
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        {tickets.map((ticket) => (
          <TicketItem key={ticket.id} ticket={ticket} />
        ))}
      </div>
    </div>
  );
}

function TicketItem({ ticket }: { ticket: ReturnType<typeof useLottoStore>['tickets'][0] }) {
  const config = statusConfig[ticket.status as keyof typeof statusConfig] || statusConfig.PENDING;
  const Icon = config.icon;
  
  return (
    <div
      className={`relative p-2 rounded border ${
        ticket.isWinner 
          ? 'border-green-500 bg-green-50' 
          : 'border-border bg-card'
      }`}
    >
      <div className="flex items-center justify-between">
        <span className="font-mono font-bold text-lg">
          {ticket.ticketNumber.toString().padStart(4, '0')}
        </span>
        <Icon className={`h-4 w-4 ${ticket.isWinner ? 'text-green-600' : 'text-muted-foreground'}`} />
      </div>
      <div className="text-xs text-muted-foreground mt-1">
        ${(ticket.cost / 100).toFixed(2)}
      </div>
      {ticket.isWinner && ticket.payoutAmount > 0 && (
        <div className="text-xs font-semibold text-green-600 mt-1">
          +${(ticket.payoutAmount / 100).toFixed(2)}
        </div>
      )}
      {ticket.status === 'ACTIVE' && (
        <Badge className={`absolute -top-1 -right-1 h-2 w-2 p-0 ${config.color}`} />
      )}
    </div>
  );
}
