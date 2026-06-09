import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Brain, Plus, LogOut, Settings, ChevronRight, 
  Briefcase, Heart, DollarSign, Building, Clock,
  CheckCircle, Loader2, AlertCircle, BarChart3
} from "lucide-react";
import { toast } from "sonner";
import { API } from "@/App";

const DECISION_TYPES = {
  Career: { icon: Briefcase, color: "text-blue-400", bg: "bg-blue-500/20" },
  Business: { icon: Building, color: "text-emerald-400", bg: "bg-emerald-500/20" },
  Relationship: { icon: Heart, color: "text-pink-400", bg: "bg-pink-500/20" },
  Money: { icon: DollarSign, color: "text-amber-400", bg: "bg-amber-500/20" }
};

const STATUS_CONFIG = {
  draft: { icon: Clock, label: "Draft", color: "text-slate-400" },
  analyzing: { icon: Loader2, label: "Analyzing", color: "text-indigo-400", spin: true },
  completed: { icon: CheckCircle, label: "Complete", color: "text-emerald-400" },
  error: { icon: AlertCircle, label: "Error", color: "text-red-400" }
};

const Dashboard = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState(location.state?.user || null);
  const [decisions, setDecisions] = useState([]);
  const [stats, setStats] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const token = localStorage.getItem("token");
      const headers = {
        "Content-Type": "application/json",
        ...(token && { "Authorization": `Bearer ${token}` })
      };

      const [decisionsRes, statsRes, userRes] = await Promise.all([
        fetch(`${API}/decisions`, { credentials: "include", headers }),
        fetch(`${API}/stats`, { credentials: "include", headers }),
        !user ? fetch(`${API}/auth/me`, { credentials: "include", headers }) : Promise.resolve(null)
      ]);

      if (decisionsRes.ok) {
        setDecisions(await decisionsRes.json());
      }
      if (statsRes.ok) {
        setStats(await statsRes.json());
      }
      if (userRes && userRes.ok) {
        setUser(await userRes.json());
      }
    } catch (error) {
      console.error("Failed to fetch data:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch(`${API}/auth/logout`, { method: "POST", credentials: "include" });
      localStorage.removeItem("token");
      toast.success("Logged out successfully");
      navigate("/");
    } catch (error) {
      toast.error("Failed to logout");
    }
  };

  const handleDeleteDecision = async (id, e) => {
    e.stopPropagation();
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API}/decisions/${id}`, {
        method: "DELETE",
        credentials: "include",
        headers: token ? { "Authorization": `Bearer ${token}` } : {}
      });
      if (response.ok) {
        setDecisions(prev => prev.filter(d => d.decision_id !== id));
        toast.success("Decision deleted");
      }
    } catch (error) {
      toast.error("Failed to delete");
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#020617] flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-indigo-400 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#020617]">
      {/* Header */}
      <header className="glass-card border-b border-white/5 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-indigo-500/20 flex items-center justify-center">
                <Brain className="w-5 h-5 text-indigo-400" />
              </div>
              <span className="font-outfit font-bold text-xl text-white">Clarity Engine</span>
            </div>
            <div className="flex items-center gap-3">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => navigate("/values")}
                className="text-slate-400 hover:text-white"
                data-testid="settings-btn"
              >
                <Settings className="w-5 h-5" />
              </Button>
              <div className="flex items-center gap-2">
                <span className="text-sm text-slate-400 hidden sm:block">{user?.name}</span>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={handleLogout}
                  className="text-slate-400 hover:text-white"
                  data-testid="logout-btn"
                >
                  <LogOut className="w-5 h-5" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome Section */}
        <div className="mb-8">
          <h1 className="font-outfit text-3xl font-bold text-white mb-2">
            Welcome back, {user?.name?.split(" ")[0]}
          </h1>
          <p className="text-slate-400">
            {decisions.length === 0 
              ? "Start your first decision to get clarity."
              : "Continue analyzing your decisions or start a new one."}
          </p>
        </div>

        {/* Stats Grid */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8" data-testid="stats-section">
            <div className="bg-slate-900/50 border border-white/5 rounded-2xl p-6">
              <div className="flex items-center justify-between mb-2">
                <span className="text-slate-400 text-sm">Total Decisions</span>
                <BarChart3 className="w-5 h-5 text-indigo-400" />
              </div>
              <p className="font-outfit text-3xl font-bold text-white">{stats.total_decisions}</p>
            </div>
            <div className="bg-slate-900/50 border border-white/5 rounded-2xl p-6">
              <div className="flex items-center justify-between mb-2">
                <span className="text-slate-400 text-sm">Completed Analysis</span>
                <CheckCircle className="w-5 h-5 text-emerald-400" />
              </div>
              <p className="font-outfit text-3xl font-bold text-white">{stats.completed_decisions}</p>
            </div>
            <div className="bg-slate-900/50 border border-white/5 rounded-2xl p-6">
              <div className="flex items-center justify-between mb-2">
                <span className="text-slate-400 text-sm">Most Common Type</span>
                <Briefcase className="w-5 h-5 text-blue-400" />
              </div>
              <p className="font-outfit text-xl font-bold text-white">
                {Object.entries(stats.decision_types || {}).sort((a, b) => b[1] - a[1])[0]?.[0] || "N/A"}
              </p>
            </div>
          </div>
        )}

        {/* New Decision CTA */}
        <div className="mb-8">
          <Button
            onClick={() => navigate("/decision/new")}
            className="bg-indigo-500 hover:bg-indigo-600 text-white rounded-xl px-6 py-6 text-lg primary-glow hover-lift"
            data-testid="new-decision-btn"
          >
            <Plus className="w-5 h-5 mr-2" />
            New Decision
          </Button>
        </div>

        {/* Decisions List */}
        <div>
          <h2 className="font-outfit text-xl font-semibold text-white mb-4">Your Decisions</h2>
          
          {decisions.length === 0 ? (
            <div className="bg-slate-900/50 border border-white/5 rounded-2xl p-12 text-center">
              <Brain className="w-12 h-12 text-slate-600 mx-auto mb-4" />
              <p className="text-slate-400 mb-4">No decisions yet. Start your first one!</p>
              <Button
                onClick={() => navigate("/decision/new")}
                variant="outline"
                className="border-indigo-500/30 text-indigo-400 hover:bg-indigo-500/10"
                data-testid="empty-state-new-btn"
              >
                Create Decision
              </Button>
            </div>
          ) : (
            <div className="space-y-4" data-testid="decisions-list">
              {decisions.map((decision) => {
                const typeConfig = DECISION_TYPES[decision.decision_type] || DECISION_TYPES.Career;
                const statusConfig = STATUS_CONFIG[decision.status] || STATUS_CONFIG.draft;
                const TypeIcon = typeConfig.icon;
                const StatusIcon = statusConfig.icon;

                return (
                  <div
                    key={decision.decision_id}
                    onClick={() => navigate(`/decision/${decision.decision_id}`)}
                    className="bg-slate-900/50 border border-white/5 rounded-2xl p-6 cursor-pointer hover:border-indigo-500/30 transition-all hover-lift group"
                    data-testid={`decision-card-${decision.decision_id}`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-start gap-4">
                        <div className={`w-12 h-12 rounded-xl ${typeConfig.bg} flex items-center justify-center`}>
                          <TypeIcon className={`w-6 h-6 ${typeConfig.color}`} />
                        </div>
                        <div>
                          <h3 className="font-outfit font-semibold text-lg text-white mb-1 group-hover:text-indigo-300 transition-colors">
                            {decision.title}
                          </h3>
                          <div className="flex items-center gap-3">
                            <Badge variant="outline" className="border-white/10 text-slate-400">
                              {decision.decision_type}
                            </Badge>
                            <span className={`flex items-center gap-1 text-sm ${statusConfig.color}`}>
                              <StatusIcon className={`w-4 h-4 ${statusConfig.spin ? "animate-spin" : ""}`} />
                              {statusConfig.label}
                            </span>
                          </div>
                          <p className="text-sm text-slate-500 mt-2">
                            {decision.options?.length || 0} options • {new Date(decision.created_at).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      <ChevronRight className="w-5 h-5 text-slate-600 group-hover:text-indigo-400 transition-colors" />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default Dashboard;
