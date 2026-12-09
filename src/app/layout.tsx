import type { Metadata } from 'next';
import Script from 'next/script';
import './globals.css';

export const metadata: Metadata = {
  title: 'Sudigali Prints · 5-Step Custom Calendar Studio',
  description:
    'Design custom 8x6 and 8x4 desk calendars in 5 simple steps with Google Drive print sync.',
  icons: {
    icon: '/sudigali-logo.jpg',
    apple: '/sudigali-logo.jpg',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased bg-slate-950 text-slate-100">
        {children}
        <Script
          src="https://accounts.google.com/gsi/client"
          strategy="afterInteractive"
        />
      </body>
    </html>
  );
}
