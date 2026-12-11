import StorefrontShell from '../../components/storefront/layout/StorefrontShell';
import ProductDetailView from '../../components/storefront/products/ProductDetailView';

export const metadata = {
  title: 'Product Details',
  description: 'Jewellery product details and variant specifications.',
};

export default async function ProductByIdPage({ params }) {
  const { id } = await params;
  return (
    <StorefrontShell>
      <ProductDetailView productId={id} />
    </StorefrontShell>
  );
}
