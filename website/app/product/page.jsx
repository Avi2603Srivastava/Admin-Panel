import StorefrontShell from '../components/storefront/layout/StorefrontShell';
import ProductDetailView from '../components/storefront/products/ProductDetailView';

export const metadata = {
  title: 'Product Details',
  description: 'Jewellery product specifications, variants, and consultation details.',
};

export default function ProductPage() {
  return (
    <StorefrontShell>
      <ProductDetailView />
    </StorefrontShell>
  );
}
