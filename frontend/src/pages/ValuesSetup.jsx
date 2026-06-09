import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Brain, ArrowRight, Heart, Shield, Sparkles, DollarSign, Users, Leaf, Check } from "lucide-react";
import { toast } from "sonner";
import { API } from "@/App";

const VALUES = [
  { key: "Freedom", icon: Sparkles, description: "Independence, autonomy, flexibility" },
  { key: "Stability", icon: Shield, description: "Security, predictability, safety" },
  { key: "Growth", icon: ArrowRight, description: "Learning, progress, development" },
  { key: "Family", icon: Users, description: "Relationships, loved ones, connection" },
  { key: "Money", icon: DollarSign, description: "Financial security, wealth, income" },
  { key: "Peace", icon: Leaf, description: "Calm, balance, low stress" }
];

const ValuesSetup = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const isNewUser = location.state?.isNewUser;
  const [values, setValues] = useState({
    Freedom: 5,
    Stability: 5,
    Growth: 5,
    Family: 5,
    Money: 5,
    Peace: 5
  });
  const [isLoading, setIsLoading] = useState(false);

  const handleValueChange = (key, value) => {
    setValues(prev => ({ ...prev, [key]: value[0] }));
  };

  const handleSubmit = async () => {
    setIsLoading(true);
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API}/users/values`, {
        method: "PUT",
        headers: { 
          "Content-Type": "application/json",
          ...(token && { "Authorization": `Bearer ${token}` })
        },
        credentials: "include",
        body: JSON.stringify({ values })
      });

      if (!response.ok) throw new Error("Failed to save values");

      toast.success("Values saved successfully!");
      navigate("/dashboard");
    } catch (error) {
      toast.error(error.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#020617] relative overflow-hidden">
      <div className="absolute inset-0 hero-glow pointer-events-none" />
      
      <div className="relative z-10 max-w-2xl mx-auto px-4 py-12">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-indigo-500/20 mb-6">
            <Heart className="w-7 h-7 text-indigo-400" />
          </div>
          <h1 className="font-outfit text-3xl md:text-4xl font-bold text-white mb-4">
            {isNewUser ? "Define Your Values" : "Update Your Values"}
          </h1>
          <p className="text-slate-400 max-w-md mx-auto">
            These help the Clarity Engine align decisions with what matters most to you. 
            Rate each value from 1 (low priority) to 10 (high priority).
          </p>
        </div>

        {/* Values Grid */}
        <div className="space-y-6 mb-10">
          {VALUES.map(({ key, icon: Icon, description }) => (
            <div 
              key={key}
              className="bg-slate-900/50 border border-white/5 rounded-2xl p-6 hover:border-indigo-500/20 transition-colors"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-indigo-500/10 flex items-center justify-center">
                    <Icon className="w-5 h-5 text-indigo-400" />
                  </div>
                  <div>
                    <h3 className="font-outfit font-semibold text-white">{key}</h3>
                    <p className="text-sm text-slate-500">{description}</p>
                  </div>
                </div>
                <span className="font-outfit text-2xl font-bold text-indigo-400">
                  {values[key]}
                </span>
              </div>
              <Slider
                value={[values[key]]}
                onValueChange={(value) => handleValueChange(key, value)}
                min={1}
                max={10}
                step={1}
                className="w-full"
                data-testid={`value-slider-${key.toLowerCase()}`}
              />
              <div className="flex justify-between mt-2 text-xs text-slate-600">
                <span>Low Priority</span>
                <span>High Priority</span>
              </div>
            </div>
          ))}
        </div>

        {/* Submit Button */}
        <Button
          onClick={handleSubmit}
          disabled={isLoading}
          className="w-full bg-indigo-500 hover:bg-indigo-600 text-white rounded-xl py-6 text-lg primary-glow"
          data-testid="save-values-btn"
        >
          {isLoading ? (
            "Saving..."
          ) : (
            <>
              <Check className="w-5 h-5 mr-2" />
              Save Values & Continue
            </>
          )}
        </Button>

        {!isNewUser && (
          <Button
            variant="ghost"
            onClick={() => navigate("/dashboard")}
            className="w-full mt-4 text-slate-400 hover:text-white"
            data-testid="skip-values-btn"
          >
            Skip for now
          </Button>
        )}
      </div>
    </div>
  );
};

export default ValuesSetup;
