'use client';
import { Toaster } from 'sonner';
export default function Notifications() { return <Toaster position="top-right" closeButton toastOptions={{ style: { background: 'var(--background)', color: 'var(--foreground)', border: '1px solid #888' } }} />; }
