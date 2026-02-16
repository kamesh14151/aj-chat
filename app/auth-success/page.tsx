'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, Check } from 'lucide-react';

/**
 * Post-OAuth success page that triggers email notification
 * This page is redirected to after successful social login
 */
export default function AuthSuccessPage() {
  const router = useRouter();

  useEffect(() => {
    const sendEmailNotification = async () => {
      try {
        console.log('📧 Sending post-login email notification...');
        
        // Send email notification
        const response = await fetch('/api/auth/send-email', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ type: 'login' }),
        });

        const data = await response.json();
        console.log('Email notification response:', data);

        // Redirect to home page after email is sent
        setTimeout(() => {
          router.push('/');
        }, 1000);
      } catch (error) {
        console.error('Failed to send email notification:', error);
        // Still redirect even if email fails
        router.push('/');
      }
    };

    sendEmailNotification();
  }, [router]);

  return (
    <div className="fixed inset-0 w-full h-full bg-background flex items-center justify-center p-4">
      <div className="max-w-md w-full">
        <div className="text-center space-y-6">
          {/* Animated loader */}
          <div className="relative mx-auto w-16 h-16">
            <div className="absolute inset-0 rounded-full border-4 border-muted"></div>
            <div className="absolute inset-0 rounded-full border-4 border-transparent border-t-primary animate-spin"></div>
            <Loader2 className="absolute inset-0 m-auto w-8 h-8 text-primary animate-pulse" />
          </div>

          {/* Heading */}
          <div className="space-y-2">
            <h1 className="text-2xl font-semibold tracking-tight">
              Completing sign in...
            </h1>
            <p className="text-muted-foreground">
              You'll be redirected shortly
            </p>
          </div>

          {/* Progress indicators */}
          <div className="space-y-3 pt-4">
            <div className="flex items-center gap-3 text-sm">
              <Check className="w-4 h-4 text-green-500" />
              <span className="text-muted-foreground">Authentication successful</span>
            </div>
            <div className="flex items-center gap-3 text-sm">
              <Loader2 className="w-4 h-4 animate-spin text-primary" />
              <span className="text-muted-foreground">Setting up your account...</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
