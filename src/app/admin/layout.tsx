import { requireRole } from '@/lib/session';

export default async function AdminLayout({ children }: LayoutProps<'/admin'>) {
	await requireRole('admin');
	return <div className="mx-auto w-full max-w-5xl px-6 py-8">{children}</div>;
}
