import { notFound } from 'next/navigation';
import { ProductForm } from '@/components/admin/product-form';
import { PageHeader } from '@/components/ui';
import { requireRole } from '@/lib/session';
import { getProduct } from '@/server/products';
import { updateProductAction } from '../../../actions';

export default async function EditProductPage({ params }: PageProps<'/admin/produk/[id]/ubah'>) {
	await requireRole('admin');
	const { id } = await params;
	const product = await getProduct(id);
	if (!product) notFound();

	return (
		<>
			<PageHeader title="Ubah Produk" />
			<ProductForm
				action={updateProductAction.bind(null, product.id)}
				submitLabel="Simpan Perubahan"
				initial={{
					name: product.name,
					description: product.description,
					variants: product.variants.map((variant) => ({
						id: variant.id,
						name: variant.name,
						price: String(variant.price),
						stock: String(variant.stock),
					})),
				}}
			/>
		</>
	);
}
