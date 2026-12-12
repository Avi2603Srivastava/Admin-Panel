'use client';
import { useParams } from 'next/navigation';
import ImageGalleryForm from '../imageGallery-form';
export default function EditImagePage() { const { id } = useParams(); return <ImageGalleryForm mode="edit" id={id} />; }