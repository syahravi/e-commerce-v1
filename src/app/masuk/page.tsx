import Link from 'next/link';
import { redirect } from 'next/navigation';
import { SignInForm } from '@/components/auth/sign-in-form';
import { getSession } from '@/lib/session';

export const metadata = { title: 'Masuk - Toko Skincare' };

export default async function SignInPage() {
	if (await getSession()) redirect('/');

	return (
		<main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 px-6 py-12">
			<h1 className="text-2xl font-semibold tracking-tight">Masuk</h1>
			<SignInForm />
			<p className="text-sm text-zinc-600">
				Belum punya akun?{' '}
				<Link href="/daftar" className="font-medium text-zinc-900 underline">
					Daftar sebagai Pembeli
				</Link>
			</p>
			<section
				aria-label="Akun demo"
				className="rounded-md border border-zinc-200 bg-zinc-50 p-3 text-xs text-zinc-700"
			>
				<p className="mb-1 font-medium">Akun demo</p>
				<p>Admin: admin@toko.test / Admin#12345</p>
				<p>Pembeli: pembeli@toko.test / Pembeli#12345</p>
			</section>
		</main>
	);
}
