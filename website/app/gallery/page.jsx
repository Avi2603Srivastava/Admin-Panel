import StorefrontShell from '../components/storefront/layout/StorefrontShell';
import GalleryView from '../components/storefront/gallery/GalleryView';

export const metadata = {
  title: 'Jewellery Gallery',
  description: 'Explore campaign photography and promotional films from the CMS Gallery.',
};

export default function GalleryPage() {
  return (
    <StorefrontShell>
      <GalleryView />
    </StorefrontShell>
  );
}
