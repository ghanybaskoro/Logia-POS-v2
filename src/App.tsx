import React from 'react';
import { RouterProvider } from 'react-router-dom';
import { router } from '@/routes';
import { ToastContainer } from '@/components/ui/Toast';
import { Spinner } from '@/components/ui/Spinner';

export default function App() {
  return (
    <>
      <RouterProvider
        router={router}
        fallbackElement={
          <div className="min-h-screen bg-background flex items-center justify-center">
            <Spinner size="lg" label="Memuat Logia POS..." />
          </div>
        }
      />
      <ToastContainer />
    </>
  );
}
