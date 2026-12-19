'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { Loader2, CheckCircle, XCircle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { CONNECTOR_CONFIGS, CONNECTOR_ICONS, type ConnectorProvider } from '@/lib/connector-configs';
import { getCurrentUser, getConnectorSyncStatusAction } from '@/app/actions';

export default function ConnectorCallbackPage() {
  const router = useRouter();
  const params = useParams();
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('Processing connection...');

  const provider = params.provider as ConnectorProvider;
  const providerConfig = CONNECTOR_CONFIGS[provider];

  useEffect(() => {
    const processCallback = async () => {
      try {
        if (!providerConfig) {
          setStatus('error');
          setMessage('Invalid provider');
          return;
        }

        // Get current user to verify authentication
        const user = await getCurrentUser();
        if (!user) {
          setStatus('error');
          setMessage('Authentication required');
          return;
        }

        const params = new URLSearchParams(window.location.search);
        if (params.get('error')) {
          setStatus('error');
          setMessage(params.get('error_description') || 'Authorization was denied or failed');
          return;
        }

        setMessage(`Connecting to ${providerConfig.name}...`);

        // Verify the connection actually exists instead of assuming success.
        let verified = false;
        for (let attempt = 0; attempt < 5 && !verified; attempt++) {
          await new Promise((resolve) => setTimeout(resolve, 1500));
          const result = await getConnectorSyncStatusAction(provider);
          verified = !!(result.success && result.status?.isConnected);
        }
        if (!verified) {
          setStatus('error');
          setMessage(`${providerConfig.name} did not finish connecting. Please try again from Settings.`);
          return;
        }

        setStatus('success');
        setMessage(`${providerConfig.name} connected successfully!`);

        // Redirect to settings connectors tab after a short delay
        setTimeout(() => {
          router.push('/settings?tab=connectors');
        }, 2000);
      } catch (error) {
        console.error('Callback processing error:', error);
        setStatus('error');
        setMessage('Failed to process authorization');
      }
    };

    if (provider && providerConfig) {
      processCallback();
    } else {
      setStatus('error');
      setMessage('Invalid connector provider');
    }
  }, [router, provider, providerConfig]);

  const handleReturnToSettings = () => {
    router.push('/settings?tab=connectors');
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="flex items-center justify-center gap-2">
            {status === 'loading' && <Loader2 className="h-5 w-5 animate-spin" />}
            {status === 'success' && <CheckCircle className="h-5 w-5 text-green-500" />}
            {status === 'error' && <XCircle className="h-5 w-5 text-red-500" />}
            {providerConfig ? (
              <span className="flex items-center gap-2">
                {(() => {
                  const IconComponent = CONNECTOR_ICONS[providerConfig.icon as keyof typeof CONNECTOR_ICONS];
                  return IconComponent ? <IconComponent className="h-5 w-5" /> : null;
                })()}
                {providerConfig.name}
              </span>
            ) : (
              'Connector Authorization'
            )}
          </CardTitle>
        </CardHeader>
        <CardContent className="text-center space-y-4">
          <p className="text-sm text-muted-foreground">{message}</p>

          {status === 'error' && (
            <Button onClick={handleReturnToSettings} className="w-full">
              Return to Settings
            </Button>
          )}

          {status === 'success' && <p className="text-xs text-muted-foreground">Redirecting to settings...</p>}
        </CardContent>
      </Card>
    </div>
  );
}
