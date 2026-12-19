import { useEffect, useState } from 'react';
import { Outlet } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { Sidebar, TopBar } from './Sidebar';
import { NotificationBell } from './NotificationBell';
import { CommandPalette } from './CommandPalette';
import { Toaster } from '@/components/ui';
import { useAuthStore } from '@/store/authStore';
import { authService } from '@/services/authService';

export function AppLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
  const { user, isAuthenticated, setProfile } = useAuthStore();

  const meQuery = useQuery({
    queryKey: ['me', user?.userId],
    queryFn: () => authService.me().then((r) => r.data),
    enabled: isAuthenticated && Boolean(user?.userId),
    staleTime: 1000 * 60 * 5,
  });

  useEffect(() => {
    if (meQuery.data) {
      setProfile({
        employeeId: meQuery.data.employeeId,
        roles: meQuery.data.roles,
        permissions: meQuery.data.permissions,
      });
    }
  }, [meQuery.data, setProfile]);

  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth < 768;
      setIsMobile(mobile);
      if (!mobile) setMobileOpen(false);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const sidebarWidth = isMobile ? 0 : collapsed ? 72 : 260;

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: 'var(--color-parchment)' }}>
      {/* Desktop sidebar */}
      {!isMobile && (
        <Sidebar collapsed={collapsed} onToggle={() => setCollapsed(!collapsed)} />
      )}

      {/* Mobile drawer overlay */}
      {isMobile && mobileOpen && (
        <>
          <div
            onClick={() => setMobileOpen(false)}
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(18,23,24,0.4)',
              zIndex: 39,
            }}
          />
          <div style={{ position: 'fixed', top: 0, left: 0, bottom: 0, zIndex: 50 }}>
            <Sidebar collapsed={false} onToggle={() => setMobileOpen(false)} />
          </div>
        </>
      )}

      {/* Main content */}
      <div
        style={{
          flex: 1,
          marginLeft: isMobile ? 0 : sidebarWidth,
          transition: 'margin-left 0.2s ease',
          minWidth: 0,
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {isMobile ? (
          <TopBar
            onMenuToggle={() => setMobileOpen(true)}
            actions={
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <button
                  type="button"
                  className="ui-icon-btn"
                  aria-label="Quick search"
                  onClick={() => setPaletteOpen(true)}
                >
                  <Search size={16} />
                </button>
                <NotificationBell />
              </div>
            }
          />
        ) : (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'flex-end',
              gap: 10,
              padding: '14px 32px 0',
            }}
          >
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="btn-ghost"
              style={{ padding: '7px 12px', fontSize: 13, gap: 8 }}
            >
              <Search size={14} />
              <span>Search…</span>
              <kbd
                style={{
                  fontSize: 11,
                  padding: '1px 6px',
                  borderRadius: 4,
                  background: 'var(--color-linen)',
                  border: '1px solid rgba(18,23,24,0.14)',
                }}
              >
                Ctrl K
              </kbd>
            </button>
            <NotificationBell />
          </div>
        )}

        <main
          style={{
            flex: 1,
            padding: isMobile ? '20px 16px' : '24px 32px 32px',
            maxWidth: '100%',
            minWidth: 0,
          }}
        >
          <Outlet />
        </main>
      </div>

      <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} />
      <Toaster />
    </div>
  );
}
