'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { 
  Calendar, 
  Play, 
  RefreshCw, 
  Search,
  AlertTriangle,
  CheckCircle,
  Clock,
  Lock
} from 'lucide-react';

interface Draw {
  id: string;
  drawId: string;
  drawDate: string;
  timeSlot: number;
  status: 'SCHEDULED' | 'COMMITTED' | 'COMPLETED' | 'CANCELLED';
  winningNumber: number | null;
  totalTickets: number;
  totalSales: number;
  totalPayouts: number;
  serverSeedHash: string | null;
  ticketCount: number;
}

export function DrawHistory() {
  const [draws, setDraws] = useState<Draw[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [isRunningDraw, setIsRunningDraw] = useState(false);
  
  useEffect(() => {
    fetchDraws();
  }, []);
  
  const fetchDraws = async () => {
    try {
      setIsLoading(true);
      const res = await fetch('/api/draw/history?limit=50');
      if (!res.ok) throw new Error('Failed to fetch draws');
      const data = await res.json();
      setDraws(data.draws);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setIsLoading(false);
    }
  };
  
  const handleRunDraw = async (drawId?: string) => {
    if (!confirm('Are you sure you want to run this draw? This action cannot be undone.')) {
      return;
    }
    
    setIsRunningDraw(true);
    try {
      const res = await fetch('/api/draw/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ drawId }),
      });
      
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || 'Failed to run draw');
      }
      
      const data = await res.json();
      alert(`Draw completed! Winning number: ${data.draw.winningNumber?.toString().padStart(4, '0')}`);
      fetchDraws();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to run draw');
    } finally {
      setIsRunningDraw(false);
    }
  };
  
  const filteredDraws = draws.filter(draw =>
    draw.drawId.toLowerCase().includes(searchTerm.toLowerCase()) ||
    draw.winningNumber?.toString().includes(searchTerm)
  );
  
  const getStatusIcon = (status: Draw['status']) => {
    switch (status) {
      case 'COMPLETED':
        return <CheckCircle className="h-4 w-4 text-green-600" />;
      case 'COMMITTED':
        return <Lock className="h-4 w-4 text-blue-600" />;
      case 'SCHEDULED':
        return <Clock className="h-4 w-4 text-yellow-600" />;
      case 'CANCELLED':
        return <AlertTriangle className="h-4 w-4 text-red-600" />;
    }
  };
  
  const getStatusBadge = (status: Draw['status']) => {
    const variants = {
      COMPLETED: 'default',
      COMMITTED: 'secondary',
      SCHEDULED: 'outline',
      CANCELLED: 'destructive',
    };
    return <Badge variant={variants[status] as any}>{status}</Badge>;
  };
  
  return (
    <Card className="w-full">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Draw History
          </CardTitle>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => fetchDraws()}
              disabled={isLoading}
            >
              <RefreshCw className={`h-4 w-4 mr-1 ${isLoading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
            <Button
              size="sm"
              onClick={() => handleRunDraw()}
              disabled={isRunningDraw}
            >
              <Play className="h-4 w-4 mr-1" />
              Run Draw Now
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {/* Search */}
        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by draw ID or winning number..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
        
        {/* Draws Table */}
        <ScrollArea className="h-[400px]">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Draw ID</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Winner</TableHead>
                <TableHead>Tickets</TableHead>
                <TableHead>Sales</TableHead>
                <TableHead>Payouts</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredDraws.map((draw) => (
                <TableRow key={draw.id}>
                  <TableCell className="font-mono text-sm">
                    {draw.drawId}
                  </TableCell>
                  <TableCell>
                    {new Date(draw.drawDate).toLocaleDateString()}
                    <div className="text-xs text-muted-foreground">
                      {draw.timeSlot === 16 ? '4:00 PM' : '8:00 PM'} ET
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      {getStatusIcon(draw.status)}
                      {getStatusBadge(draw.status)}
                    </div>
                  </TableCell>
                  <TableCell>
                    {draw.winningNumber !== null ? (
                      <span className="font-mono font-bold text-lg">
                        {draw.winningNumber.toString().padStart(4, '0')}
                      </span>
                    ) : (
                      <span className="text-muted-foreground">-</span>
                    )}
                  </TableCell>
                  <TableCell>{draw.ticketCount}</TableCell>
                  <TableCell>${(draw.totalSales / 100).toFixed(2)}</TableCell>
                  <TableCell>
                    {draw.totalPayouts > 0 ? (
                      <span className="text-green-600">
                        ${(draw.totalPayouts / 100).toFixed(2)}
                      </span>
                    ) : (
                      '$0.00'
                    )}
                  </TableCell>
                </TableRow>
              ))}
              
              {filteredDraws.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                    No draws found
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
