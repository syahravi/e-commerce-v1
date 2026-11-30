import Link from 'next/link';
import { getSession } from '@/lib/session';
import { getCartCount } from '@/server/cart';
import { SignOutButton } from './sign-out-button';

const LINK = 'text-sm text-zinc-600 hover:text-zinc-900';

export async function Nav() {
	const session = await getSession();
	const user = session?.user;
	const cartCount = user?.role === 'buyer' ? await getCartCount(user.id) : 0;

	return (
		<header className="border-b border-zinc-200 bg-white">
			<nav className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-3 px-6 py-3">
				<Link href="/" className="font-semibold tracking-tight">
					Toko Skincare
				</Link>
				<div className="flex flex-wrap items-center gap-4">
					<Link href="/" className={LINK}>
						Katalog
					</Link>
					{user?.role === 'buyer' && (
						<>
							<Link href="/keranjang" className={LINK}>
								Keranjang{cartCount > 0 ? ` (${cartCount})` : ''}
							</Link>
							<Link href="/pesanan" className={LINK}>
								Pesanan
							</Link>
						</>
					)}
					{user?.role === 'admin' && (
						<Link href="/admin" className={LINK}>
							Admin
						</Link>
					)}
					{user ? (
						<>
							<span className="text-sm text-zinc-500">{user.name}</span>
							<SignOutButton />
						</>
					) : (
						<>
							<Link href="/masuk" className={LINK}>
								Masuk
							</Link>
							<Link href="/daftar" className={LINK}>
								Daftar
							</Link>
						</>
					)}
				</div>
			</nav>
		</header>
	);
}
