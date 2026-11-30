import { ProductForm } from '@/components/admin/product-form';
import { PageHeader } from '@/components/ui';
import { requireRole } from '@/lib/session';
import { createProductAction } from '../../actions';

export default async function NewProductPage() {
	await requireRole('admin');

	return (
		<>
			<PageHeader title="Tambah Produk" />
			<ProductForm action={createProductAction} submitLabel="Simpan Produk" />
		</>
	);
}
