'use client';
import { useParams } from 'next/navigation';
import PopupForm from '../PopupForm';
export default function EditPopupPage() { const { id } = useParams(); return <PopupForm mode="edit" id={id} />; }