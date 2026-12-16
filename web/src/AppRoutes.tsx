import { Navigate, Route, Routes } from 'react-router';
import { AppLayout } from './layout/AppLayout.tsx';
import { AccountDeletedPage } from './pages/AccountDeletedPage.tsx';
import { ActivityPage } from './pages/ActivityPage.tsx';
import { ConfirmPage } from './pages/ConfirmPage.tsx';
import { EditorPreviewPage } from './pages/EditorPreviewPage.tsx';
import { FailedRunsPage } from './pages/FailedRunsPage.tsx';
import { LoginPage } from './pages/LoginPage.tsx';
import { MyDataPage } from './pages/MyDataPage.tsx';
import { NotFoundPage } from './pages/NotFoundPage.tsx';
import { RegisterPage } from './pages/RegisterPage.tsx';
import { ServicesPage } from './pages/ServicesPage.tsx';
import { WorkflowBuilderPage } from './pages/WorkflowBuilderPage.tsx';
import { WorkflowPage } from './pages/WorkflowPage.tsx';
import { WorkflowsPage } from './pages/WorkflowsPage.tsx';
import { ToastProvider } from './components/ToastProvider.tsx';
import { RequireSession } from './session/RequireSession.tsx';
import { SessionProvider } from './session/SessionProvider.tsx';
import { LanguageProvider } from './translations/LanguageProvider.tsx';

export function AppRoutes() {
  return (
    <LanguageProvider>
    <SessionProvider>
    <ToastProvider>
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<Navigate to="/workflows" replace />} />
          <Route path="login" element={<LoginPage />} />
          <Route path="register" element={<RegisterPage />} />
          <Route path="confirm" element={<ConfirmPage />} />
          <Route path="account-deleted" element={<AccountDeletedPage />} />
          {/* Every page that needs a session goes inside this route. */}
          <Route element={<RequireSession />}>
            <Route path="workflows" element={<WorkflowsPage />} />
            <Route path="workflows/new" element={<WorkflowBuilderPage />} />
            <Route path="my-data" element={<MyDataPage />} />
            <Route path="workflows/:workflowId" element={<WorkflowPage />} />
            <Route path="services" element={<ServicesPage />} />
            <Route path="activity" element={<ActivityPage />} />
            <Route path="failed-runs" element={<FailedRunsPage />} />
            <Route path="editor" element={<EditorPreviewPage />} />
          </Route>
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </ToastProvider>
    </SessionProvider>
    </LanguageProvider>
  );
}
