import React from 'react';
import { AuthProvider } from '@/features/auth/hooks/useAuth';
import { CompanyProvider } from '@/features/companies/hooks/useCompany';
import { PlatformAccessProvider } from '@/features/plataforma/context/PlatformAccessContext';
import { AppAuthShell } from '@/routes/AppAuthShell';
import { MotionProvider } from '@/lib/motion';
import { PwaStatus } from '@/features/pwa/PwaStatus';
import { ToastProvider } from '@/components/feedback/ToastProvider';

/** Raíz de la app: sesión, empresa activa y la pantalla que corresponda. */
export const App: React.FC = () => (
  <MotionProvider>
    <ToastProvider>
      <AuthProvider>
        <PlatformAccessProvider>
          <CompanyProvider>
            <AppAuthShell />
            <PwaStatus />
          </CompanyProvider>
        </PlatformAccessProvider>
      </AuthProvider>
    </ToastProvider>
  </MotionProvider>
);

export default App;
