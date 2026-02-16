'use client';

import { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import { useUser } from '@/contexts/user-context';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { authClient } from '@/lib/auth-client';
import { format } from 'date-fns';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Loader2, Trash2, Download, MapPin, Monitor, Shield, Key, Mail, Calendar } from 'lucide-react';
import { SidebarLayout } from '@/components/sidebar-layout';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { ThemeSwitcher } from '@/components/theme-switcher';
import { AccountCommandMenu } from '@/components/account-command-menu';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

// Dynamically import SessionMap to avoid SSR issues with Leaflet
const SessionMap = dynamic(() => import('@/components/session-map').then(mod => mod.SessionMap), {
  ssr: false,
  loading: () => <div className="h-[300px] bg-muted animate-pulse rounded-lg" />,
});

interface Session {
  id: string;
  userId: string;
  expiresAt: Date;
  token: string;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: Date;
  updatedAt: Date;
}

interface SessionWithLocation extends Session {
  location?: {
    city: string;
    region: string;
    country: string;
    timezone: string;
  };
}

interface Account {
  id: string;
  accountId: string;
  providerId: string;
  userId: string;
  createdAt: Date;
}

export default function AccountPage() {
  const { user, isLoading } = useUser();
  const [sessions, setSessions] = useState<SessionWithLocation[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loadingSessions, setLoadingSessions] = useState(true);
  const [loadingAccounts, setLoadingAccounts] = useState(true);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [sessionToView, setSessionToView] = useState<SessionWithLocation | null>(null);

  // Fetch sessions
  useEffect(() => {
    if (user?.id) {
      fetchSessions();
      fetchAccounts();
    }
  }, [user?.id]);

  const fetchSessions = async () => {
    try {
      const response = await fetch('/api/account/sessions');
      if (!response.ok) throw new Error('Failed to fetch sessions');
      const data = await response.json();
      
      // Fetch location data for each session
      const sessionsWithLocation = await Promise.all(
        (data.sessions || []).map(async (session: Session) => {
          if (session.ipAddress) {
            try {
              const locationResponse = await fetch(
                `http://ip-api.com/json/${session.ipAddress}?fields=status,city,regionName,country,timezone`
              );
              const locationData = await locationResponse.json();
              
              if (locationData.status === 'success') {
                return {
                  ...session,
                  location: {
                    city: locationData.city || 'Unknown',
                    region: locationData.regionName || 'Unknown',
                    country: locationData.country || 'Unknown',
                    timezone: locationData.timezone || 'Unknown',
                  },
                };
              }
            } catch (error) {
              console.error('Error fetching location:', error);
            }
          }
          
          return {
            ...session,
            location: {
              city: '-',
              region: '-',
              country: '-',
              timezone: '-',
            },
          };
        })
      );
      
      setSessions(sessionsWithLocation);
    } catch (error) {
      console.error('Error fetching sessions:', error);
      toast.error('Failed to load sessions');
    } finally {
      setLoadingSessions(false);
    }
  };

  const fetchAccounts = async () => {
    try {
      const response = await fetch('/api/account/linked-accounts');
      if (!response.ok) throw new Error('Failed to fetch accounts');
      const data = await response.json();
      setAccounts(data.accounts || []);
    } catch (error) {
      console.error('Error fetching accounts:', error);
      toast.error('Failed to load linked accounts');
    } finally {
      setLoadingAccounts(false);
    }
  };

  const handleDeleteSession = async (sessionId: string) => {
    setIsDeleting(true);
    try {
      const response = await fetch(`/api/account/sessions/${sessionId}`, {
        method: 'DELETE',
      });
      
      if (!response.ok) throw new Error('Failed to delete session');
      
      toast.success('Session deleted successfully');
      fetchSessions();
      setDeleteDialogOpen(false);
    } catch (error) {
      console.error('Error deleting session:', error);
      toast.error('Failed to delete session');
    } finally {
      setIsDeleting(false);
      setSelectedSessionId(null);
    }
  };

  const handleDeleteAccount = async () => {
    if (!confirm('Are you sure you want to delete your account? This action cannot be undone.')) {
      return;
    }

    try {
      const response = await fetch('/api/account/delete', {
        method: 'DELETE',
      });
      
      if (!response.ok) throw new Error('Failed to delete account');
      
      toast.success('Account deleted successfully');
      // Sign out and redirect
      await authClient.signOut();
      window.location.href = '/';
    } catch (error) {
      console.error('Error deleting account:', error);
      toast.error('Failed to delete account');
    }
  };

  const handleDownloadData = async () => {
    try {
      const response = await fetch('/api/account/download-data');
      if (!response.ok) throw new Error('Failed to download data');
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `account-data-${format(new Date(), 'yyyy-MM-dd')}.json`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      
      toast.success('Data downloaded successfully');
    } catch (error) {
      console.error('Error downloading data:', error);
      toast.error('Failed to download data');
    }
  };

  const parseUserAgent = (userAgent: string | null) => {
    if (!userAgent) return 'Unknown Browser';
    
    if (userAgent.includes('Chrome') && !userAgent.includes('Edg')) return '🌐 Chrome';
    if (userAgent.includes('Edg')) return '🌊 Edge';
    if (userAgent.includes('Firefox')) return '🦊 Firefox';
    if (userAgent.includes('Safari') && !userAgent.includes('Chrome')) return '🧭 Safari';
    if (userAgent.includes('Opera') || userAgent.includes('OPR')) return '🎭 Opera';
    
    return '🖥️ Browser';
  };

  const getProviderIcon = (providerId: string) => {
    switch (providerId.toLowerCase()) {
      case 'google':
        return '🔍';
      case 'github':
        return '🐙';
      case 'twitter':
      case 'x':
        return '𝕏';
      case 'microsoft':
        return '🪟';
      case 'apple':
        return '🍎';
      default:
        return '🔗';
    }
  };

  const getProviderName = (providerId: string) => {
    const names: Record<string, string> = {
      google: 'Google',
      github: 'GitHub',
      twitter: 'X (Twitter)',
      x: 'X (Twitter)',
      microsoft: 'Microsoft',
      apple: 'Apple',
    };
    return names[providerId.toLowerCase()] || providerId;
  };

  if (isLoading) {
    return (
      <SidebarLayout>
        <div className="flex h-screen items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      </SidebarLayout>
    );
  }

  return (
    <SidebarLayout>
      <div className="w-full min-h-screen bg-background">
        {/* Header */}
        <header className="sticky top-0 z-10 bg-background/95 backdrop-blur supports-backdrop-filter:bg-background/60 border-b">
          <div className="flex h-14 items-center justify-between px-4">
            <div className="flex items-center gap-3">
              <div className="md:hidden">
                <SidebarTrigger />
              </div>
              <h1 className="text-lg font-semibold">Account Settings</h1>
            </div>
            <div className="flex items-center gap-3">
              <AccountCommandMenu />
              <ThemeSwitcher />
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="max-w-5xl mx-auto p-4 md:p-6 space-y-6">
          {/* Account Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Mail className="h-5 w-5" />
                Your account
              </CardTitle>
              <CardDescription>Manage your account information.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center gap-4">
                <Avatar className="h-16 w-16">
                  <AvatarImage src={user?.image || ''} />
                  <AvatarFallback>
                    {user?.name
                      ? user.name
                          .split(' ')
                          .map((n: string) => n[0])
                          .join('')
                          .toUpperCase()
                      : 'U'}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1">
                  <h3 className="font-semibold text-lg">{user?.name}</h3>
                  <p className="text-sm text-muted-foreground">{user?.email}</p>
                </div>
              </div>

              <Separator />

              <div className="grid gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="name">Full name</Label>
                  <div className="flex gap-2">
                    <Input id="name" defaultValue={user?.name || ''} disabled />
                    <Button variant="outline" size="sm">
                      Edit name
                    </Button>
                  </div>
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="email">Email</Label>
                  <div className="flex gap-2">
                    <Input id="email" defaultValue={user?.email || ''} disabled />
                    <Button variant="outline" size="sm">
                      Update email
                    </Button>
                  </div>
                </div>

                <div className="grid gap-2">
                  <Label>Account created</Label>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Calendar className="h-4 w-4" />
                    {user?.createdAt ? format(new Date(user.createdAt), 'MMM dd, yyyy') : 'Unknown'}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Sign-in Methods */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Key className="h-5 w-5" />
                Sign-in methods
              </CardTitle>
              <CardDescription>
                Manage your ways of logging into xAI & Grok.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {loadingAccounts ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin" />
                </div>
              ) : (
                <>
                  {/* Email and Password */}
                  <div className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-full bg-muted flex items-center justify-center">
                        ✉️
                      </div>
                      <div>
                        <p className="font-medium">Email and password</p>
                        <p className="text-sm text-muted-foreground">Enable login with email</p>
                      </div>
                    </div>
                    <Button variant="outline" size="sm">
                      Enable
                    </Button>
                  </div>

                  {/* OAuth Providers */}
                  {accounts.length > 0 ? (
                    accounts.map((account) => (
                      <div key={account.id} className="flex items-center justify-between p-4 border rounded-lg">
                        <div className="flex items-center gap-3">
                          <div className="h-10 w-10 rounded-full bg-muted flex items-center justify-center text-xl">
                            {getProviderIcon(account.providerId)}
                          </div>
                          <div>
                            <p className="font-medium">{getProviderName(account.providerId)}</p>
                            <p className="text-sm text-muted-foreground">{user?.email}</p>
                          </div>
                        </div>
                        <Button variant="outline" size="sm">
                          Disable
                        </Button>
                      </div>
                    ))
                  ) : null}

                  {/* Available Providers to Connect */}
                  {['twitter', 'apple'].map((provider) => {
                    const isConnected = accounts.some((acc) => acc.providerId.toLowerCase() === provider);
                    if (isConnected) return null;
                    
                    return (
                      <div key={provider} className="flex items-center justify-between p-4 border rounded-lg">
                        <div className="flex items-center gap-3">
                          <div className="h-10 w-10 rounded-full bg-muted flex items-center justify-center text-xl">
                            {getProviderIcon(provider)}
                          </div>
                          <div>
                            <p className="font-medium">{getProviderName(provider)}</p>
                            <p className="text-sm text-muted-foreground">
                              Connect your {getProviderName(provider)} account
                            </p>
                          </div>
                        </div>
                        <Button variant="outline" size="sm">
                          Connect
                        </Button>
                      </div>
                    );
                  })}
                </>
              )}
            </CardContent>
          </Card>

          {/* Security */}
          <Card id="security">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5" />
                Account security
              </CardTitle>
              <CardDescription>Manage your account security below.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between p-4 border rounded-lg">
                <div>
                  <p className="font-medium">Login with password</p>
                  <p className="text-sm text-muted-foreground">Manage the password for your account.</p>
                </div>
                <Button variant="outline" size="sm">
                  Set password
                </Button>
              </div>

              <div className="flex items-center justify-between p-4 border rounded-lg">
                <div>
                  <p className="font-medium">Multi-factor authentication</p>
                  <p className="text-sm text-muted-foreground">
                    Secure your account with a second factor of authentication.
                  </p>
                </div>
                <Button variant="outline" size="sm">
                  Enable MFA
                </Button>
              </div>

              <div className="flex items-center justify-between p-4 border rounded-lg opacity-50">
                <div>
                  <p className="font-medium">Recovery codes</p>
                  <p className="text-sm text-muted-foreground">
                    You need to have at least one multi-factor method enabled to generate recovery codes.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Sessions */}
          <Card id="sessions">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Monitor className="h-5 w-5" />
                Your sessions
              </CardTitle>
              <CardDescription>Manage your active sessions below.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {loadingSessions ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin" />
                </div>
              ) : sessions.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-8">No active sessions</p>
              ) : (
                <>
                  {/* Current Session */}
                  {sessions[0] && (
                    <div>
                      <h3 className="font-semibold mb-4">Current session</h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* Map */}
                        <div className="h-[250px] rounded-lg overflow-hidden border">
                          <SessionMap
                            city={sessions[0].location?.city}
                            region={sessions[0].location?.region}
                            country={sessions[0].location?.country}
                            ipAddress={sessions[0].ipAddress || undefined}
                          />
                        </div>

                        {/* Session Details */}
                        <div className="space-y-3">
                          <div className="flex justify-between py-2 border-b">
                            <span className="text-sm text-muted-foreground">City</span>
                            <span className="text-sm font-medium">{sessions[0].location?.city || '-'}</span>
                          </div>
                          <div className="flex justify-between py-2 border-b">
                            <span className="text-sm text-muted-foreground">Region</span>
                            <span className="text-sm font-medium">{sessions[0].location?.region || '-'}</span>
                          </div>
                          <div className="flex justify-between py-2 border-b">
                            <span className="text-sm text-muted-foreground">Country</span>
                            <span className="text-sm font-medium">{sessions[0].location?.country || '-'}</span>
                          </div>
                          <div className="flex justify-between py-2 border-b">
                            <span className="text-sm text-muted-foreground">Timezone</span>
                            <span className="text-sm font-medium">{sessions[0].location?.timezone || '-'}</span>
                          </div>
                          <div className="flex justify-between py-2">
                            <span className="text-sm text-muted-foreground">IP Address</span>
                            <span className="text-sm font-medium font-mono">{sessions[0].ipAddress || '-'}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Active Sessions Table */}
                  {sessions.length > 0 && (
                    <div className="space-y-4">
                      <h3 className="font-semibold">Active sessions</h3>
                      <div className="border rounded-lg">
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Location</TableHead>
                              <TableHead>Created on</TableHead>
                              <TableHead>Expires on</TableHead>
                              <TableHead className="w-[50px]"></TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {sessions.map((session) => (
                              <TableRow key={session.id} className="cursor-pointer hover:bg-muted/50">
                                <TableCell onClick={() => setSessionToView(session)}>
                                  {session.location?.city && session.location.city !== '-' 
                                    ? session.location.city 
                                    : '-'}
                                </TableCell>
                                <TableCell onClick={() => setSessionToView(session)}>
                                  {format(new Date(session.createdAt), 'MMM dd, yyyy')}
                                </TableCell>
                                <TableCell onClick={() => setSessionToView(session)}>
                                  {format(new Date(session.expiresAt), 'MMM dd, yyyy')}
                                </TableCell>
                                <TableCell>
                                  <button
                                    className="text-muted-foreground hover:text-foreground"
                                    onClick={() => setSessionToView(session)}
                                  >
                                    →
                                  </button>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>

                      {/* Sign out of all devices */}
                      {sessions.length > 1 && (
                        <Button
                          variant="outline"
                          className="w-full"
                          onClick={() => {
                            if (confirm('Sign out of all devices except this one?')) {
                              toast.info('This feature will be available soon');
                            }
                          }}
                        >
                          Sign out of all devices
                        </Button>
                      )}
                    </div>
                  )}
                </>
              )}
            </CardContent>
          </Card>

          {/* Data Management */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Download className="h-5 w-5" />
                Your data
              </CardTitle>
              <CardDescription>Manage your personal data stored with xAI.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between p-4 border rounded-lg">
                <div>
                  <p className="font-medium">Download account data</p>
                  <p className="text-sm text-muted-foreground">
                    You can download all data associated with your account below.
                    <br />
                    This data includes everything stored in all xAI products.
                  </p>
                </div>
                <Button variant="outline" size="sm" onClick={handleDownloadData}>
                  Download
                </Button>
              </div>

              <div className="flex items-center justify-between p-4 border border-destructive/50 rounded-lg">
                <div>
                  <p className="font-medium text-destructive">Delete account</p>
                  <p className="text-sm text-muted-foreground">
                    Delete your account and associated data from the xAI platform. You can restore your
                    account, if you log in again within 30 days.
                  </p>
                </div>
                <Button variant="destructive" size="sm" onClick={handleDeleteAccount}>
                  Delete
                </Button>
              </div>
            </CardContent>
          </Card>
        </main>

        {/* Delete Session Dialog */}
        <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Delete Session</DialogTitle>
              <DialogDescription>
                Are you sure you want to delete this session? This will sign out the device.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => {
                  setDeleteDialogOpen(false);
                  setSelectedSessionId(null);
                }}
                disabled={isDeleting}
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={() => selectedSessionId && handleDeleteSession(selectedSessionId)}
                disabled={isDeleting}
              >
                {isDeleting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Deleting...
                  </>
                ) : (
                  'Delete Session'
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* View Session Dialog */}
        <Dialog open={!!sessionToView} onOpenChange={() => setSessionToView(null)}>
          <DialogContent className="max-w-3xl">
            <DialogHeader>
              <DialogTitle>Session Details</DialogTitle>
            </DialogHeader>
            {sessionToView && (
              <div className="space-y-6">
                {/* Map */}
                {sessionToView.location && (
                  <div className="h-[200px] rounded-lg overflow-hidden border">
                    <SessionMap
                      city={sessionToView.location.city}
                      region={sessionToView.location.region}
                      country={sessionToView.location.country}
                      ipAddress={sessionToView.ipAddress || undefined}
                    />
                  </div>
                )}

                {/* Location Details */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="grid gap-2">
                    <Label>City</Label>
                    <p className="text-sm">{sessionToView.location?.city || '-'}</p>
                  </div>
                  <div className="grid gap-2">
                    <Label>Region</Label>
                    <p className="text-sm">{sessionToView.location?.region || '-'}</p>
                  </div>
                  <div className="grid gap-2">
                    <Label>Country</Label>
                    <p className="text-sm">{sessionToView.location?.country || '-'}</p>
                  </div>
                  <div className="grid gap-2">
                    <Label>Timezone</Label>
                    <p className="text-sm">{sessionToView.location?.timezone || '-'}</p>
                  </div>
                </div>

                <Separator />

                {/* Session Details */}
                <div className="grid gap-4">
                  <div className="grid gap-2">
                    <Label>IP Address</Label>
                    <p className="text-sm font-mono">{sessionToView.ipAddress || 'Unknown'}</p>
                  </div>
                  <div className="grid gap-2">
                    <Label>Browser</Label>
                    <p className="text-sm">{parseUserAgent(sessionToView.userAgent)}</p>
                  </div>
                  <div className="grid gap-2">
                    <Label>Created</Label>
                    <p className="text-sm">{format(new Date(sessionToView.createdAt), 'PPpp')}</p>
                  </div>
                  <div className="grid gap-2">
                    <Label>Expires</Label>
                    <p className="text-sm">{format(new Date(sessionToView.expiresAt), 'PPpp')}</p>
                  </div>
                  {sessionToView.userAgent && (
                    <div className="grid gap-2">
                      <Label>User Agent</Label>
                      <p className="text-xs font-mono break-all bg-muted p-2 rounded">
                        {sessionToView.userAgent}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}
            <DialogFooter className="gap-2">
              {sessionToView && sessionToView.id !== sessions[0]?.id && (
                <Button
                  variant="destructive"
                  onClick={() => {
                    setSessionToView(null);
                    setSelectedSessionId(sessionToView.id);
                    setDeleteDialogOpen(true);
                  }}
                >
                  Delete session
                </Button>
              )}
              <Button variant="outline" onClick={() => setSessionToView(null)}>
                Close
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </SidebarLayout>
  );
}
