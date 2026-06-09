import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Progress } from "@/components/ui/progress";
import { 
  Brain, ArrowLeft, ArrowRight, Briefcase, Building, 
  Heart, DollarSign, Plus, X, Sparkles, AlertTriangle
} from "lucide-react";
import { toast } from "sonner";
import { API } from "@/App";

const DECISION_TYPES = [
  { value: "Career", label: "Career", icon: Briefcase, description: "Job changes, promotions, skill development" },
  { value: "Business", label: "Business", icon: Building, description: "Investments, partnerships, strategy" },
  { value: "Relationship", label: "Relationship", icon: Heart, description: "Personal connections, commitments" },
  { value: "Money", label: "Money", icon: DollarSign, description: "Financial decisions, purchases, savings" }
];

const STEPS = [
  { id: 1, title: "Decision Type", description: "What category?" },
  { id: 2, title: "Your Options", description: "What are you choosing between?" },
  { id: 3, title: "Pros & Cons", description: "Weigh each option" },
  { id: 4, title: "Fears & Non-Negotiables", description: "What's holding you back?" },
  { id: 5, title: "Review & Analyze", description: "Get AI clarity" }
];

const NewDecision = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const [formData, setFormData] = useState({
    title: "",
    decision_type: "",
    context: "",
    options: [
      { name: "", pros: [""], cons: [""] },
      { name: "", pros: [""], cons: [""] }
    ],
    fears: [""],
    non_negotiables: [""]
  });

  const progress = (step / STEPS.length) * 100;

  const updateOption = (index, field, value) => {
    const newOptions = [...formData.options];
    newOptions[index] = { ...newOptions[index], [field]: value };
    setFormData({ ...formData, options: newOptions });
  };

  const addListItem = (optionIndex, listType) => {
    const newOptions = [...formData.options];
    newOptions[optionIndex][listType] = [...newOptions[optionIndex][listType], ""];
    setFormData({ ...formData, options: newOptions });
  };

  const updateListItem = (optionIndex, listType, itemIndex, value) => {
    const newOptions = [...formData.options];
    newOptions[optionIndex][listType][itemIndex] = value;
    setFormData({ ...formData, options: newOptions });
  };

  const removeListItem = (optionIndex, listType, itemIndex) => {
    const newOptions = [...formData.options];
    newOptions[optionIndex][listType] = newOptions[optionIndex][listType].filter((_, i) => i !== itemIndex);
    setFormData({ ...formData, options: newOptions });
  };

  const addOption = () => {
    if (formData.options.length < 5) {
      setFormData({
        ...formData,
        options: [...formData.options, { name: "", pros: [""], cons: [""] }]
      });
    }
  };

  const removeOption = (index) => {
    if (formData.options.length > 2) {
      setFormData({
        ...formData,
        options: formData.options.filter((_, i) => i !== index)
      });
    }
  };

  const addFear = () => setFormData({ ...formData, fears: [...formData.fears, ""] });
  const updateFear = (index, value) => {
    const newFears = [...formData.fears];
    newFears[index] = value;
    setFormData({ ...formData, fears: newFears });
  };
  const removeFear = (index) => {
    setFormData({ ...formData, fears: formData.fears.filter((_, i) => i !== index) });
  };

  const addNonNeg = () => setFormData({ ...formData, non_negotiables: [...formData.non_negotiables, ""] });
  const updateNonNeg = (index, value) => {
    const newNonNegs = [...formData.non_negotiables];
    newNonNegs[index] = value;
    setFormData({ ...formData, non_negotiables: newNonNegs });
  };
  const removeNonNeg = (index) => {
    setFormData({ ...formData, non_negotiables: formData.non_negotiables.filter((_, i) => i !== index) });
  };

  const canProceed = () => {
    switch (step) {
      case 1: return formData.decision_type && formData.title;
      case 2: return formData.options.every(opt => opt.name.trim());
      case 3: return true;
      case 4: return true;
      case 5: return true;
      default: return false;
    }
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      const token = localStorage.getItem("token");
      
      // Clean up empty strings
      const cleanedData = {
        ...formData,
        options: formData.options.map(opt => ({
          name: opt.name,
          pros: opt.pros.filter(p => p.trim()),
          cons: opt.cons.filter(c => c.trim())
        })),
        fears: formData.fears.filter(f => f.trim()),
        non_negotiables: formData.non_negotiables.filter(n => n.trim())
      };

      // Create decision
      const createRes = await fetch(`${API}/decisions`, {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          ...(token && { "Authorization": `Bearer ${token}` })
        },
        credentials: "include",
        body: JSON.stringify(cleanedData)
      });

      if (!createRes.ok) throw new Error("Failed to create decision");
      const decision = await createRes.json();

      // Navigate immediately to see progress
      navigate(`/decision/${decision.decision_id}`, { 
        state: { startAnalysis: true } 
      });
    } catch (error) {
      toast.error(error.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#020617]">
      {/* Header */}
      <header className="glass-card border-b border-white/5">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <Button
              variant="ghost"
              onClick={() => step > 1 ? setStep(step - 1) : navigate("/dashboard")}
              className="text-slate-400 hover:text-white"
              data-testid="back-btn"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              {step > 1 ? "Back" : "Dashboard"}
            </Button>
            <div className="flex items-center gap-2">
              <Brain className="w-5 h-5 text-indigo-400" />
              <span className="text-white font-medium">New Decision</span>
            </div>
          </div>
        </div>
      </header>

      {/* Progress Bar */}
      <div className="max-w-4xl mx-auto px-4 pt-6">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm text-slate-500">Step {step} of {STEPS.length}</span>
          <span className="text-sm text-indigo-400">{STEPS[step - 1].title}</span>
        </div>
        <Progress value={progress} className="h-1 bg-slate-800" />
      </div>

      {/* Content */}
      <main className="max-w-4xl mx-auto px-4 py-8">
        {/* Step 1: Decision Type */}
        {step === 1 && (
          <div className="fade-in" data-testid="step-1">
            <h2 className="font-outfit text-2xl font-bold text-white mb-2">What type of decision is this?</h2>
            <p className="text-slate-400 mb-8">This helps tailor the analysis to your situation.</p>

            <div className="mb-8">
              <Label className="text-slate-300 mb-3 block">Decision Title</Label>
              <Input
                placeholder="e.g., Should I take the new job offer?"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                className="bg-slate-800/50 border-white/10 text-lg py-6"
                data-testid="decision-title-input"
              />
            </div>

            <RadioGroup 
              value={formData.decision_type} 
              onValueChange={(value) => setFormData({ ...formData, decision_type: value })}
              className="grid grid-cols-1 md:grid-cols-2 gap-4"
            >
              {DECISION_TYPES.map(({ value, label, icon: Icon, description }) => (
                <Label
                  key={value}
                  className={`bg-slate-900/50 border rounded-2xl p-6 cursor-pointer transition-all ${
                    formData.decision_type === value 
                      ? "border-indigo-500 bg-indigo-500/10" 
                      : "border-white/5 hover:border-white/20"
                  }`}
                  data-testid={`type-${value.toLowerCase()}`}
                >
                  <RadioGroupItem value={value} className="sr-only" />
                  <div className="flex items-start gap-4">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                      formData.decision_type === value ? "bg-indigo-500/20" : "bg-slate-800"
                    }`}>
                      <Icon className={`w-6 h-6 ${
                        formData.decision_type === value ? "text-indigo-400" : "text-slate-400"
                      }`} />
                    </div>
                    <div>
                      <h3 className="font-outfit font-semibold text-white mb-1">{label}</h3>
                      <p className="text-sm text-slate-500">{description}</p>
                    </div>
                  </div>
                </Label>
              ))}
            </RadioGroup>

            <div className="mt-8">
              <Label className="text-slate-300 mb-3 block">Additional Context (optional)</Label>
              <Textarea
                placeholder="Any background info that might help with the analysis..."
                value={formData.context}
                onChange={(e) => setFormData({ ...formData, context: e.target.value })}
                className="bg-slate-800/50 border-white/10 min-h-[100px]"
                data-testid="context-input"
              />
            </div>
          </div>
        )}

        {/* Step 2: Options */}
        {step === 2 && (
          <div className="fade-in" data-testid="step-2">
            <h2 className="font-outfit text-2xl font-bold text-white mb-2">What are your options?</h2>
            <p className="text-slate-400 mb-8">List 2-5 options you're considering.</p>

            <div className="space-y-4">
              {formData.options.map((option, index) => (
                <div 
                  key={index}
                  className="bg-slate-900/50 border border-white/5 rounded-2xl p-6"
                >
                  <div className="flex items-center justify-between mb-4">
                    <span className="font-outfit font-semibold text-indigo-400">Option {index + 1}</span>
                    {formData.options.length > 2 && (
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => removeOption(index)}
                        className="text-slate-500 hover:text-red-400"
                        data-testid={`remove-option-${index}`}
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                  <Input
                    placeholder="e.g., Accept the job offer"
                    value={option.name}
                    onChange={(e) => updateOption(index, "name", e.target.value)}
                    className="bg-slate-800/50 border-white/10"
                    data-testid={`option-name-${index}`}
                  />
                </div>
              ))}
            </div>

            {formData.options.length < 5 && (
              <Button
                variant="outline"
                onClick={addOption}
                className="mt-4 border-dashed border-white/10 text-slate-400 hover:text-white"
                data-testid="add-option-btn"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Option
              </Button>
            )}
          </div>
        )}

        {/* Step 3: Pros & Cons */}
        {step === 3 && (
          <div className="fade-in" data-testid="step-3">
            <h2 className="font-outfit text-2xl font-bold text-white mb-2">Weigh each option</h2>
            <p className="text-slate-400 mb-8">List the pros and cons for each option.</p>

            <div className="space-y-6">
              {formData.options.map((option, optIndex) => (
                <div 
                  key={optIndex}
                  className="bg-slate-900/50 border border-white/5 rounded-2xl p-6"
                >
                  <h3 className="font-outfit font-semibold text-white mb-4">{option.name || `Option ${optIndex + 1}`}</h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Pros */}
                    <div>
                      <Label className="text-emerald-400 text-sm mb-3 block">Pros</Label>
                      <div className="space-y-2">
                        {option.pros.map((pro, proIndex) => (
                          <div key={proIndex} className="flex gap-2">
                            <Input
                              placeholder="Add a pro..."
                              value={pro}
                              onChange={(e) => updateListItem(optIndex, "pros", proIndex, e.target.value)}
                              className="bg-slate-800/50 border-white/10"
                              data-testid={`pro-${optIndex}-${proIndex}`}
                            />
                            {option.pros.length > 1 && (
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => removeListItem(optIndex, "pros", proIndex)}
                                className="text-slate-500 hover:text-red-400 shrink-0"
                              >
                                <X className="w-4 h-4" />
                              </Button>
                            )}
                          </div>
                        ))}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => addListItem(optIndex, "pros")}
                          className="text-emerald-400 hover:text-emerald-300"
                        >
                          <Plus className="w-3 h-3 mr-1" /> Add Pro
                        </Button>
                      </div>
                    </div>

                    {/* Cons */}
                    <div>
                      <Label className="text-red-400 text-sm mb-3 block">Cons</Label>
                      <div className="space-y-2">
                        {option.cons.map((con, conIndex) => (
                          <div key={conIndex} className="flex gap-2">
                            <Input
                              placeholder="Add a con..."
                              value={con}
                              onChange={(e) => updateListItem(optIndex, "cons", conIndex, e.target.value)}
                              className="bg-slate-800/50 border-white/10"
                              data-testid={`con-${optIndex}-${conIndex}`}
                            />
                            {option.cons.length > 1 && (
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => removeListItem(optIndex, "cons", conIndex)}
                                className="text-slate-500 hover:text-red-400 shrink-0"
                              >
                                <X className="w-4 h-4" />
                              </Button>
                            )}
                          </div>
                        ))}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => addListItem(optIndex, "cons")}
                          className="text-red-400 hover:text-red-300"
                        >
                          <Plus className="w-3 h-3 mr-1" /> Add Con
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Step 4: Fears & Non-Negotiables */}
        {step === 4 && (
          <div className="fade-in" data-testid="step-4">
            <h2 className="font-outfit text-2xl font-bold text-white mb-2">What's holding you back?</h2>
            <p className="text-slate-400 mb-8">Understanding your fears and boundaries helps identify biases.</p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Fears */}
              <div className="bg-slate-900/50 border border-white/5 rounded-2xl p-6">
                <div className="flex items-center gap-2 mb-4">
                  <AlertTriangle className="w-5 h-5 text-amber-400" />
                  <Label className="text-amber-400 font-medium">Fears & Concerns</Label>
                </div>
                <p className="text-sm text-slate-500 mb-4">What worries you about this decision?</p>
                <div className="space-y-2">
                  {formData.fears.map((fear, index) => (
                    <div key={index} className="flex gap-2">
                      <Input
                        placeholder="e.g., What if I fail?"
                        value={fear}
                        onChange={(e) => updateFear(index, e.target.value)}
                        className="bg-slate-800/50 border-white/10"
                        data-testid={`fear-${index}`}
                      />
                      {formData.fears.length > 1 && (
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => removeFear(index)}
                          className="text-slate-500 hover:text-red-400 shrink-0"
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                  ))}
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={addFear}
                    className="text-amber-400 hover:text-amber-300"
                  >
                    <Plus className="w-3 h-3 mr-1" /> Add Fear
                  </Button>
                </div>
              </div>

              {/* Non-Negotiables */}
              <div className="bg-slate-900/50 border border-white/5 rounded-2xl p-6">
                <div className="flex items-center gap-2 mb-4">
                  <Sparkles className="w-5 h-5 text-violet-400" />
                  <Label className="text-violet-400 font-medium">Non-Negotiables</Label>
                </div>
                <p className="text-sm text-slate-500 mb-4">What must any option have?</p>
                <div className="space-y-2">
                  {formData.non_negotiables.map((item, index) => (
                    <div key={index} className="flex gap-2">
                      <Input
                        placeholder="e.g., Work-life balance"
                        value={item}
                        onChange={(e) => updateNonNeg(index, e.target.value)}
                        className="bg-slate-800/50 border-white/10"
                        data-testid={`non-neg-${index}`}
                      />
                      {formData.non_negotiables.length > 1 && (
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => removeNonNeg(index)}
                          className="text-slate-500 hover:text-red-400 shrink-0"
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                  ))}
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={addNonNeg}
                    className="text-violet-400 hover:text-violet-300"
                  >
                    <Plus className="w-3 h-3 mr-1" /> Add Non-Negotiable
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Step 5: Review */}
        {step === 5 && (
          <div className="fade-in" data-testid="step-5">
            <h2 className="font-outfit text-2xl font-bold text-white mb-2">Review Your Decision</h2>
            <p className="text-slate-400 mb-8">Make sure everything looks right before analysis.</p>

            <div className="bg-slate-900/50 border border-white/5 rounded-2xl p-6 mb-6">
              <h3 className="font-outfit text-lg font-semibold text-white mb-4">{formData.title}</h3>
              <div className="flex items-center gap-2 mb-4">
                <span className="px-3 py-1 bg-indigo-500/20 text-indigo-400 rounded-full text-sm">
                  {formData.decision_type}
                </span>
              </div>
              {formData.context && (
                <p className="text-slate-400 text-sm">{formData.context}</p>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
              {formData.options.map((opt, idx) => (
                <div key={idx} className="bg-slate-900/50 border border-white/5 rounded-xl p-4">
                  <h4 className="font-semibold text-white mb-2">{opt.name}</h4>
                  <div className="text-sm">
                    <span className="text-emerald-400">{opt.pros.filter(p => p).length} pros</span>
                    <span className="text-slate-600 mx-2">•</span>
                    <span className="text-red-400">{opt.cons.filter(c => c).length} cons</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="bg-indigo-500/10 border border-indigo-500/20 rounded-2xl p-6">
              <div className="flex items-center gap-3 mb-3">
                <Sparkles className="w-6 h-6 text-indigo-400" />
                <h4 className="font-outfit font-semibold text-white">Ready for AI Analysis</h4>
              </div>
              <p className="text-slate-400 text-sm">
                The Clarity Engine will analyze your decision for biases, simulate scenarios, 
                and score each option against your values.
              </p>
            </div>
          </div>
        )}

        {/* Navigation */}
        <div className="flex justify-end mt-8 pt-6 border-t border-white/5">
          {step < 5 ? (
            <Button
              onClick={() => setStep(step + 1)}
              disabled={!canProceed()}
              className="bg-indigo-500 hover:bg-indigo-600 text-white rounded-xl px-6"
              data-testid="next-step-btn"
            >
              Continue
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          ) : (
            <Button
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="bg-indigo-500 hover:bg-indigo-600 text-white rounded-xl px-8 py-6 text-lg primary-glow"
              data-testid="analyze-btn"
            >
              {isSubmitting ? (
                <>
                  <Brain className="w-5 h-5 mr-2 animate-pulse" />
                  Analyzing...
                </>
              ) : (
                <>
                  <Sparkles className="w-5 h-5 mr-2" />
                  Get Clarity
                </>
              )}
            </Button>
          )}
        </div>
      </main>
    </div>
  );
};

export default NewDecision;
