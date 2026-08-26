import type { Metadata, Viewport } from 'next';
import { Mona_Sans, Noto_Sans_Mono } from 'next/font/google';
import { ConfirmProvider } from '@/components/Confirm';
import { StoreProvider } from '@/lib/store';
import './globals.css';

const mona = Mona_Sans({ subsets: ['latin'], weight: ['400', '500', '600', '700'], variable: '--font-mona' });
const notoMono = Noto_Sans_Mono({ subsets: ['latin'], weight: ['400', '500'], variable: '--font-noto-mono' });

export const metadata: Metadata = {
  title: 'Titaskib — Gestor de tarefas',
  description: 'Gestor de tarefas minimalista da equipa. Os dados ficam no seu browser.',
};

export const viewport: Viewport = { themeColor: '#0082c9' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt" className={`${mona.variable} ${notoMono.variable}`}>
      <body>
        <ConfirmProvider>
          <StoreProvider>{children}</StoreProvider>
        </ConfirmProvider>
      </body>
    </html>
  );
}
