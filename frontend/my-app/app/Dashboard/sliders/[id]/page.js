'use client';
import { useParams } from 'next/navigation';
import SliderForm from '../slider-form';
export default function EditSliderPage() {
  const { id } = useParams();
  return <SliderForm mode="edit" id={id} />;
}