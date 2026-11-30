import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import { Nav } from '@/components/nav';
import './globals.css';

const geistSans = Geist({
	variable: '--font-geist-sans',
	subsets: ['latin'],
});

const geistMono = Geist_Mono({
	variable: '--font-geist-mono',
	subsets: ['latin'],
});

export const metadata: Metadata = {
	title: 'Toko Skincare',
	description: 'Mini e-commerce skincare: produk, varian, keranjang, dan simulasi pembayaran.',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
	return (
		<html lang="id" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
			<body className="flex min-h-full flex-col bg-zinc-50 text-zinc-900">
				<Nav />
				<div className="flex flex-1 flex-col">{children}</div>
			</body>
		</html>
	);
}
