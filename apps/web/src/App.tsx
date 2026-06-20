import { Editor } from "./editor/Editor";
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

  return <Editor />;
}

function App() {
  return (
    <AuthProvider>
      <AuthGate />
    </AuthProvider>
  );
}

export default App;
