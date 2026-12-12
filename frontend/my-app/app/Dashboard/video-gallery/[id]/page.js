'use client';
import { useParams } from 'next/navigation';
import VideoGalleryForm from '../videoGallery-form';

export default function EditVideoPage() {
  const { id } = useParams();
  return (
    <VideoGalleryForm
      mode="edit"
      id={id}
    />
  );
}
