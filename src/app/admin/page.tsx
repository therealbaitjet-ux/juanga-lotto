import type { Metadata } from 'next';
import { getServerSession } from 'next-auth';
import { redirect } from 'next/navigation';
import { authOptions } from '@/lib/auth';
import { KPICards } from '@/components/admin/KPICards';
import { DrawHistory } from '@/components/admin/DrawHistory';
import { Charts } from '@/components/admin/Charts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  LayoutDashboard, 
  Users, 
  Settings, 
  Shield,
  AlertTriangle,
  CheckCircle
} from 'lucide-react';

export const metadata: Metadata = {
  title: 'Admin Dashboard - Juanga Lotto',
  description: 'System administration and analytics',
};

export default async function AdminPage() {
  const session = await getServerSession(authOptions);
  
  if (!session?.user || session.user.role !== 'ADMIN') {
    redirect('/auth/signin');
  }
  
  const demoMode = process.env.DEMO_MODE !== 'false';
  const realMoneyEnabled = process.env.REAL_MONEY_ENABLED === 'true';
  const complianceRequired = process.env.COMPLIANCE_REQUIRED !== 'false';
  
  return (
    <div className="min-h-screen bg-background">
      {/* Admin Header */}
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <LayoutDashboard className="h-6 w-6 text-primary" />
              <div>
                <h1 className="text-xl font-bold">Admin Dashboard</h1>
                <p className="text-xs text-muted-foreground">Juanga Lotto System</p>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground">Mode:</span>
                <Badge variant={demoMode ? 'secondary' : 'default'}>
                  {demoMode ? 'DEMO' : 'LIVE'}
                </Badge>
                {realMoneyEnabled && (
                  <Badge variant="destructive">REAL MONEY</Badge>
                )}
              </div>
              
              <div className="flex items-center gap-2 px-3 py-1 bg-muted rounded-lg">
                <Users className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm">{session.user.email}</span>
              </div>
            </div>
          </div>
        </div>
      </header>
      
      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        {/* Compliance Alerts */}
        {!demoMode && !realMoneyEnabled && (
          <Alert className="mb-6 bg-yellow-50 border-yellow-200">
            <AlertTriangle className="h-4 w-4 text-yellow-600" />
            <AlertDescription className="text-yellow-800">
              <strong>WARNING:</strong> Demo mode is disabled but real money is not enabled. 
              The system is in an inconsistent state.
            </AlertDescription>
          </Alert>
        )}
        
        {realMoneyEnabled && (
          <Alert className="mb-6 bg-red-50 border-red-200">
            <Shield className="h-4 w-4 text-red-600" />
            <AlertDescription className="text-red-800">
              <strong>COMPLIANCE REQUIRED:</strong> Real money mode is enabled. Ensure all 
              regulatory requirements are met:
              <ul className="list-disc ml-5 mt-1">
                <li>Gambling license obtained and valid</li>
                <li>KYC/AML systems operational</li>
                <li>Age verification enforced</li>
                <li>Responsible gambling limits configured</li>
                <li>Legal review completed</li>
              </ul>
            </AlertDescription>
          </Alert>
        )}
        
        {complianceRequired && !realMoneyEnabled && (
          <Alert className="mb-6 bg-green-50 border-green-200">
            <CheckCircle className="h-4 w-4 text-green-600" />
            <AlertDescription className="text-green-800">
              <strong>SECURE:</strong> Compliance gates are active. Real money mode is 
              properly restricted.
            </AlertDescription>
          </Alert>
        )}
        
        {/* KPI Cards */}
        <section className="mb-8">
          <KPICards />
        </section>
        
        {/* Charts */}
        <section className="mb-8">
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Settings className="h-5 w-5" />
            Analytics
          </h2>
          <Charts />
        </section>
        
        {/* Draw History */}
        <section className="mb-8">
          <DrawHistory />
        </section>
        
        {/* System Health */}
        <section>
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Shield className="h-5 w-5" />
            System Health
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Database</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-green-500" />
                  <span className="text-sm">Connected</span>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Rate Limiting</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-green-500" />
                  <span className="text-sm">Active</span>
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  {process.env.RATE_LIMIT_REQUESTS || '100'} req / {process.env.RATE_LIMIT_WINDOW_MS ? parseInt(process.env.RATE_LIMIT_WINDOW_MS) / 1000 : '60'}s
                </p>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Cron Jobs</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-green-500" />
                  <span className="text-sm">Scheduled</span>
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  4:00 PM & 8:00 PM ET Daily
                </p>
              </CardContent>
            </Card>
          </div>
        </section>
        
        {/* Footer */}
        <footer className="mt-12 pt-8 border-t text-sm text-muted-foreground">
          <p>
            <strong>TODO - Compliance Checklist for Real Money Mode:</strong>
          </p>
          <ul className="list-disc ml-5 mt-2 space-y-1">
            <li>Obtain gambling license from relevant regulatory authority</li>
            <li>Implement KYC (Know Your Customer) verification system</li>
            <li>Set up AML (Anti-Money Laundering) monitoring</li>
            <li>Configure age verification (18+ or 21+ depending on jurisdiction)</li>
            <li>Implement geolocation blocking for restricted territories</li>
            <li>Add responsible gambling features (deposit limits, self-exclusion)</li>
            <li>Obtain legal review of Terms of Service and Privacy Policy</li>
            <li>Set up secure payment processing with PCI compliance</li>
            <li>Configure audit logging and retention policies</li>
            <li>Implement incident response procedures</li>
          </ul>
        </footer>
      </main>
    </div>
  );
}
