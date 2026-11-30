import Link from 'next/link';
import { redirect } from 'next/navigation';
import { SignUpForm } from '@/components/auth/sign-up-form';
import { getSession } from '@/lib/session';

export const metadata = { title: 'Daftar - Toko Skincare' };

export default async function SignUpPage() {
	if (await getSession()) redirect('/');

	return (
		<main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 px-6 py-12">
			<h1 className="text-2xl font-semibold tracking-tight">Daftar</h1>
			<SignUpForm />
			<p className="text-sm text-zinc-600">
				Sudah punya akun?{' '}
				<Link href="/masuk" className="font-medium text-zinc-900 underline">
					Masuk
				</Link>
			</p>
		</main>
	);
}
