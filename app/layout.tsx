import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import Navbar from '@/src/components/Navbar';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'SkillStage AI - Interview Coach for Pakistani Students',
  description: 'AI-powered interview practice platform for Pakistani students',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.className} min-h-screen bg-background text-foreground`}>
        <div className="container mx-auto px-4 py-8">
          <header className="mb-8">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-4xl font-bold text-primary">SkillStage AI</h1>
                <p className="text-muted-foreground mt-2">
                  AI Interview Coach for Pakistani Students
                </p>
              </div>
              <Navbar />
            </div>
          </header>
          <main className="animate-in">
            {children}
          </main>
          <footer className="mt-12 pt-8 border-t border-border text-center text-muted-foreground">
            <p>© 2024 SkillStage AI. Empowering Pakistani students for career success.</p>
          </footer>
        </div>
      </body>
    </html>
  );
}