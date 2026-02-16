'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, Cell } from 'recharts';
import { TrendingUp, BarChart3, Calendar } from 'lucide-react';

interface ChartData {
  date: string;
  tickets: number;
  revenue: number;
}

interface NumberHeatmapData {
  number: string;
  count: number;
}

export function Charts() {
  const [ticketData, setTicketData] = useState<ChartData[]>([]);
  const [heatmapData, setHeatmapData] = useState<NumberHeatmapData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  
  useEffect(() => {
    fetchChartData();
  }, []);
  
  const fetchChartData = async () => {
    try {
      // Fetch draw history for ticket trends
      const res = await fetch('/api/draw/history?limit=30');
      if (res.ok) {
        const data = await res.json();
        
        // Process for chart
        const chartData = data.draws
          .filter((d: any) => d.status === 'COMPLETED')
          .slice(0, 14)
          .reverse()
          .map((draw: any) => ({
            date: new Date(draw.drawDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
            tickets: draw.ticketCount,
            revenue: draw.totalSales / 100,
          }));
        
        setTicketData(chartData);
        
        // Generate number heatmap data (mock for now, would come from API)
        const heatmap = generateNumberHeatmap();
        setHeatmapData(heatmap);
      }
    } catch (error) {
      console.error('Failed to fetch chart data:', error);
    } finally {
      setIsLoading(false);
    }
  };
  
  const generateNumberHeatmap = (): NumberHeatmapData[] => {
    // Generate sample heatmap data
    // In production, this would come from the backend
    const data: NumberHeatmapData[] = [];
    const popularNumbers = [7777, 1234, 0000, 1111, 9999, 5555, 777, 1313, 1000, 2024];
    
    for (let i = 0; i < 100; i++) {
      const num = Math.floor(Math.random() * 10000);
      const isPopular = popularNumbers.includes(num);
      data.push({
        number: num.toString().padStart(4, '0'),
        count: isPopular ? Math.floor(Math.random() * 50) + 20 : Math.floor(Math.random() * 10),
      });
    }
    
    return data.sort((a, b) => b.count - a.count).slice(0, 50);
  };
  
  const getHeatmapColor = (count: number) => {
    if (count >= 30) return '#ef4444'; // red-500
    if (count >= 20) return '#f97316'; // orange-500
    if (count >= 10) return '#eab308'; // yellow-500
    if (count >= 5) return '#22c55e';  // green-500
    return '#3b82f6';                  // blue-500
  };
  
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="h-80 animate-pulse bg-muted" />
        <Card className="h-80 animate-pulse bg-muted" />
      </div>
    );
  }
  
  return (
    <Tabs defaultValue="tickets" className="w-full">
      <TabsList className="mb-4">
        <TabsTrigger value="tickets" className="gap-2">
          <TrendingUp className="h-4 w-4" />
          Tickets Over Time
        </TabsTrigger>
        <TabsTrigger value="revenue" className="gap-2">
          <BarChart3 className="h-4 w-4" />
          Revenue
        </TabsTrigger>
        <TabsTrigger value="heatmap" className="gap-2">
          <Calendar className="h-4 w-4" />
          Popular Numbers
        </TabsTrigger>
      </TabsList>
      
      <TabsContent value="tickets">
        <Card>
          <CardHeader>
            <CardTitle>Tickets Sold Per Draw</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={ticketData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis 
                    dataKey="date" 
                    tick={{ fontSize: 12 }}
                    interval="preserveStartEnd"
                  />
                  <YAxis />
                  <Tooltip 
                    formatter={(value: number) => [`${value} tickets`, 'Tickets']}
                    contentStyle={{ borderRadius: '8px' }}
                  />
                  <Bar dataKey="tickets" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </TabsContent>
      
      <TabsContent value="revenue">
        <Card>
          <CardHeader>
            <CardTitle>Revenue Per Draw</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={ticketData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis 
                    dataKey="date" 
                    tick={{ fontSize: 12 }}
                    interval="preserveStartEnd"
                  />
                  <YAxis 
                    tickFormatter={(value) => `$${value}`}
                  />
                  <Tooltip 
                    formatter={(value: number) => [`$${value.toFixed(2)}`, 'Revenue']}
                    contentStyle={{ borderRadius: '8px' }}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="revenue" 
                    stroke="#22c55e" 
                    strokeWidth={2}
                    dot={{ fill: '#22c55e', strokeWidth: 2 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </TabsContent>
      
      <TabsContent value="heatmap">
        <Card>
          <CardHeader>
            <CardTitle>Most Popular Numbers</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart 
                  data={heatmapData.slice(0, 20)} 
                  layout="vertical"
                  margin={{ left: 50 }}
                >
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" />
                  <YAxis 
                    type="category" 
                    dataKey="number"
                    tick={{ fontSize: 12, fontFamily: 'monospace' }}
                    width={50}
                  />
                  <Tooltip 
                    formatter={(value: number) => [`${value} tickets`, 'Count']}
                    contentStyle={{ borderRadius: '8px' }}
                  />
                  <Bar dataKey="count" radius={[0, 4, 4, 0]}>
                    {heatmapData.slice(0, 20).map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={getHeatmapColor(entry.count)} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            
            {/* Legend */}
            <div className="flex flex-wrap justify-center gap-4 mt-4 text-xs">
              <div className="flex items-center gap-1">
                <div className="w-3 h-3 rounded bg-red-500" />
                <span>Very Popular (30+)</span>
              </div>
              <div className="flex items-center gap-1">
                <div className="w-3 h-3 rounded bg-orange-500" />
                <span>Popular (20-29)</span>
              </div>
              <div className="flex items-center gap-1">
                <div className="w-3 h-3 rounded bg-yellow-500" />
                <span>Common (10-19)</span>
              </div>
              <div className="flex items-center gap-1">
                <div className="w-3 h-3 rounded bg-green-500" />
                <span>Occasional (5-9)</span>
              </div>
              <div className="flex items-center gap-1">
                <div className="w-3 h-3 rounded bg-blue-500" />
                <span>Rare (&lt;5)</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </TabsContent>
    </Tabs>
  );
}
