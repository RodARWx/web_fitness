import type { Metadata, Viewport } from 'next';
import { AiCoachDrawer } from '@/components/AiCoachDrawer';
import { OfflineSyncManager } from '@/components/OfflineSyncManager';
import { ThemeSync } from '@/components/ThemeSync';
import './globals.css';

export const metadata: Metadata = {
  title: 'DuoFit — Entrenamiento en Pareja',
  description:
    'PWA de entrenamiento enfocada en rutina fija, seguridad biomecánica, adaptación multi-gimnasio y competencia justa.',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'DuoFit',
  },
};

export const viewport: Viewport = {
  themeColor: '#09090b',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es" className="dark">
      <body
        className="min-h-screen text-zinc-100 antialiased"
        style={{ backgroundColor: 'var(--app-bg, #09090b)' }}
      >
        <ThemeSync />
        <OfflineSyncManager />
        {children}
        <AiCoachDrawer />
      </body>
    </html>
  );
}
