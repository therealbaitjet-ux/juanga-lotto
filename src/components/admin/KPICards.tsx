'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  Ticket, 
  Users, 
  DollarSign, 
  TrendingUp,
  Activity,
  AlertTriangle
} from 'lucide-react';

interface Stats {
  totalTicketsSold: number;
  todayTicketsSold: number;
  totalRevenue: number;
  todayRevenue: number;
  totalPayouts: number;
  activePlayers: number;
  totalUsers: number;
  completedDraws: number;
  houseEdge: number;
  mode: {
    demoMode: boolean;
    realMoneyEnabled: boolean;
  };
}

export function KPICards() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  useEffect(() => {
    fetchStats();
    // Refresh every 30 seconds
    const interval = setInterval(fetchStats, 30000);
    return () => clearInterval(interval);
  }, []);
  
  const fetchStats = async () => {
    try {
      const res = await fetch('/api/admin/stats');
      if (!res.ok) throw new Error('Failed to fetch stats');
      const data = await res.json();
      setStats(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setIsLoading(false);
    }
  };
  
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => (
          <Card key={i} className="h-32 animate-pulse bg-muted" />
        ))}
      </div>
    );
  }
  
  if (error || !stats) {
    return (
      <Card className="p-6 text-center text-red-600">
        <AlertTriangle className="h-8 w-8 mx-auto mb-2" />
        <p>Failed to load statistics</p>
      </Card>
    );
  }
  
  const kpiData = [
    {
      title: 'Tickets Sold',
      value: stats.totalTicketsSold.toLocaleString(),
      subValue: `+${stats.todayTicketsSold} today`,
      icon: Ticket,
      color: 'text-blue-600',
      bgColor: 'bg-blue-50',
    },
    {
      title: 'Total Revenue',
      value: `$${(stats.totalRevenue / 100).toLocaleString()}`,
      subValue: `+$${(stats.todayRevenue / 100).toLocaleString()} today`,
      icon: DollarSign,
      color: 'text-green-600',
      bgColor: 'bg-green-50',
    },
    {
      title: 'Active Players',
      value: stats.activePlayers.toLocaleString(),
      subValue: `of ${stats.totalUsers} total users`,
      icon: Users,
      color: 'text-purple-600',
      bgColor: 'bg-purple-50',
    },
    {
      title: 'House Edge',
      value: `${stats.houseEdge.toFixed(2)}%`,
      subValue: `${stats.completedDraws} draws completed`,
      icon: TrendingUp,
      color: stats.houseEdge >= 0 ? 'text-emerald-600' : 'text-red-600',
      bgColor: stats.houseEdge >= 0 ? 'bg-emerald-50' : 'bg-red-50',
    },
  ];
  
  return (
    <div className="space-y-4">
      {/* Mode Indicator */}
      <div className="flex items-center gap-2">
        <span className="text-sm text-muted-foreground">System Mode:</span>
        <Badge variant={stats.mode.demoMode ? 'secondary' : 'default'}>
          {stats.mode.demoMode ? 'DEMO' : 'LIVE'}
        </Badge>
        {stats.mode.realMoneyEnabled && (
          <Badge variant="destructive">REAL MONEY ENABLED</Badge>
        )}
      </div>
      
      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpiData.map((kpi) => (
          <Card key={kpi.title}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">{kpi.title}</p>
                  <p className="text-2xl font-bold mt-1">{kpi.value}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {kpi.subValue}
                  </p>
                </div>
                <div className={`p-3 rounded-lg ${kpi.bgColor}`}>
                  <kpi.icon className={`h-5 w-5 ${kpi.color}`} />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
      
      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4 flex items-center gap-4">
            <div className="p-3 rounded-lg bg-orange-50">
              <Activity className="h-5 w-5 text-orange-600" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Total Payouts</p>
              <p className="text-xl font-bold">
                ${(stats.totalPayouts / 100).toLocaleString()}
              </p>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4 flex items-center gap-4">
            <div className="p-3 rounded-lg bg-cyan-50">
              <Ticket className="h-5 w-5 text-cyan-600" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Completed Draws</p>
              <p className="text-xl font-bold">{stats.completedDraws}</p>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4 flex items-center gap-4">
            <div className="p-3 rounded-lg bg-indigo-50">
              <Users className="h-5 w-5 text-indigo-600" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">User Conversion</p>
              <p className="text-xl font-bold">
                {stats.totalUsers > 0 
                  ? `${Math.round((stats.activePlayers / stats.totalUsers) * 100)}%` 
                  : '0%'}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
