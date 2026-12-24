import React from 'react';
import {
  Bell,
  Compass,
  Copy,
  ExternalLink,
  LayoutGrid,
  Link2,
  LogOut,
  Pencil,
  Plus,
  Share2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useKitfolio } from '../context/KitfolioContext';
import { useUi } from '../context/UiContext';
import { getPublicKitUrl } from '../utils/kitExportLogic';
import { Footer } from './Footer';
import { KredoLogo } from './KredoLogo';
import { ResilientImage } from './ResilientImage';

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, signOutUser } = useAuth();
  const { myKit, myInquiries } = useKitfolio();
  const { route, navigate, pushToast } = useUi();

  const unreadInquiries = myInquiries.filter((i) => i.status === 'new').length;
  const isStudioRoute = ['dashboard', 'connect', 'editor', 'inquiries'].includes(route.name);
  const publicKitPath = myKit ? `/kit/${myKit.slug}` : '/kit/demo';

  const handleCopyKitLink = async () => {
    const url = myKit
      ? getPublicKitUrl(myKit.slug)
      : `${window.location.origin}/kit/demo`;
    try {
      await navigator.clipboard.writeText(url);
      pushToast('Media kit link copied to clipboard.');
    } catch {
      pushToast(url, 'info');
    }
  };

  const handleSignOut = async () => {
    try {
      await signOutUser();
      pushToast('Signed out of Kredo.', 'info');
      navigate('/');
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Unable to sign out.', 'error');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F5] text-[#111214] overflow-x-hidden">
      <header className="no-print sticky top-0 z-40 h-16 bg-[#FAF8F5]/92 backdrop-blur-md border-b border-[#E6E2D8]">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6 min-w-0">
            <KredoLogo variant="horizontal" size="md" onClick={() => navigate('/')} />

            <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-1">
              <button
                type="button"
                onClick={() => navigate('/discover')}
                className={`min-h-[40px] px-3 rounded-[10px] font-body text-[13px] font-medium transition-colors cursor-pointer ${
                  route.name === 'discover' || route.name === 'saved'
                    ? 'bg-[#FFFFFF] text-[#111214] border border-[#E6E2D8]'
                    : 'text-[#5C5E63] hover:text-[#111214] hover:bg-[#F3EFEA]'
                }`}
              >
                Discover
              </button>
              <button
                type="button"
                onClick={() => navigate('/kit/demo')}
                className={`min-h-[40px] px-3 rounded-[10px] font-body text-[13px] font-medium transition-colors cursor-pointer ${
                  route.name === 'demo' || (route.name === 'public-profile' && route.username === 'demo')
                    ? 'bg-[#FFFFFF] text-[#111214] border border-[#E6E2D8]'
                    : 'text-[#5C5E63] hover:text-[#111214] hover:bg-[#F3EFEA]'
                }`}
              >
                Sample Kit
              </button>
              {user && (
                <>
                  <button
                    type="button"
                    onClick={() => navigate('/dashboard')}
                    className={`min-h-[40px] px-3 rounded-[10px] font-body text-[13px] font-medium transition-colors cursor-pointer ${
                      route.name === 'dashboard'
                        ? 'bg-[#FFFFFF] text-[#111214] border border-[#E6E2D8]'
                        : 'text-[#5C5E63] hover:text-[#111214] hover:bg-[#F3EFEA]'
                    }`}
                  >
                    Studio
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/integrations')}
                    className={`min-h-[40px] px-3 rounded-[10px] font-body text-[13px] font-medium transition-colors cursor-pointer ${
                      route.name === 'connect'
                        ? 'bg-[#FFFFFF] text-[#111214] border border-[#E6E2D8]'
                        : 'text-[#5C5E63] hover:text-[#111214] hover:bg-[#F3EFEA]'
                    }`}
                  >
                    Connect
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/media-kit/edit')}
                    className={`min-h-[40px] px-3 rounded-[10px] font-body text-[13px] font-medium transition-colors cursor-pointer ${
                      route.name === 'editor'
                        ? 'bg-[#FFFFFF] text-[#111214] border border-[#E6E2D8]'
                        : 'text-[#5C5E63] hover:text-[#111214] hover:bg-[#F3EFEA]'
                    }`}
                  >
                    Editor
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/inquiries')}
                    className={`min-h-[40px] px-3 rounded-[10px] font-body text-[13px] font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                      route.name === 'inquiries'
                        ? 'bg-[#FFFFFF] text-[#111214] border border-[#E6E2D8]'
                        : 'text-[#5C5E63] hover:text-[#111214] hover:bg-[#F3EFEA]'
                    }`}
                  >
                    Inquiries
                    {unreadInquiries > 0 && (
                      <span className="px-1.5 py-0.5 rounded-full bg-[#0E6B4B] text-[#FAF8F5] font-mono text-[10px] leading-none">
                        {unreadInquiries}
                      </span>
                    )}
                  </button>
                </>
              )}
            </nav>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {user ? (
              <>
                {myKit && (
                  <>
                    <button
                      type="button"
                      onClick={handleCopyKitLink}
                      className="hidden sm:inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-[10px] bg-[#FFFFFF] border border-[#E6E2D8] hover:border-[#D4CEC2] text-[#111214] font-body text-[13px] font-medium cursor-pointer transition-colors"
                    >
                      <Copy className="w-3.5 h-3.5 text-[#5C5E63]" />
                      Copy Link
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate(publicKitPath)}
                      className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-[10px] bg-[#111214] hover:bg-[#232529] text-[#FAF8F5] font-body text-[13px] font-semibold cursor-pointer transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">View Live Kit</span>
                      <span className="sm:hidden">Live Kit</span>
                    </button>
                  </>
                )}

                {!myKit && !isStudioRoute && (
                  <button
                    type="button"
                    onClick={() => navigate('/dashboard')}
                    className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-[10px] bg-[#111214] hover:bg-[#232529] text-[#FAF8F5] font-body text-[13px] font-semibold cursor-pointer transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Create Kit
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => navigate('/dashboard')}
                  title={user.email || 'Creator Studio'}
                  className="hidden sm:inline-flex items-center gap-2 pl-1.5 pr-2.5 min-h-[40px] rounded-[10px] bg-[#FFFFFF] border border-[#E6E2D8] hover:border-[#D4CEC2] cursor-pointer"
                >
                  <ResilientImage
                    src={myKit?.avatarUrl || user.photoURL || ''}
                    alt={myKit?.name || user.displayName || 'Creator'}
                    className="w-7 h-7 rounded-[7px] object-cover"
                    fallbackInitials={(myKit?.name || user.displayName || user.email || 'K').slice(0, 2).toUpperCase()}
                  />
                  <span className="font-mono text-[11px] text-[#5C5E63] max-w-[110px] truncate">
                    {myKit?.handle || user.displayName || user.email?.split('@')[0] || 'Creator'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleSignOut}
                  aria-label="Sign out"
                  title="Sign out"
                  className="inline-flex items-center justify-center min-w-[40px] min-h-[40px] rounded-[10px] bg-[#FFFFFF] border border-[#E6E2D8] hover:border-[#D4CEC2] text-[#5C5E63] hover:text-[#111214] cursor-pointer transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => navigate('/login')}
                  className="inline-flex items-center justify-center min-h-[40px] px-3.5 rounded-[10px] bg-[#FFFFFF] border border-[#E6E2D8] hover:border-[#D4CEC2] text-[#111214] font-body text-[13px] font-medium cursor-pointer transition-colors"
                >
                  Sign in
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/signup')}
                  className="inline-flex items-center justify-center min-h-[40px] px-4 rounded-[10px] bg-[#111214] hover:bg-[#232529] text-[#FAF8F5] font-body text-[13px] font-semibold cursor-pointer transition-colors"
                >
                  Create Free Kit
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 w-full pb-20 md:pb-0">{children}</main>

      <Footer />

      {/* Mobile bottom navigation dock */}
      <nav
        aria-label="Mobile navigation"
        className="no-print md:hidden fixed bottom-0 inset-x-0 z-40 h-16 bg-[#FFFFFF]/95 backdrop-blur-md border-t border-[#E6E2D8] px-2 flex items-center justify-around"
      >
        <button
          type="button"
          onClick={() => navigate('/discover')}
          className={`flex flex-col items-center justify-center min-w-[56px] min-h-[44px] rounded-[10px] text-[11px] font-body font-medium cursor-pointer ${
            route.name === 'discover' ? 'text-[#111214] font-semibold' : 'text-[#5C5E63]'
          }`}
        >
          <Compass className="w-4 h-4 mb-0.5" />
          Discover
        </button>

        {user ? (
          <>
            <button
              type="button"
              onClick={() => navigate('/dashboard')}
              className={`flex flex-col items-center justify-center min-w-[56px] min-h-[44px] rounded-[10px] text-[11px] font-body font-medium cursor-pointer ${
                route.name === 'dashboard' ? 'text-[#111214] font-semibold' : 'text-[#5C5E63]'
              }`}
            >
              <LayoutGrid className="w-4 h-4 mb-0.5" />
              Studio
            </button>
            <button
              type="button"
              onClick={() => navigate('/integrations')}
              className={`flex flex-col items-center justify-center min-w-[56px] min-h-[44px] rounded-[10px] text-[11px] font-body font-medium cursor-pointer ${
                route.name === 'connect' ? 'text-[#111214] font-semibold' : 'text-[#5C5E63]'
              }`}
            >
              <Link2 className="w-4 h-4 mb-0.5" />
              Connect
            </button>
            <button
              type="button"
              onClick={() => navigate('/media-kit/edit')}
              className={`flex flex-col items-center justify-center min-w-[56px] min-h-[44px] rounded-[10px] text-[11px] font-body font-medium cursor-pointer ${
                route.name === 'editor' ? 'text-[#111214] font-semibold' : 'text-[#5C5E63]'
              }`}
            >
              <Pencil className="w-4 h-4 mb-0.5" />
              Edit
            </button>
            <button
              type="button"
              onClick={() => navigate('/inquiries')}
              className={`relative flex flex-col items-center justify-center min-w-[56px] min-h-[44px] rounded-[10px] text-[11px] font-body font-medium cursor-pointer ${
                route.name === 'inquiries' ? 'text-[#111214] font-semibold' : 'text-[#5C5E63]'
              }`}
            >
              <Bell className="w-4 h-4 mb-0.5" />
              Inbox
              {unreadInquiries > 0 && (
                <span className="absolute top-1.5 right-3 w-2 h-2 rounded-full bg-[#0E6B4B]" />
              )}
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={() => navigate('/kit/demo')}
              className={`flex flex-col items-center justify-center min-w-[56px] min-h-[44px] rounded-[10px] text-[11px] font-body font-medium cursor-pointer ${
                route.name === 'demo' ? 'text-[#111214] font-semibold' : 'text-[#5C5E63]'
              }`}
            >
              <Share2 className="w-4 h-4 mb-0.5 text-[#0E6B4B]" />
              Sample Kit
            </button>
            <button
              type="button"
              onClick={() => navigate('/signup')}
              className="flex flex-col items-center justify-center min-w-[72px] min-h-[44px] px-3 rounded-[10px] bg-[#111214] text-[#FAF8F5] text-[11px] font-body font-semibold cursor-pointer"
            >
              <Plus className="w-4 h-4 mb-0.5" />
              Create Kit
            </button>
          </>
        )}
      </nav>
    </div>
  );
}
