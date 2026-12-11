import StorefrontShell from '../components/storefront/layout/StorefrontShell';
import ShopView from '../components/storefront/products/ShopView';

export const metadata = {
  title: 'Boutique & Collections',
  description: 'Explore fine jewellery collections, search, filters, and CMS catalog pages.',
};

export default function ShopPage() {
  return (
    <StorefrontShell>
      <ShopView />
    </StorefrontShell>
  );
}
