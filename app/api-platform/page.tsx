'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { SidebarLayout } from '@/components/sidebar-layout';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { ThemeSwitcher } from '@/components/theme-switcher';
import { Code2, Zap, Server, Globe, Rocket, MapPin, Copy, Check } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

export default function ApiPlatformPage() {
  const [copiedEndpoint, setCopiedEndpoint] = useState<string | null>(null);

  const copyToClipboard = (text: string, endpoint: string) => {
    navigator.clipboard.writeText(text);
    setCopiedEndpoint(endpoint);
    toast.success('Copied to clipboard');
    setTimeout(() => setCopiedEndpoint(null), 2000);
  };

  const curlExample = `curl -X POST "https://byte-by-aj.vercel.app/api/byte" \\
  -H "Content-Type: application/json" \\
  -d '{
    "messages": [
      {"role": "user", "content": "Hello BYTE Mini, who developed you?"}
    ],
    "model": "byte-mini"
  }'`;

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
              <h1 className="text-lg font-semibold">API Platform</h1>
            </div>
            <div className="flex items-center gap-3">
              <ThemeSwitcher />
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="max-w-5xl mx-auto p-4 md:p-6 space-y-6">
          {/* Hero Section */}
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <h2 className="text-3xl font-bold">BYTE AI Backend</h2>
              <Badge variant="secondary" className="text-xs">v1.0</Badge>
            </div>
            <p className="text-lg text-muted-foreground">
              Simplified AI API Platform - Direct access to advanced LLM models
            </p>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <span>Developed by</span>
              <span className="font-semibold text-foreground">AJ STUDIOZ</span>
            </div>
          </div>

          {/* Key Features */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Zap className="h-5 w-5" />
                Key Features
              </CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 md:grid-cols-2">
              <div className="flex gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border">
                  <Rocket className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-medium">Direct Model Talking</p>
                  <p className="text-sm text-muted-foreground">Minimal overhead between your request and the AI</p>
                </div>
              </div>

              <div className="flex gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border">
                  <Code2 className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-medium">BYTE Personality</p>
                  <p className="text-sm text-muted-foreground">Custom-tuned assistant identity</p>
                </div>
              </div>

              <div className="flex gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border">
                  <Server className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-medium">Serverless Architecture</p>
                  <p className="text-sm text-muted-foreground">Optimized for Vercel deployment</p>
                </div>
              </div>

              <div className="flex gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border">
                  <Zap className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-medium">Streaming Support</p>
                  <p className="text-sm text-muted-foreground">Real-time response via Server-Sent Events (SSE)</p>
                </div>
              </div>

              <div className="flex gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border">
                  <Globe className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-medium">OpenAI Compatible</p>
                  <p className="text-sm text-muted-foreground">Follows OpenAI chat completion format</p>
                </div>
              </div>

              <div className="flex gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border">
                  <MapPin className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-medium">South India Hosted</p>
                  <p className="text-sm text-muted-foreground">Low latency for Indian users</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* API Endpoints */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Server className="h-5 w-5" />
                API Endpoints
              </CardTitle>
              <CardDescription>Core AI Services</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between p-3 rounded-lg border bg-muted/50">
                <div className="flex items-center gap-3">
                  <Badge variant="default" className="font-mono">POST</Badge>
                  <code className="text-sm">/api/byte</code>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-muted-foreground">BYTE AI chat completion endpoint</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => copyToClipboard('/api/byte', 'byte')}
                  >
                    {copiedEndpoint === 'byte' ? (
                      <Check className="h-4 w-4 text-green-500" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </Button>
                </div>
              </div>

              <div className="flex items-center justify-between p-3 rounded-lg border bg-muted/50">
                <div className="flex items-center gap-3">
                  <Badge variant="secondary" className="font-mono">GET</Badge>
                  <code className="text-sm">/api/health</code>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-muted-foreground">Service health status</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => copyToClipboard('/api/health', 'health')}
                  >
                    {copiedEndpoint === 'health' ? (
                      <Check className="h-4 w-4 text-green-500" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Model Details */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Rocket className="h-5 w-5" />
                AI Model Details
              </CardTitle>
              <CardDescription>Our first custom-hosted model</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-3 md:grid-cols-2">
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">Model Name</p>
                  <p className="font-semibold">BYTE Mini</p>
                </div>
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">Architecture</p>
                  <p className="font-semibold">Transformer-based Neural Network</p>
                </div>
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">Parameters</p>
                  <p className="font-semibold">70 Billion</p>
                </div>
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">Developer</p>
                  <p className="font-semibold">AJ STUDIOZ</p>
                </div>
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">Region</p>
                  <p className="font-semibold">South India</p>
                </div>
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">Status</p>
                  <Badge variant="default" className="bg-green-500">Active</Badge>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Usage Example */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Code2 className="h-5 w-5" />
                Usage Example
              </CardTitle>
              <CardDescription>Try it out with cURL</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="group relative my-2 rounded-md border border-border bg-accent overflow-hidden">
                <div className="flex items-center justify-between px-4 py-2 bg-accent border-b border-border">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">bash</span>
                    <span className="text-xs text-muted-foreground">{curlExample.split('\n').length} lines</span>
                  </div>
                  <button
                    onClick={() => copyToClipboard(curlExample, 'curl')}
                    className={cn(
                      'p-1 rounded border border-border bg-background shadow-sm transition-colors touch-manipulation',
                      copiedEndpoint === 'curl' ? 'text-primary' : 'text-muted-foreground hover:text-foreground active:text-foreground',
                    )}
                    title={copiedEndpoint === 'curl' ? 'Copied!' : 'Copy code'}
                  >
                    {copiedEndpoint === 'curl' ? <Check size={12} /> : <Copy size={12} />}
                  </button>
                </div>
                <div className="relative">
                  <pre className="font-mono text-sm leading-relaxed p-4 whitespace-pre overflow-x-auto">
                    <code>{curlExample}</code>
                  </pre>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Button asChild>
                  <a href="https://byte-by-aj.vercel.app" target="_blank" rel="noopener noreferrer">
                    <Globe className="h-4 w-4 mr-2" />
                    Visit API Platform
                  </a>
                </Button>
                <Button variant="outline" asChild>
                  <a href="https://byte-by-aj.vercel.app/api/health" target="_blank" rel="noopener noreferrer">
                    <Server className="h-4 w-4 mr-2" />
                    Check Health
                  </a>
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Info Banner */}
          <div className="p-4 rounded-lg border bg-primary/5">
            <div className="flex items-start gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                <Rocket className="h-4 w-4 text-primary" />
              </div>
              <div className="flex-1 space-y-1">
                <p className="font-medium">Proprietary AI Model by AJ STUDIOZ</p>
                <p className="text-sm text-muted-foreground">
                  BYTE Mini is our proprietary large language model with 70 billion parameters, designed for high-performance conversational AI.
                  Hosted in South India for optimal latency and reliability across the region.
                </p>
              </div>
            </div>
          </div>
        </main>
      </div>
    </SidebarLayout>
  );
}
