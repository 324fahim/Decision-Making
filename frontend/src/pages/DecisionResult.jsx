import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Brain, ArrowLeft, AlertTriangle, Target, Sparkles, 
  TrendingUp, TrendingDown, Minus, CheckCircle, XCircle,
  Loader2, RefreshCw, Lightbulb, BarChart3, Shield
} from "lucide-react";
import { toast } from "sonner";
import { API } from "@/App";

const DecisionResult = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [decision, setDecision] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isReanalyzing, setIsReanalyzing] = useState(false);

  const fetchDecision = useCallback(async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API}/decisions/${id}`, {
        credentials: "include",
        headers: token ? { "Authorization": `Bearer ${token}` } : {}
      });
      if (!response.ok) throw new Error("Decision not found");
      const data = await response.json();
      setDecision(data);
      return data;
    } catch (error) {
      toast.error(error.message);
      navigate("/dashboard");
    } finally {
      setIsLoading(false);
    }
  }, [id, navigate]);

  useEffect(() => {
    const init = async () => {
      const data = await fetchDecision();
      
      // Auto-trigger analysis if coming from new decision page
      if (location.state?.startAnalysis && data?.status === "draft") {
        triggerAnalysis();
      }
    };
    init();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const triggerAnalysis = async () => {
    setIsReanalyzing(true);
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API}/decisions/${id}/analyze`, {
        method: "POST",
        credentials: "include",
        headers: token ? { "Authorization": `Bearer ${token}` } : {}
      });
      if (!response.ok) throw new Error("Analysis failed");
      await fetchDecision();
      toast.success("Analysis complete!");
    } catch (error) {
      toast.error(error.message);
      await fetchDecision(); // Refresh to show current state
    } finally {
      setIsReanalyzing(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#020617] flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-indigo-400 animate-spin" />
      </div>
    );
  }

  if (!decision) return null;

  const analysis = decision.analysis;
  const hasAnalysis = analysis && decision.status === "completed";

  return (
    <div className="min-h-screen bg-[#020617]">
      {/* Header */}
      <header className="glass-card border-b border-white/5 sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <Button
              variant="ghost"
              onClick={() => navigate("/dashboard")}
              className="text-slate-400 hover:text-white"
              data-testid="back-to-dashboard-btn"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Dashboard
            </Button>
            <div className="flex items-center gap-2">
              {hasAnalysis && (
                <Button
                  variant="outline"
                  onClick={triggerAnalysis}
                  disabled={isReanalyzing}
                  className="border-white/10 text-slate-300"
                  data-testid="reanalyze-btn"
                >
                  <RefreshCw className={`w-4 h-4 mr-2 ${isReanalyzing ? "animate-spin" : ""}`} />
                  Reanalyze
                </Button>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8">
        {/* Decision Header */}
        <div className="mb-8">
          <Badge variant="outline" className="border-indigo-500/30 text-indigo-400 mb-3">
            {decision.decision_type}
          </Badge>
          <h1 className="font-outfit text-3xl md:text-4xl font-bold text-white mb-3">
            {decision.title}
          </h1>
          {decision.context && (
            <p className="text-slate-400">{decision.context}</p>
          )}
        </div>

        {/* Loading/Analyzing State */}
        {decision.status === "analyzing" && (
          <div className="bg-indigo-500/10 border border-indigo-500/20 rounded-2xl p-8 text-center mb-8">
            <Brain className="w-12 h-12 text-indigo-400 mx-auto mb-4 animate-pulse" />
            <h3 className="font-outfit text-xl font-semibold text-white mb-2">
              Analyzing Your Decision
            </h3>
            <p className="text-slate-400">
              The Clarity Engine is processing your inputs...
            </p>
          </div>
        )}

        {/* No Analysis Yet */}
        {decision.status === "draft" && (
          <div className="bg-slate-900/50 border border-white/5 rounded-2xl p-8 text-center mb-8">
            <Sparkles className="w-12 h-12 text-slate-600 mx-auto mb-4" />
            <h3 className="font-outfit text-xl font-semibold text-white mb-2">
              Ready for Analysis
            </h3>
            <p className="text-slate-400 mb-6">
              Run the AI analysis to get insights on this decision.
            </p>
            <Button
              onClick={triggerAnalysis}
              disabled={isReanalyzing}
              className="bg-indigo-500 hover:bg-indigo-600 text-white"
              data-testid="run-analysis-btn"
            >
              {isReanalyzing ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Analyzing...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 mr-2" />
                  Run Analysis
                </>
              )}
            </Button>
          </div>
        )}

        {/* Analysis Results */}
        {hasAnalysis && (
          <Tabs defaultValue="overview" className="space-y-6">
            <TabsList className="bg-slate-900/50 p-1" data-testid="analysis-tabs">
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="biases">Bias Detection</TabsTrigger>
              <TabsTrigger value="scenarios">Scenarios</TabsTrigger>
              <TabsTrigger value="values">Values</TabsTrigger>
            </TabsList>

            {/* Overview Tab */}
            <TabsContent value="overview" className="space-y-6" data-testid="overview-tab">
              {/* Confidence Meter */}
              <div className="bg-slate-900/50 border border-white/5 rounded-2xl p-6">
                <h3 className="font-outfit text-lg font-semibold text-white mb-6 flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-indigo-400" />
                  Decision Confidence Meter
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm text-slate-400">Confidence</span>
                      <span className="font-outfit font-bold text-emerald-400">
                        {analysis.confidence_meter?.overall_confidence || 0}%
                      </span>
                    </div>
                    <Progress 
                      value={analysis.confidence_meter?.overall_confidence || 0} 
                      className="h-2 bg-slate-800"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm text-slate-400">Risk Level</span>
                      <span className="font-outfit font-bold text-amber-400">
                        {analysis.confidence_meter?.risk_level || 0}%
                      </span>
                    </div>
                    <Progress 
                      value={analysis.confidence_meter?.risk_level || 0} 
                      className="h-2 bg-slate-800"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm text-slate-400">Regret Likelihood</span>
                      <span className="font-outfit font-bold text-red-400">
                        {analysis.confidence_meter?.regret_likelihood || 0}%
                      </span>
                    </div>
                    <Progress 
                      value={analysis.confidence_meter?.regret_likelihood || 0} 
                      className="h-2 bg-slate-800"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm text-slate-400">Clarity Score</span>
                      <span className="font-outfit font-bold text-indigo-400">
                        {analysis.confidence_meter?.clarity_score || 0}%
                      </span>
                    </div>
                    <Progress 
                      value={analysis.confidence_meter?.clarity_score || 0} 
                      className="h-2 bg-slate-800"
                    />
                  </div>
                </div>
              </div>

              {/* Key Insights */}
              <div className="bg-slate-900/50 border border-white/5 rounded-2xl p-6">
                <h3 className="font-outfit text-lg font-semibold text-white mb-4 flex items-center gap-2">
                  <Lightbulb className="w-5 h-5 text-amber-400" />
                  Key Insights
                </h3>
                <ul className="space-y-3">
                  {(analysis.key_insights || []).map((insight, idx) => (
                    <li key={idx} className="flex items-start gap-3">
                      <div className="w-6 h-6 rounded-full bg-amber-500/20 flex items-center justify-center shrink-0 mt-0.5">
                        <span className="text-xs text-amber-400 font-medium">{idx + 1}</span>
                      </div>
                      <p className="text-slate-300">{insight}</p>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Recommendation */}
              <div className="bg-indigo-500/10 border border-indigo-500/20 rounded-2xl p-6">
                <h3 className="font-outfit text-lg font-semibold text-white mb-3 flex items-center gap-2">
                  <Target className="w-5 h-5 text-indigo-400" />
                  Recommendation
                </h3>
                <p className="text-slate-300 leading-relaxed">
                  {analysis.recommendation}
                </p>
              </div>
            </TabsContent>

            {/* Bias Detection Tab */}
            <TabsContent value="biases" className="space-y-6" data-testid="biases-tab">
              <div className="bg-slate-900/50 border border-white/5 rounded-2xl p-6">
                <h3 className="font-outfit text-lg font-semibold text-white mb-6 flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-amber-400" />
                  Detected Biases
                </h3>
                
                {/* Cognitive Biases */}
                <div className="mb-6">
                  <h4 className="text-sm text-slate-500 uppercase tracking-wider mb-3">Cognitive Biases</h4>
                  <div className="flex flex-wrap gap-2">
                    {(analysis.bias_detection?.biases_found || []).map((bias, idx) => (
                      <Badge 
                        key={idx}
                        variant="outline"
                        className="border-amber-500/30 text-amber-400 bg-amber-500/10"
                      >
                        {bias}
                      </Badge>
                    ))}
                  </div>
                </div>

                {/* Emotional Patterns */}
                <div className="mb-6">
                  <h4 className="text-sm text-slate-500 uppercase tracking-wider mb-3">Emotional Patterns</h4>
                  <div className="flex flex-wrap gap-2">
                    {(analysis.bias_detection?.emotional_patterns || []).map((pattern, idx) => (
                      <Badge 
                        key={idx}
                        variant="outline"
                        className="border-pink-500/30 text-pink-400 bg-pink-500/10"
                      >
                        {pattern}
                      </Badge>
                    ))}
                  </div>
                </div>

                {/* Recommendations */}
                <div>
                  <h4 className="text-sm text-slate-500 uppercase tracking-wider mb-3">How to Address</h4>
                  <ul className="space-y-2">
                    {(analysis.bias_detection?.recommendations || []).map((rec, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-slate-300">
                        <CheckCircle className="w-4 h-4 text-emerald-400 mt-1 shrink-0" />
                        {rec}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </TabsContent>

            {/* Scenarios Tab */}
            <TabsContent value="scenarios" className="space-y-6" data-testid="scenarios-tab">
              {(analysis.scenario_simulation?.options || []).map((option, idx) => (
                <div key={idx} className="bg-slate-900/50 border border-white/5 rounded-2xl p-6">
                  <h3 className="font-outfit text-lg font-semibold text-white mb-6">
                    {option.name}
                  </h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {/* Best Case */}
                    <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-4">
                      <div className="flex items-center gap-2 mb-2">
                        <TrendingUp className="w-4 h-4 text-emerald-400" />
                        <span className="text-sm font-medium text-emerald-400">Best Case</span>
                        <span className="ml-auto text-xs text-emerald-400/70">
                          {option.best_case?.probability}%
                        </span>
                      </div>
                      <p className="text-sm text-slate-300">{option.best_case?.description}</p>
                    </div>

                    {/* Most Likely */}
                    <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-4">
                      <div className="flex items-center gap-2 mb-2">
                        <Minus className="w-4 h-4 text-slate-400" />
                        <span className="text-sm font-medium text-slate-400">Most Likely</span>
                        <span className="ml-auto text-xs text-slate-500">
                          {option.most_likely?.probability}%
                        </span>
                      </div>
                      <p className="text-sm text-slate-300">{option.most_likely?.description}</p>
                    </div>

                    {/* Worst Case */}
                    <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4">
                      <div className="flex items-center gap-2 mb-2">
                        <TrendingDown className="w-4 h-4 text-red-400" />
                        <span className="text-sm font-medium text-red-400">Worst Case</span>
                        <span className="ml-auto text-xs text-red-400/70">
                          {option.worst_case?.probability}%
                        </span>
                      </div>
                      <p className="text-sm text-slate-300">{option.worst_case?.description}</p>
                    </div>
                  </div>
                </div>
              ))}
            </TabsContent>

            {/* Values Tab */}
            <TabsContent value="values" className="space-y-6" data-testid="values-tab">
              <div className="bg-slate-900/50 border border-white/5 rounded-2xl p-6">
                <h3 className="font-outfit text-lg font-semibold text-white mb-6 flex items-center gap-2">
                  <Shield className="w-5 h-5 text-violet-400" />
                  Values Alignment Scores
                </h3>
                
                <div className="space-y-6">
                  {(analysis.values_alignment?.scores || []).map((score, idx) => (
                    <div key={idx} className="border-b border-white/5 pb-6 last:border-0 last:pb-0">
                      <div className="flex items-center justify-between mb-3">
                        <h4 className="font-medium text-white">{score.option}</h4>
                        <span className={`font-outfit text-2xl font-bold ${
                          score.alignment_score >= 70 ? "text-emerald-400" :
                          score.alignment_score >= 40 ? "text-amber-400" : "text-red-400"
                        }`}>
                          {score.alignment_score}%
                        </span>
                      </div>
                      <Progress 
                        value={score.alignment_score} 
                        className="h-2 bg-slate-800 mb-4"
                      />
                      <div className="flex flex-wrap gap-4">
                        <div>
                          <span className="text-xs text-slate-500 uppercase">Aligned</span>
                          <div className="flex flex-wrap gap-1 mt-1">
                            {(score.aligned_values || []).map((val, i) => (
                              <Badge key={i} className="bg-emerald-500/20 text-emerald-400 border-0">
                                {val}
                              </Badge>
                            ))}
                          </div>
                        </div>
                        <div>
                          <span className="text-xs text-slate-500 uppercase">Conflicting</span>
                          <div className="flex flex-wrap gap-1 mt-1">
                            {(score.conflicting_values || []).map((val, i) => (
                              <Badge key={i} className="bg-red-500/20 text-red-400 border-0">
                                {val}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </TabsContent>
          </Tabs>
        )}

        {/* Options Summary */}
        <div className="mt-8">
          <h3 className="font-outfit text-lg font-semibold text-white mb-4">Your Options</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {decision.options?.map((opt, idx) => (
              <div key={idx} className="bg-slate-900/50 border border-white/5 rounded-xl p-4">
                <h4 className="font-medium text-white mb-3">{opt.name}</h4>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-emerald-400 text-xs uppercase">Pros</span>
                    <ul className="mt-1 space-y-1">
                      {opt.pros?.filter(p => p).map((pro, i) => (
                        <li key={i} className="flex items-start gap-1 text-slate-400">
                          <CheckCircle className="w-3 h-3 text-emerald-400 mt-1 shrink-0" />
                          {pro}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <span className="text-red-400 text-xs uppercase">Cons</span>
                    <ul className="mt-1 space-y-1">
                      {opt.cons?.filter(c => c).map((con, i) => (
                        <li key={i} className="flex items-start gap-1 text-slate-400">
                          <XCircle className="w-3 h-3 text-red-400 mt-1 shrink-0" />
                          {con}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
};

export default DecisionResult;
