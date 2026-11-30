import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
	// Cache Components dimatikan: halaman ini membaca database dan sesi di setiap request, dan model
	// lama membuat itu dinamis secara default. Dengan Cache Components aktif, kueri DB tanpa API request
	// ikut di-prerender saat build dan datanya membeku.
	cacheComponents: false,
	partialPrefetching: false,
	turbopack: {
		rules: {
			'*.css': {
				loaders: ['@tailwindcss/turbopack'],
				as: '*.css',
			},
		},
	},
};

export default nextConfig;
