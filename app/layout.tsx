import type { Metadata } from 'next';
import localFont from 'next/font/local';
import { Header } from '@/components/site/01-header/Header';
import { Footer } from '@/components/site/04-footer/Footer';
import './globals.css';
import '@/styles/base.css';
import '@/styles/responsive.css';
import '@/styles/theme.css';

const dmSans = localFont({
  src: '../styles/fonts/dm-sans.ttf',
  weight: '100 1000',
  display: 'swap',
  variable: '--font-dm-sans',
});

export const metadata: Metadata = {
  metadataBase: new URL('https://sprincraft.online'),
  title: 'Spincraft · Aprender em movimento',
  description: 'Estude com flashcards e simulados, salve seu progresso e participe de quizzes e roletas em grupo.',
  openGraph: {
    type: 'website',
    locale: 'pt_BR',
    url: 'https://sprincraft.online/',
    siteName: 'Spincraft',
    title: 'Spincraft · Aprender em movimento',
    description: 'Quizzes, flashcards e simulados para estudar sozinho ou jogar em grupo.',
    images: [{
      url: '/social/spincraft-preview-v1.png',
      width: 1200,
      height: 630,
      type: 'image/png',
      alt: 'Spincraft — quizzes, flashcards e simulados para aprender em movimento.',
    }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Spincraft · Aprender em movimento',
    description: 'Quizzes, flashcards e simulados para estudar sozinho ou jogar em grupo.',
    images: ['/social/spincraft-preview-v1.png'],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={dmSans.variable} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: "try{document.documentElement.dataset.theme=localStorage.getItem('spincraft-theme')==='dark'?'dark':'light'}catch{}" }} /></head>
      <body>
        <a className="skip-link" href="#conteudo">Pular para o conteúdo</a>
        <Header />
        <div id="conteudo" tabIndex={-1}>{children}</div>
        <Footer />
      </body>
    </html>
  );
}
