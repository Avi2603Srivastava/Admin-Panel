'use client';
import { useParams } from 'next/navigation';
import PageForm from '../PageForm';
export default function EditPagePage() {
  const { id } = useParams();
  return <PageForm mode="edit" id={id} />;
}