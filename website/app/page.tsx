import StorefrontShell from './components/storefront/layout/StorefrontShell';
import HeroSlider from './components/storefront/home/HeroSlider';
import HomeSections from './components/storefront/home/HomeSections';

export const metadata = {
  title: 'Fine & Bridal Jewellery',
  description:
    'Explore handcrafted fine jewellery collections, heritage craftsmanship, editorial stories, and gallery showcases powered by CMS Pro.',
};

export default function HomePage() {
  return (
    <StorefrontShell>
      <HeroSlider />
      <HomeSections />
    </StorefrontShell>
  );
}
