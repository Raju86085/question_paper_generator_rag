import { useCallback, useEffect, useState } from "react";
import { checkHealth } from "./api/health";
import { getDocuments } from "./api/documents";
import { getQuestions } from "./api/questions";
import { AppShell, type AppView } from "./components/layout/AppShell";
import { DashboardPage } from "./pages/DashboardPage";
import { DocumentsPage } from "./pages/DocumentsPage";
import { GenerationPage } from "./pages/GenerationPage";
import { QuestionBankPage } from "./pages/QuestionBankPage";
import { PaperBuilderPage } from "./pages/PaperBuilderPage";
import { SettingsPage } from "./pages/SettingsPage";
import { AuthPage } from "./pages/AuthPage";
import type { DocumentRecord, UploadDocumentResult } from "./types/documents";

type ApiHealth = "checking" | "online" | "offline";

function getReadableError(error: unknown): string {
  return error instanceof Error ? error.message : "Unable to load study materials.";
}

export default function App() {
  const [token, setToken] = useState(() => localStorage.getItem("qp_access_token"));
  const [activeView, setActiveView] = useState<AppView>("dashboard");
  const [documents, setDocuments] = useState<DocumentRecord[]>([]);
  const [documentError, setDocumentError] = useState<string | null>(null);
  const [isLoadingDocuments, setIsLoadingDocuments] = useState(true);
  const [health, setHealth] = useState<ApiHealth>("checking");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);
  const [approvedCount, setApprovedCount] = useState(0);

  const loadDocuments = useCallback(async () => {
    setIsLoadingDocuments(true);
    setDocumentError(null);

    try {
      setDocuments(await getDocuments());
    } catch (error) {
      setDocumentError(getReadableError(error));
    } finally {
      setIsLoadingDocuments(false);
    }
  }, []);

  const loadPendingCount = useCallback(async () => {
    try {
      const questions = await getQuestions();
      setPendingCount(questions.filter((question) => question.status === "pending").length);
      setApprovedCount(questions.filter((question) => question.status === "approved").length);
    } catch {
      setPendingCount(0);
    }
  }, []);

  const loadHealth = useCallback(async () => {
    try {
      await checkHealth();
      setHealth("online");
    } catch {
      setHealth("offline");
    }
  }, []);

  const refreshWorkspace = useCallback(async () => {
    setIsRefreshing(true);
    await Promise.all([loadDocuments(), loadHealth(), loadPendingCount()]);
    setIsRefreshing(false);
  }, [loadDocuments, loadHealth, loadPendingCount]);

  useEffect(() => {
    if (token) void refreshWorkspace();
  }, [refreshWorkspace, token]);

  useEffect(() => {
    if (!token || !documents.some((document) => ["uploaded", "processing"].includes(document.status))) return;
    const timer = window.setInterval(() => {
      getDocuments().then(setDocuments).catch(() => {});
    }, 3000);
    return () => window.clearInterval(timer);
  }, [documents, token]);

  const handleUploaded = async (_result: UploadDocumentResult) => {
    await Promise.all([loadDocuments(), loadHealth()]);
  };

  const handleLogout = useCallback(() => {
    localStorage.removeItem("qp_access_token");
    setToken(null);
    setActiveView("dashboard");
    setDocuments([]);
    setPendingCount(0);
    setApprovedCount(0);
  }, []);

  useEffect(() => {
    window.addEventListener("qp-session-expired", handleLogout);
    return () => window.removeEventListener("qp-session-expired", handleLogout);
  }, [handleLogout]);

  if (!token) {
    return <AuthPage onAuthenticated={(nextToken) => { localStorage.setItem("qp_access_token", nextToken); setToken(nextToken); }} />;
  }

  return (
    <AppShell
      activeView={activeView}
      documentCount={documents.length}
      health={health}
      isRefreshing={isRefreshing}
      onNavigate={setActiveView}
      pendingCount={pendingCount}
      onRefresh={() => void refreshWorkspace()}
      onLogout={handleLogout}
    >
      {activeView === "dashboard" ? (
        <DashboardPage
          documents={documents}
          documentError={documentError}
          isLoading={isLoadingDocuments}
          pendingCount={pendingCount}
          approvedCount={approvedCount}
          onNavigate={setActiveView}
        />
      ) : activeView === "documents" ? (
        <DocumentsPage
          documents={documents}
          documentError={documentError}
          isLoading={isLoadingDocuments}
          onRetry={() => void refreshWorkspace()}
          onUploaded={handleUploaded}
        />
      ) : activeView === "generation" ? (
<<<<<<< HEAD
        <GenerationPage documents={documents} />
      ) : <PaperBuilderPage onOpenQuestionBank={() => setActiveView("generation")} />}
=======
        <GenerationPage onNavigate={setActiveView} onReviewed={() => void loadPendingCount()} />
      ) : activeView === "review" ? (
        <QuestionBankPage onReviewed={() => void loadPendingCount()} />
      ) : activeView === "settings" ? (
        <SettingsPage />
      ) : (
        <PaperBuilderPage onOpenQuestionBank={() => setActiveView("review")} />
      )}
>>>>>>> 1a813fb4eaff5c2916cba797b388b19cb15c96ad
    </AppShell>
  );
}
