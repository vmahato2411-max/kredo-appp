import React from 'react';
import { Analytics } from '@vercel/analytics/react';
import { AppShell } from './components/AppShell';
import { AuthSessionBoundary } from './components/AuthSessionBoundary';
import { BrandPitchDrawer } from './components/BrandPitchDrawer';
import { CookieConsentBanner } from './components/CookieConsentBanner';
import { ErrorBoundary } from './components/ErrorBoundary';
import { QrShareModal } from './components/QrShareModal';
import { StoryFlexModal } from './components/StoryFlexModal';
import { ToastContainer } from './components/ToastContainer';
import { AuthProvider } from './context/AuthContext';
import { KitfolioProvider } from './context/KitfolioContext';
import { UiProvider, useUi } from './context/UiContext';
import { AboutPage } from './pages/AboutPage';
import { AuthPage } from './pages/AuthPage';
import { ConnectPage } from './pages/ConnectPage';
import { ContactPage } from './pages/ContactPage';
import { DashboardPage } from './pages/DashboardPage';
import { DiscoverPage } from './pages/DiscoverPage';
import { InquiriesPage } from './pages/InquiriesPage';
import { LandingPage } from './pages/LandingPage';
import { MediaKitEditorPage } from './pages/MediaKitEditorPage';
import { PricingPage } from './pages/PricingPage';
import { PrivacyPolicyPage } from './pages/PrivacyPolicyPage';
import { PublicProfilePage } from './pages/PublicProfilePage';
import { RefundPolicyPage } from './pages/RefundPolicyPage';
import { TermsPage } from './pages/TermsPage';

function KredoRouter() {
  const { route } = useUi();

  const renderPage = () => {
    switch (route.name) {
      case 'landing':
        return <LandingPage />;
      case 'auth':
        return <AuthPage initialMode={route.authMode} />;
      case 'dashboard':
        return <DashboardPage />;
      case 'connect':
        return <ConnectPage />;
      case 'discover':
        return <DiscoverPage />;
      case 'saved':
        return <DiscoverPage savedOnly />;
      case 'demo':
        return <PublicProfilePage username="demo" demoMode />;
      case 'public-profile':
        return <PublicProfilePage username={route.username} />;
      case 'editor':
        return <MediaKitEditorPage />;
      case 'inquiries':
        return <InquiriesPage />;
      case 'privacy':
        return <PrivacyPolicyPage />;
      case 'terms':
        return <TermsPage />;
      case 'refund-policy':
        return <RefundPolicyPage />;
      case 'about':
        return <AboutPage />;
      case 'contact':
        return <ContactPage />;
      case 'pricing':
        return <PricingPage />;
      default:
        return <LandingPage />;
    }
  };

  return (
    <AppShell>
      {renderPage()}
      <BrandPitchDrawer />
      <StoryFlexModal />
      <QrShareModal />
      <CookieConsentBanner />
      <ToastContainer />
    </AppShell>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <AuthSessionBoundary>
          <KitfolioProvider>
            <UiProvider>
              <KredoRouter />
              <Analytics />
            </UiProvider>
          </KitfolioProvider>
        </AuthSessionBoundary>
      </AuthProvider>
    </ErrorBoundary>
  );
}
