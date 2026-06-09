import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Shield, Brain, Target, Sparkles, ChevronRight, Lock } from "lucide-react";

const LandingPage = () => {
  const navigate = useNavigate();

  const features = [
    {
      icon: Brain,
      title: "Decision Canvas",
      description: "Structure your options, pros, cons, and constraints in a clear visual framework."
    },
    {
      icon: Target,
      title: "Bias Detection",
      description: "AI identifies emotional biases, fear-based thinking, and social pressure influences."
    },
    {
      icon: Sparkles,
      title: "Scenario Simulation",
      description: "See best, worst, and most likely outcomes with probability ranges."
    },
    {
      icon: Shield,
      title: "Values Alignment",
      description: "Every option scored against your personal values for clarity."
    }
  ];

  return (
    <div className="min-h-screen bg-[#020617] relative overflow-hidden">
      {/* Hero Glow Effect */}
      <div className="absolute inset-0 hero-glow pointer-events-none" />
      
      {/* Navigation */}
      <nav className="relative z-10 glass-card border-b border-white/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-indigo-500/20 flex items-center justify-center">
                <Brain className="w-5 h-5 text-indigo-400" />
              </div>
              <span className="font-outfit font-bold text-xl text-white">Clarity Engine</span>
            </div>
            <div className="flex items-center gap-4">
              <Button 
                variant="ghost" 
                className="text-slate-400 hover:text-white"
                onClick={() => navigate("/auth")}
                data-testid="login-btn"
              >
                Sign In
              </Button>
              <Button 
                className="bg-indigo-500 hover:bg-indigo-600 text-white rounded-full px-6"
                onClick={() => navigate("/auth")}
                data-testid="get-started-btn"
              >
                Get Started
              </Button>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative z-10 pt-20 pb-32 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-indigo-500/10 border border-indigo-500/20 mb-8 fade-in">
            <Lock className="w-4 h-4 text-indigo-400 privacy-pulse" />
            <span className="text-sm text-indigo-300">Privacy-First • Zero Data Training</span>
          </div>
          
          <h1 className="font-outfit text-5xl md:text-7xl font-bold text-white tracking-tight mb-6 fade-in stagger-1">
            Think Better.
            <br />
            <span className="text-gradient">Decide Clearer.</span>
          </h1>
          
          <p className="text-lg md:text-xl text-slate-400 max-w-2xl mx-auto mb-10 leading-relaxed fade-in stagger-2">
            Not an AI that gives advice. An AI that helps you think through decisions 
            with structured analysis, bias detection, and scenario simulation.
          </p>
          
          <div className="flex flex-col sm:flex-row gap-4 justify-center fade-in stagger-3">
            <Button 
              size="lg"
              className="bg-indigo-500 hover:bg-indigo-600 text-white rounded-full px-8 py-6 text-lg primary-glow hover-lift"
              onClick={() => navigate("/auth")}
              data-testid="hero-cta-btn"
            >
              Start Your First Decision
              <ChevronRight className="w-5 h-5 ml-2" />
            </Button>
            <Button 
              size="lg"
              variant="outline"
              className="border-white/10 text-slate-300 hover:bg-white/5 rounded-full px-8 py-6 text-lg"
              data-testid="learn-more-btn"
            >
              See How It Works
            </Button>
          </div>
        </div>
      </section>

      {/* Feature Cards */}
      <section className="relative z-10 pb-32 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((feature, idx) => (
              <div 
                key={feature.title}
                className={`bg-slate-900/50 border border-white/5 rounded-2xl p-6 hover:border-indigo-500/30 transition-colors duration-300 hover-lift fade-in stagger-${idx + 1}`}
              >
                <div className="w-12 h-12 rounded-xl bg-indigo-500/10 flex items-center justify-center mb-4">
                  <feature.icon className="w-6 h-6 text-indigo-400" />
                </div>
                <h3 className="font-outfit font-semibold text-lg text-white mb-2">{feature.title}</h3>
                <p className="text-slate-400 text-sm leading-relaxed">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="relative z-10 pb-32 px-4">
        <div className="max-w-4xl mx-auto">
          <h2 className="font-outfit text-3xl md:text-4xl font-semibold text-white text-center mb-16">
            How Clarity Engine Works
          </h2>
          
          <div className="space-y-8">
            {[
              { step: "01", title: "Define Your Decision", desc: "Input your options, what you're weighing, and your constraints." },
              { step: "02", title: "Set Your Values", desc: "Tell us what matters most: Freedom, Stability, Growth, Family, Money, Peace." },
              { step: "03", title: "Get Clarity", desc: "Receive bias detection, scenario analysis, and a confidence score." },
              { step: "04", title: "Decide With Confidence", desc: "Move forward knowing you've thought it through properly." }
            ].map((item, idx) => (
              <div key={item.step} className="flex gap-6 items-start tracing-beam pl-4">
                <span className="font-outfit text-4xl font-bold text-indigo-500/30">{item.step}</span>
                <div>
                  <h4 className="font-outfit font-semibold text-lg text-white mb-1">{item.title}</h4>
                  <p className="text-slate-400">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 border-t border-white/5 py-8 px-4">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Brain className="w-5 h-5 text-indigo-400" />
            <span className="text-slate-400 text-sm">Clarity Engine © 2025</span>
          </div>
          <div className="flex items-center gap-2 text-slate-500 text-sm">
            <Shield className="w-4 h-4" />
            <span>Your data is encrypted and never used for training</span>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
