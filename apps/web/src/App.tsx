import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { EditorRoute } from "./editor/EditorRoute";
import { DashboardScreen } from "./dashboard/DashboardScreen";
import { AuthProvider } from "./auth/AuthProvider";
import { AuthScreen } from "./auth/AuthScreen";
import { useAuth } from "./auth/AuthContext";

function AuthGate() {
  const { status } = useAuth();

  if (status === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-100 text-sm font-medium text-slate-500">
        Loading…
      </div>
    );
  }

  if (status === "unauthenticated") {
    return <AuthScreen />;
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<DashboardScreen />} />
        <Route path="/editor/:buildingId" element={<EditorRoute />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

function App() {
  return (
    <AuthProvider>
      <AuthGate />
    </AuthProvider>
  );
}

export default App;
