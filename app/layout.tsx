import type { Metadata } from 'next';
import './globals.css';
import '../components/admin/admin.css';

export const metadata: Metadata = {
  title: 'DRMHUS ORGNLS. — Made for the Real Ones',
  description: 'Made for the real ones. Shop the latest DRMHUS ORGNLS. pieces.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
