import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Download, BarChart } from "lucide-react";
import { ChartData } from "@/types/faucet";

export function ClaimsChart() {
  const [period, setPeriod] = useState("7");

  const { data: chartData, isLoading } = useQuery<ChartData[]>({
    queryKey: ['/api/stats/chart', period],
    queryFn: async () => {
      const response = await fetch(`/api/stats/chart?days=${period}`);
      if (!response.ok) {
        throw new Error('Failed to fetch chart data');
      }
      return response.json();
    },
    refetchInterval: 1000, // Refresh every second
  });

  const handleExport = () => {
    if (!chartData) return;
    
    const csvContent = [
      ['Date', 'Claims', 'Unique Wallets', 'Tokens Distributed'],
      ...chartData.map(item => [
        item.date,
        item.totalClaims.toString(),
        item.uniqueWallets.toString(),
        item.tokensDistributed,
      ])
    ].map(row => row.join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `faucet-stats-${period}days.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  return (
    <Card className="bg-card shadow-sm">
      <CardContent className="p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold text-foreground">Claims Activity</h3>
          <div className="flex items-center space-x-4">
            <Select value={period} onValueChange={setPeriod}>
              <SelectTrigger className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="7">Last 7 days</SelectItem>
                <SelectItem value="30">Last 30 days</SelectItem>
                <SelectItem value="90">Last 90 days</SelectItem>
              </SelectContent>
            </Select>
            <Button
              variant="secondary"
              size="sm"
              onClick={handleExport}
              disabled={!chartData}
              data-testid="button-export-data"
            >
              <Download className="w-4 h-4 mr-1" />
              Export
            </Button>
          </div>
        </div>
        
        <div className="flex items-center space-x-2 text-sm text-muted-foreground mb-4">
          <div className="flex items-center">
            <div className="w-3 h-3 bg-primary rounded-sm mr-2"></div>
            <span>Daily Claims</span>
          </div>
        </div>

        {isLoading ? (
          <div className="h-80 bg-muted rounded-lg flex items-center justify-center">
            <div className="text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
              <p className="text-muted-foreground">Loading chart data...</p>
            </div>
          </div>
        ) : chartData && chartData.length > 0 ? (
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis 
                  dataKey="date" 
                  stroke="hsl(var(--muted-foreground))"
                  fontSize={12}
                />
                <YAxis 
                  stroke="hsl(var(--muted-foreground))"
                  fontSize={12}
                />
                <Tooltip 
                  contentStyle={{
                    backgroundColor: 'hsl(var(--card))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '8px',
                  }}
                />
                <Line 
                  type="monotone" 
                  dataKey="totalClaims" 
                  stroke="hsl(var(--primary))" 
                  strokeWidth={2}
                  dot={{ fill: 'hsl(var(--primary))' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="h-80 bg-muted rounded-lg flex items-center justify-center">
            <div className="text-center">
              <BarChart className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">No data available</p>
              <p className="text-sm text-muted-foreground">Claims data will appear here once available</p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
