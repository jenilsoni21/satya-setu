import React from 'react';
import { AuthProvider } from '@/lib/AuthProvider';
import { Slot } from 'expo-router';

export default function RootLayout() {
  return (
    <AuthProvider>
      <Slot />
    </AuthProvider>
  );
}
