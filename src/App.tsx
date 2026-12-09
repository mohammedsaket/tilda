import { OversightProvider, useOversight } from './context/OversightContext';
import { DesktopSidebar, MobileBottomNav, TabletHeader } from './components/NavigationShell';
import { DesktopTopBar } from './components/TopBar';
import { OverviewDashboard } from './components/OverviewDashboard';
import { ReviewQueueWorkspace } from './components/ReviewQueueWorkspace';
import { TeammatesWorkspace } from './components/TeammatesWorkspace';
import { CorrectDrawer } from './components/CorrectDrawer';
import { ReassignModal } from './components/ReassignModal';
import { ToastContainer } from './components/ToastContainer';
import { AuditLogModal, ShortcutsModal } from './components/SecondaryModals';
import { ErrorBoundary } from './components/ui/ErrorBoundary';

function ConsoleLayout() {
  const { activeView, ariaLiveMessage } = useOversight();

  return (
    <div className="min-h-screen flex bg-light-surface text-light-on-surface">
      <a
        href="#main-workspace"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded focus:bg-light-primary focus:text-light-on-primary focus:shadow-lg"
      >
        Skip to main content
      </a>

      {/* Screen-reader live announcements */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {ariaLiveMessage}
      </div>

      {/* Persistent Desktop Left Sidebar */}
      <DesktopSidebar />

      {/* Main Content Area */}
      <div id="main-workspace" className="flex-1 min-w-0 w-full flex flex-col">
        <TabletHeader />
        <DesktopTopBar />

        <ErrorBoundary>
          {activeView === 'overview' && <OverviewDashboard />}
          {activeView === 'queue' && <ReviewQueueWorkspace />}
          {activeView === 'teammates' && <TeammatesWorkspace />}
        </ErrorBoundary>
      </div>

      {/* Mobile Bottom Navigation */}
      <MobileBottomNav />

      {/* Action Flows & Overlays */}
      <CorrectDrawer />
      <ReassignModal />
      <ShortcutsModal />
      <AuditLogModal />
      <ToastContainer />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <OversightProvider>
        <ConsoleLayout />
      </OversightProvider>
    </ErrorBoundary>
  );
}
