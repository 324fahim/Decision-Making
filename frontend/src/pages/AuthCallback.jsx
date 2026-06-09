import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { API } from "@/App";
import { Brain } from "lucide-react";

const AuthCallback = () => {
  const navigate = useNavigate();
  const hasProcessed = useRef(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    // Prevent double processing in StrictMode
    if (hasProcessed.current) return;
    hasProcessed.current = true;

    const processSession = async () => {
      try {
        // Extract session_id from URL fragment
        const hash = window.location.hash;
        const params = new URLSearchParams(hash.substring(1));
        const sessionId = params.get("session_id");

        if (!sessionId) {
          throw new Error("No session_id found");
        }

        // Exchange session_id for user data
        const response = await fetch(`${API}/auth/session`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ session_id: sessionId })
        });

        if (!response.ok) {
          throw new Error("Session validation failed");
        }

        const userData = await response.json();

        // Clear the hash from URL
        window.history.replaceState(null, "", window.location.pathname);

        // Check if user needs to set up values
        if (!userData.values) {
          navigate("/values", { state: { user: userData, isNewUser: true }, replace: true });
        } else {
          navigate("/dashboard", { state: { user: userData }, replace: true });
        }
      } catch (err) {
        console.error("Auth callback error:", err);
        setError(err.message);
        setTimeout(() => navigate("/auth", { replace: true }), 2000);
      }
    };

    processSession();
  }, [navigate]);

  if (error) {
    return (
      <div className="min-h-screen bg-[#020617] flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-400 mb-2">Authentication failed</p>
          <p className="text-slate-500 text-sm">Redirecting to login...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#020617] flex items-center justify-center">
      <div className="text-center">
        <div className="w-12 h-12 rounded-xl bg-indigo-500/20 flex items-center justify-center mx-auto mb-4 animate-pulse">
          <Brain className="w-7 h-7 text-indigo-400" />
        </div>
        <p className="text-slate-400">Signing you in...</p>
      </div>
    </div>
  );
};

export default AuthCallback;
