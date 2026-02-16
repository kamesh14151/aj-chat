'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from '@/components/ui/command';
import { User, Settings, Shield, Monitor, Download, LogOut, Home, Mail, Key, Search } from 'lucide-react';
import { authClient } from '@/lib/auth-client';
import { toast } from 'sonner';

export function AccountCommandMenu() {
  const [open, setOpen] = React.useState(false);
  const router = useRouter();

  React.useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((open) => !open);
      }
    };

    document.addEventListener('keydown', down);
    return () => document.removeEventListener('keydown', down);
  }, []);

  const runCommand = React.useCallback((command: () => void) => {
    setOpen(false);
    command();
  }, []);

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-2 h-8 px-3 rounded-md border border-input bg-transparent hover:bg-accent hover:text-accent-foreground transition-colors"
        aria-label="Open command menu"
      >
        <Search className="h-3.5 w-3.5 text-muted-foreground" />
        <kbd className="hidden sm:inline-flex h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground opacity-100">
          <span className="text-xs">⌘</span>
          <span className="text-xs">K</span>
        </kbd>
      </button>

      <CommandDialog open={open} onOpenChange={setOpen}>
        <CommandInput placeholder="Search..." />
        <CommandList>
          <CommandEmpty>No results found.</CommandEmpty>
          
          <CommandGroup heading="Account">
            <CommandItem
              onSelect={() => runCommand(() => router.push('/settings/account'))}
            >
              <User className="mr-2 h-4 w-4" />
              <span>View Account</span>
            </CommandItem>
            <CommandItem
              onSelect={() => runCommand(() => {
                toast.info('This feature will be available soon');
              })}
            >
              <User className="mr-2 h-4 w-4" />
              <span>Update Name</span>
            </CommandItem>
            <CommandItem
              onSelect={() => runCommand(() => {
                toast.info('This feature will be available soon');
              })}
            >
              <Mail className="mr-2 h-4 w-4" />
              <span>Update Email</span>
            </CommandItem>
          </CommandGroup>

          <CommandSeparator />

          <CommandGroup heading="Security">
            <CommandItem
              onSelect={() => runCommand(() => {
                router.push('/settings/account#security');
              })}
            >
              <Key className="mr-2 h-4 w-4" />
              <span>Set Password</span>
            </CommandItem>
            <CommandItem
              onSelect={() => runCommand(() => {
                toast.info('This feature will be available soon');
              })}
            >
              <Shield className="mr-2 h-4 w-4" />
              <span>Enable MFA</span>
            </CommandItem>
          </CommandGroup>

          <CommandSeparator />

          <CommandGroup heading="Sessions">
            <CommandItem
              onSelect={() => runCommand(() => {
                router.push('/settings/account#sessions');
              })}
            >
              <Monitor className="mr-2 h-4 w-4" />
              <span>View Sessions</span>
            </CommandItem>
          </CommandGroup>

          <CommandSeparator />

          <CommandGroup heading="Data">
            <CommandItem
              onSelect={async () => runCommand(async () => {
                try {
                  const response = await fetch('/api/account/download-data');
                  if (!response.ok) throw new Error('Failed to download data');
                  
                  const blob = await response.blob();
                  const url = window.URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `account-data-${new Date().toISOString().split('T')[0]}.json`;
                  document.body.appendChild(a);
                  a.click();
                  window.URL.revokeObjectURL(url);
                  document.body.removeChild(a);
                  
                  toast.success('Data downloaded successfully');
                } catch (error) {
                  console.error('Error downloading data:', error);
                  toast.error('Failed to download data');
                }
              })}
            >
              <Download className="mr-2 h-4 w-4" />
              <span>Download Data</span>
            </CommandItem>
          </CommandGroup>

          <CommandSeparator />

          <CommandGroup heading="Navigation">
            <CommandItem
              onSelect={() => runCommand(() => router.push('/'))}
            >
              <Home className="mr-2 h-4 w-4" />
              <span>Go Home</span>
            </CommandItem>
            <CommandItem
              onSelect={() => runCommand(() => router.push('/settings'))}
            >
              <Settings className="mr-2 h-4 w-4" />
              <span>Settings</span>
            </CommandItem>
            <CommandItem
              onSelect={async () => runCommand(async () => {
                try {
                  await authClient.signOut();
                  toast.success('Signed out successfully');
                  router.push('/sign-in');
                } catch (error) {
                  console.error('Sign out error:', error);
                  toast.error('Failed to sign out');
                }
              })}
            >
              <LogOut className="mr-2 h-4 w-4" />
              <span>Sign Out</span>
            </CommandItem>
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </>
  );
}
