import { useState, useEffect } from "react";
import { useParams, useLocation } from "wouter";
import { useMutation, useQuery } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import {
  Loader2, Brain, CheckCircle2, ArrowRight, Clock,
  Target, Sparkles, Trophy, AlertCircle, Heart, Users,
  BookOpen, Shield, TrendingUp, Lightbulb, ChevronRight,
  Zap, BarChart3, GraduationCap, Eye
} from "lucide-react";

const fadeSlide = {
  initial: { opacity: 0, x: 40 },
  animate: { opacity: 1, x: 0, transition: { duration: 0.4, ease: "easeOut" } },
  exit: { opacity: 0, x: -40, transition: { duration: 0.3 } },
};

const LIKERT_OPTIONS = [
  { value: 1, label: "Strongly Disagree" },
  { value: 2, label: "Disagree" },
  { value: 3, label: "Neutral" },
  { value: 4, label: "Agree" },
  { value: 5, label: "Strongly Agree" },
];

export default function AssessmentPage() {
  const params = useParams<{ candidateId: string }>();
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const searchParams = new URLSearchParams(window.location.search);
  const jobPostingId = searchParams.get("job");

  const [phase, setPhase] = useState<"intro" | "guidelines" | "loading" | "question" | "irt_done" | "behavioral" | "completed" | "error">("intro");
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [currentQuestion, setCurrentQuestion] = useState<any>(null);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [showFeedback, setShowFeedback] = useState(false);
  const [lastAnswer, setLastAnswer] = useState<any>(null);
  const [questionsAnswered, setQuestionsAnswered] = useState(0);
  const [totalQuestions, setTotalQuestions] = useState(20);
  const [finalScore, setFinalScore] = useState(0);
  const [theta, setTheta] = useState(0);
  const [startTime, setStartTime] = useState(0);
  const [jobContext, setJobContext] = useState<any>(null);
  const [explanationHistory, setExplanationHistory] = useState<any[]>([]);
  const [showExplanationPanel, setShowExplanationPanel] = useState(true);

  const [behavioralQuestions, setBehavioralQuestions] = useState<any[]>([]);
  const [behavioralAnswers, setBehavioralAnswers] = useState<Record<string, number>>({});
  const [currentBehavioralIndex, setCurrentBehavioralIndex] = useState(0);
  const [skillContext, setSkillContext] = useState<any>(null);

  const [questionTabSwitches, setQuestionTabSwitches] = useState(0);
  const [focusLostAt, setFocusLostAt] = useState<number | null>(null);
  const [questionFocusLostMs, setQuestionFocusLostMs] = useState(0);
  const [totalTabSwitches, setTotalTabSwitches] = useState(0);
  const [tabWarningVisible, setTabWarningVisible] = useState(false);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (phase !== "question" && phase !== "behavioral") return;
      if (document.hidden) {
        setFocusLostAt(Date.now());
        setQuestionTabSwitches(prev => prev + 1);
        setTotalTabSwitches(prev => prev + 1);
        setTabWarningVisible(true);
        if (sessionId) {
          fetch(`/api/assessment/${sessionId}/integrity-event`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              event_type: "tab_hidden",
              timestamp_ms: Date.now(),
              details: { question_number: questionsAnswered + 1, phase },
            }),
          }).catch(() => {});
        }
      } else {
        if (focusLostAt) {
          const lostDuration = Date.now() - focusLostAt;
          setQuestionFocusLostMs(prev => prev + lostDuration);
          setFocusLostAt(null);
          if (sessionId) {
            fetch(`/api/assessment/${sessionId}/integrity-event`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                event_type: "tab_visible",
                timestamp_ms: Date.now(),
                details: { away_duration_ms: lostDuration, question_number: questionsAnswered + 1 },
              }),
            }).catch(() => {});
          }
        }
        setTimeout(() => setTabWarningVisible(false), 4000);
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, [phase, sessionId, focusLostAt, questionsAnswered]);

  useEffect(() => {
    if (jobPostingId && !jobContext) {
      fetch(`/api/assessment/job-info/${jobPostingId}`)
        .then(r => r.ok ? r.json() : null)
        .then(data => {
          if (data) setJobContext(data);
        })
        .catch(() => {});
    }
  }, [jobPostingId]);

  const startMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/assessment/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          candidate_id: params.candidateId,
          job_posting_id: jobPostingId,
        }),
      });
      if (!res.ok) {
        const text = await res.text();
        throw new Error(text);
      }
      return res.json();
    },
    onSuccess: (data) => {
      setSessionId(data.session_id);
      setQuestionsAnswered(data.questions_answered || 0);
      setTotalQuestions(data.total_questions || 20);
      if (data.job_context) setJobContext(data.job_context);
      if (data.skill_context) setSkillContext(data.skill_context);
      if (data.status === "completed") {
        setFinalScore(data.score || 0);
        setPhase("irt_done");
      } else if (data.next_question) {
        setCurrentQuestion(data.next_question);
        setStartTime(Date.now());
        setPhase("question");
      } else {
        setPhase("error");
      }
    },
    onError: (e: Error) => {
      toast({ title: "Error starting assessment", description: e.message, variant: "destructive" });
      setPhase("error");
    },
  });

  const answerMutation = useMutation({
    mutationFn: async ({ questionId, selectedIndex }: { questionId: string; selectedIndex: number }) => {
      const responseTime = Date.now() - startTime;
      const res = await fetch(`/api/assessment/${sessionId}/answer`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question_id: questionId,
          selected_index: selectedIndex,
          response_time_ms: responseTime,
          tab_switches: questionTabSwitches,
          focus_lost_duration_ms: questionFocusLostMs,
        }),
      });
      if (!res.ok) throw new Error(await res.text());
      return res.json();
    },
    onSuccess: (data) => {
      setLastAnswer(data);
      setShowFeedback(true);
      setQuestionsAnswered(data.questions_answered);
      setTheta(data.theta);

      setExplanationHistory(prev => [...prev, {
        questionNumber: data.questions_answered,
        questionText: currentQuestion?.question_text,
        category: currentQuestion?.category,
        isCorrect: data.is_correct,
        explanation: data.explanation,
        selectedIndex: selectedAnswer,
        correctIndex: data.correct_index,
        options: currentQuestion?.options,
      }]);
    },
    onError: (e: Error) => {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    },
  });

  const behavioralSubmitMutation = useMutation({
    mutationFn: async (answers: Record<string, number>) => {
      const answerList = Object.entries(answers).map(([question_id, rating]) => ({
        question_id,
        rating,
      }));
      const res = await fetch(`/api/assessment/behavioral/submit/${params.candidateId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers: answerList }),
      });
      if (!res.ok) throw new Error(await res.text());
      return res.json();
    },
    onSuccess: () => {
      setPhase("completed");
    },
    onError: (e: Error) => {
      toast({ title: "Error submitting behavioral assessment", description: e.message, variant: "destructive" });
    },
  });

  const loadBehavioralQuestions = async () => {
    try {
      const res = await fetch("/api/assessment/behavioral/questions");
      if (!res.ok) throw new Error("Failed to load questions");
      const data = await res.json();
      setBehavioralQuestions(data);
      setCurrentBehavioralIndex(0);
      setPhase("behavioral");
    } catch {
      setPhase("completed");
    }
  };

  const handleStart = () => {
    setPhase("loading");
    startMutation.mutate();
  };

  const handleAnswer = (index: number) => {
    if (selectedAnswer !== null || answerMutation.isPending) return;
    setSelectedAnswer(index);
    answerMutation.mutate({ questionId: currentQuestion.id, selectedIndex: index });
  };

  const handleNextQuestion = () => {
    setShowFeedback(false);
    setSelectedAnswer(null);
    setQuestionTabSwitches(0);
    setQuestionFocusLostMs(0);
    if (lastAnswer?.status === "completed" || !lastAnswer?.next_question) {
      setFinalScore(lastAnswer?.score || 0);
      setPhase("irt_done");
    } else {
      setCurrentQuestion(lastAnswer.next_question);
      setStartTime(Date.now());
    }
  };

  const handleBehavioralRating = (questionId: string, rating: number) => {
    setBehavioralAnswers(prev => ({ ...prev, [questionId]: rating }));
    setTimeout(() => {
      if (currentBehavioralIndex < behavioralQuestions.length - 1) {
        setCurrentBehavioralIndex(prev => prev + 1);
      }
    }, 300);
  };

  const handleBehavioralSubmit = () => {
    behavioralSubmitMutation.mutate(behavioralAnswers);
  };

  const progress = totalQuestions > 0 ? (questionsAnswered / totalQuestions) * 100 : 0;
  const behavioralProgress = behavioralQuestions.length > 0
    ? (Object.keys(behavioralAnswers).length / behavioralQuestions.length) * 100
    : 0;

  if (phase === "intro") {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white flex items-center justify-center p-4">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }} className="w-full max-w-2xl">
          <Card className="border-0 shadow-xl">
            <CardContent className="p-10 text-center">
              <motion.div
                initial={{ scale: 0.8 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
                className="w-20 h-20 bg-gradient-to-br from-purple-500 to-violet-600 rounded-3xl flex items-center justify-center mx-auto mb-8 shadow-lg shadow-purple-500/30"
              >
                <Brain className="w-10 h-10 text-white" />
              </motion.div>
              <h1 className="text-3xl font-bold text-slate-900 mb-3 tracking-tight">
                {!jobPostingId ? "Skill Verification" : "Talent Assessment"}
              </h1>
              {jobContext && (
                <div className="mb-4">
                  <Badge className="bg-purple-100 text-purple-700 border-purple-200 text-sm px-3 py-1">
                    {jobContext.title}
                  </Badge>
                </div>
              )}
              {!jobPostingId && (
                <div className="mb-4">
                  <Badge className="bg-violet-100 text-violet-700 border-violet-200 text-sm px-3 py-1">
                    <Target className="w-3.5 h-3.5 mr-1 inline" />
                    Self-Directed Skill Benchmark
                  </Badge>
                </div>
              )}
              <p className="text-slate-500 mb-6 leading-relaxed">
                {!jobPostingId
                  ? "This assessment verifies your proficiency across the skills detected from your CV. Each skill is tested at multiple difficulty levels to accurately benchmark your expertise."
                  : "This assessment evaluates your professional competencies through two carefully designed parts: an adaptive technical evaluation tailored to your specialization, followed by a behavioral profile."}
              </p>
              <div className="bg-purple-50 rounded-xl p-4 mb-6 text-center">
                <Clock className="w-6 h-6 text-purple-500 mx-auto mb-2" />
                <p className="text-lg font-bold text-purple-700">Estimated Time: 15-25 minutes</p>
                <p className="text-xs text-purple-400 mt-1">Part 1: Technical (10-20 min) · Part 2: Behavioral (5 min)</p>
              </div>
              <div className="grid grid-cols-2 gap-4 mb-8">
                <div className="bg-slate-50 rounded-xl p-4 text-center">
                  <Brain className="w-5 h-5 text-purple-500 mx-auto mb-2" />
                  <p className="text-xs font-bold text-slate-700">{!jobPostingId ? "Part 1: Skill Verification" : "Part 1: Technical"}</p>
                  <p className="text-xs text-slate-400">{!jobPostingId ? "Adaptive questions tailored to your detected skills" : "Scenario-based questions that adapt to your ability level"}</p>
                </div>
                <div className="bg-slate-50 rounded-xl p-4 text-center">
                  <Heart className="w-5 h-5 text-rose-500 mx-auto mb-2" />
                  <p className="text-xs font-bold text-slate-700">Part 2: Behavioral</p>
                  <p className="text-xs text-slate-400">Work style and personality profile assessment</p>
                </div>
              </div>
              <Button
                className="w-full bg-gradient-to-r from-purple-600 to-violet-600 py-6 text-lg rounded-xl shadow-lg shadow-purple-500/25 hover:-translate-y-0.5 transition-all"
                onClick={() => setPhase("guidelines")}
              >
                Continue
                <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    );
  }

  if (phase === "guidelines") {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white py-8 px-4">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="max-w-3xl mx-auto">
          <div className="text-center mb-8">
            <div className="w-14 h-14 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg shadow-indigo-500/30">
              <BookOpen className="w-7 h-7 text-white" />
            </div>
            <h1 className="text-2xl font-bold text-slate-900 mb-2">Assessment Guidelines</h1>
            <p className="text-slate-500">Please read these guidelines carefully before starting</p>
          </div>

          <Card className="border-0 shadow-lg mb-6">
            <CardContent className="p-6">
              <div className="flex items-start gap-4 mb-5">
                <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center flex-shrink-0">
                  <Lightbulb className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-slate-900 mb-1">Our Philosophy</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    This assessment uses <span className="font-medium text-indigo-600">Item Response Theory (IRT)</span>, the same
                    scientific framework behind standardized tests like the GRE and GMAT. Instead of asking everyone the same
                    questions, the system <span className="font-medium">adapts to your ability level in real-time</span> — selecting
                    harder questions when you answer correctly and easier ones when you need them. This means you get a more
                    accurate measurement of your true ability in fewer questions.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="grid gap-4 md:grid-cols-2 mb-6">
            <Card className="border-0 shadow-md">
              <CardContent className="p-5">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 bg-emerald-50 rounded-lg flex items-center justify-center flex-shrink-0">
                    <Target className="w-5 h-5 text-emerald-600" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-slate-900 text-sm mb-1">Adaptive Difficulty</h4>
                    <p className="text-xs text-slate-500 leading-relaxed">
                      Questions automatically adjust to find your exact skill level. Don't be discouraged
                      if questions get harder — it means you're performing well.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-md">
              <CardContent className="p-5">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 bg-amber-50 rounded-lg flex items-center justify-center flex-shrink-0">
                    <GraduationCap className="w-5 h-5 text-amber-600" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-slate-900 text-sm mb-1">Learn as You Go</h4>
                    <p className="text-xs text-slate-500 leading-relaxed">
                      After each question, you'll see a detailed explanation of the correct answer.
                      This assessment is designed to be a learning experience, not just an evaluation.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-md">
              <CardContent className="p-5">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 bg-purple-50 rounded-lg flex items-center justify-center flex-shrink-0">
                    <Shield className="w-5 h-5 text-purple-600" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-slate-900 text-sm mb-1">Fair & Evidence-Based</h4>
                    <p className="text-xs text-slate-500 leading-relaxed">
                      Every question is calibrated with psychometric parameters. Your score reflects
                      genuine ability — not memorization or test-taking tricks.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-md">
              <CardContent className="p-5">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 bg-rose-50 rounded-lg flex items-center justify-center flex-shrink-0">
                    <BarChart3 className="w-5 h-5 text-rose-600" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-slate-900 text-sm mb-1">Comprehensive Analysis</h4>
                    <p className="text-xs text-slate-500 leading-relaxed">
                      At the end, you'll receive a full data analysis of your strengths, gaps,
                      and potential — helping you understand your professional profile.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card className="border-0 shadow-md bg-gradient-to-r from-indigo-50 to-purple-50 mb-8">
            <CardContent className="p-5">
              <h4 className="font-semibold text-slate-900 text-sm mb-3 flex items-center gap-2">
                <Zap className="w-4 h-4 text-indigo-600" /> Quick Tips
              </h4>
              <div className="grid gap-2 text-xs text-slate-600">
                <div className="flex items-start gap-2">
                  <ChevronRight className="w-3.5 h-3.5 text-indigo-500 mt-0.5 flex-shrink-0" />
                  <span>Read each scenario carefully — questions are designed with real-world context</span>
                </div>
                <div className="flex items-start gap-2">
                  <ChevronRight className="w-3.5 h-3.5 text-indigo-500 mt-0.5 flex-shrink-0" />
                  <span>Take your time; there's no penalty for thinking through your answer</span>
                </div>
                <div className="flex items-start gap-2">
                  <ChevronRight className="w-3.5 h-3.5 text-indigo-500 mt-0.5 flex-shrink-0" />
                  <span>Review the explanation after each answer to build your understanding</span>
                </div>
                <div className="flex items-start gap-2">
                  <ChevronRight className="w-3.5 h-3.5 text-indigo-500 mt-0.5 flex-shrink-0" />
                  <span>The assessment may end early once your ability level is determined with confidence</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Button
            className="w-full bg-gradient-to-r from-purple-600 to-violet-600 py-6 text-lg rounded-xl shadow-lg shadow-purple-500/25 hover:-translate-y-0.5 transition-all"
            onClick={handleStart}
          >
            <Brain className="w-5 h-5 mr-2" />
            Begin Assessment
          </Button>
        </motion.div>
      </div>
    );
  }

  if (phase === "loading") {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white flex items-center justify-center">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center">
          <Loader2 className="w-10 h-10 text-purple-600 animate-spin mx-auto mb-4" />
          <p className="text-slate-500">Preparing your personalized assessment...</p>
          {jobContext && (
            <p className="text-xs text-slate-400 mt-2">Tailored for: {jobContext.title}</p>
          )}
        </motion.div>
      </div>
    );
  }

  if (phase === "error") {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white flex items-center justify-center p-4">
        <Card className="max-w-md border-0 shadow-xl">
          <CardContent className="p-8 text-center">
            <div className="w-16 h-16 bg-amber-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <AlertCircle className="w-8 h-8 text-amber-500" />
            </div>
            <h2 className="text-xl font-bold text-slate-900 mb-2">Assessment Not Ready</h2>
            <p className="text-slate-500 mb-6">The assessment questions haven't been generated yet. Please contact the employer.</p>
            <Button variant="outline" onClick={() => setLocation("/")}>Go Home</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (phase === "irt_done") {
    const correctCount = explanationHistory.filter(e => e.isCorrect).length;
    const incorrectCount = explanationHistory.filter(e => !e.isCorrect).length;

    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white py-8 px-4">
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: "spring", damping: 20 }} className="max-w-4xl mx-auto">
          <Card className="border-0 shadow-xl mb-6">
            <CardContent className="p-10 text-center">
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.3, type: "spring", stiffness: 200 }}
                className="w-20 h-20 bg-gradient-to-br from-emerald-400 to-teal-500 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg shadow-emerald-500/30"
              >
                <CheckCircle2 className="w-10 h-10 text-white" />
              </motion.div>
              <h1 className="text-2xl font-bold text-slate-900 mb-2">Part 1 Complete!</h1>
              <p className="text-slate-500 mb-6">Technical assessment finished. Here's your performance summary:</p>

              <div className="grid grid-cols-3 gap-4 mb-6">
                <div className="bg-gradient-to-br from-teal-50 to-emerald-50 rounded-xl p-4">
                  <p className="text-3xl font-bold text-teal-600">{finalScore.toFixed(0)}</p>
                  <p className="text-xs text-slate-500 mt-1">Score / 100</p>
                </div>
                <div className="bg-gradient-to-br from-emerald-50 to-green-50 rounded-xl p-4">
                  <p className="text-3xl font-bold text-emerald-600">{correctCount}</p>
                  <p className="text-xs text-slate-500 mt-1">Correct</p>
                </div>
                <div className="bg-gradient-to-br from-slate-50 to-gray-50 rounded-xl p-4">
                  <p className="text-3xl font-bold text-slate-600">{incorrectCount}</p>
                  <p className="text-xs text-slate-500 mt-1">Incorrect</p>
                </div>
              </div>

              {explanationHistory.length > 0 && (
                <div className="text-left mb-6">
                  <h3 className="font-semibold text-slate-800 mb-3 flex items-center gap-2">
                    <Eye className="w-4 h-4 text-purple-500" /> Question Review
                  </h3>
                  <div className="space-y-2 max-h-60 overflow-y-auto pr-2">
                    {explanationHistory.map((item, i) => (
                      <div key={i} className={`text-sm p-3 rounded-lg border ${item.isCorrect ? 'bg-emerald-50/50 border-emerald-100' : 'bg-red-50/50 border-red-100'}`}>
                        <div className="flex items-start gap-2">
                          <div className={`w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 ${item.isCorrect ? 'bg-emerald-500' : 'bg-red-500'}`}>
                            {item.isCorrect ? <CheckCircle2 className="w-3 h-3 text-white" /> : <AlertCircle className="w-3 h-3 text-white" />}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-slate-700 font-medium text-xs line-clamp-2">{item.questionText}</p>
                            <Badge variant="secondary" className="text-[10px] mt-1 capitalize">{item.category}</Badge>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <p className="text-slate-400 text-sm mb-6">
                Now let's move on to Part 2 — a short behavioral profile to understand your work style.
                This takes about 5 minutes.
              </p>
              <Button
                className="w-full bg-gradient-to-r from-rose-500 to-pink-600 py-5 text-lg rounded-xl shadow-lg shadow-rose-500/20"
                onClick={loadBehavioralQuestions}
              >
                <Heart className="w-5 h-5 mr-2" /> Start Behavioral Profile
              </Button>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    );
  }

  if (phase === "behavioral") {
    const currentQ = behavioralQuestions[currentBehavioralIndex];
    const allAnswered = Object.keys(behavioralAnswers).length === behavioralQuestions.length;

    return (
      <div className="min-h-screen bg-gradient-to-b from-rose-50/50 to-white">
        <div className="max-w-3xl mx-auto px-4 py-8">
          <div className="mb-8">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-gradient-to-br from-rose-500 to-pink-600 rounded-xl flex items-center justify-center">
                  <Heart className="w-5 h-5 text-white" />
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-900">Part 2: Behavioral Profile</p>
                  <p className="text-xs text-slate-400">
                    {Object.keys(behavioralAnswers).length} of {behavioralQuestions.length} answered
                  </p>
                </div>
              </div>
              <Badge variant="secondary" className="text-xs capitalize">
                {currentQ?.trait || "personality"}
              </Badge>
            </div>
            <Progress value={behavioralProgress} className="h-2 bg-slate-100" />
          </div>

          <AnimatePresence mode="wait">
            <motion.div key={currentBehavioralIndex} {...fadeSlide}>
              <Card className="border-0 shadow-xl mb-6">
                <CardContent className="p-8">
                  <p className="text-xs text-slate-400 uppercase tracking-wider mb-2">
                    Question {currentBehavioralIndex + 1} of {behavioralQuestions.length}
                  </p>
                  <h2 className="text-xl font-semibold text-slate-900 leading-relaxed mb-8">
                    {currentQ?.question_text}
                  </h2>
                  <div className="space-y-3">
                    {LIKERT_OPTIONS.map((option) => {
                      const isSelected = behavioralAnswers[currentQ?.id] === option.value;
                      return (
                        <motion.button
                          key={option.value}
                          whileHover={{ scale: 1.01 }}
                          whileTap={{ scale: 0.99 }}
                          onClick={() => handleBehavioralRating(currentQ.id, option.value)}
                          className={`w-full text-left p-5 rounded-xl border-2 transition-all duration-200 ${
                            isSelected
                              ? "border-rose-400 bg-rose-50 ring-2 ring-rose-200"
                              : "border-slate-200 bg-white hover:border-rose-300 hover:bg-rose-50/30"
                          }`}
                        >
                          <div className="flex items-center gap-4">
                            <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold flex-shrink-0 ${
                              isSelected ? "bg-rose-500 text-white" : "bg-slate-100 text-slate-500"
                            }`}>
                              {option.value}
                            </div>
                            <span className="text-slate-700">{option.label}</span>
                          </div>
                        </motion.button>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </AnimatePresence>

          <div className="flex items-center justify-between">
            <Button
              variant="outline"
              disabled={currentBehavioralIndex === 0}
              onClick={() => setCurrentBehavioralIndex(prev => Math.max(0, prev - 1))}
            >
              Previous
            </Button>
            <div className="flex gap-1">
              {behavioralQuestions.map((q: any, i: number) => (
                <button
                  key={i}
                  onClick={() => setCurrentBehavioralIndex(i)}
                  className={`w-2.5 h-2.5 rounded-full transition-all ${
                    i === currentBehavioralIndex ? "bg-rose-500 scale-125" :
                    behavioralAnswers[q.id] ? "bg-rose-300" : "bg-slate-200"
                  }`}
                />
              ))}
            </div>
            {allAnswered ? (
              <Button
                className="bg-gradient-to-r from-rose-500 to-pink-600 shadow-lg"
                onClick={handleBehavioralSubmit}
                disabled={behavioralSubmitMutation.isPending}
              >
                {behavioralSubmitMutation.isPending ? (
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 mr-2" />
                )}
                Submit
              </Button>
            ) : (
              <Button
                variant="outline"
                disabled={currentBehavioralIndex === behavioralQuestions.length - 1}
                onClick={() => setCurrentBehavioralIndex(prev => Math.min(behavioralQuestions.length - 1, prev + 1))}
              >
                Next
              </Button>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (phase === "completed") {
    const correctCount = explanationHistory.filter(e => e.isCorrect).length;

    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white flex items-center justify-center p-4">
        <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: "spring", damping: 20 }}>
          <Card className="max-w-lg border-0 shadow-xl">
            <CardContent className="p-10 text-center">
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.3, type: "spring", stiffness: 200 }}
                className="w-24 h-24 bg-gradient-to-br from-emerald-400 to-teal-500 rounded-full flex items-center justify-center mx-auto mb-8 shadow-lg shadow-emerald-500/30"
              >
                <Trophy className="w-12 h-12 text-white" />
              </motion.div>
              <h1 className="text-3xl font-bold text-slate-900 mb-2">Assessment Complete!</h1>
              <p className="text-slate-500 mb-6">Thank you for completing both parts of the assessment.</p>
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5 }}
                className="bg-gradient-to-br from-slate-50 to-teal-50/30 rounded-2xl p-6 mb-8"
              >
                <p className="text-sm text-slate-400 mb-1">Technical Score</p>
                <p className="text-6xl font-bold bg-gradient-to-r from-teal-600 to-emerald-500 bg-clip-text text-transparent">
                  {finalScore.toFixed(0)}
                </p>
                <p className="text-sm text-slate-400 mt-1">out of 100</p>
                <div className="mt-4 flex items-center justify-center gap-4 text-sm text-slate-500">
                  <span>{questionsAnswered} technical questions</span>
                  <span>·</span>
                  <span>{correctCount} correct</span>
                  <span>·</span>
                  <span>Behavioral profile</span>
                </div>
              </motion.div>
              <Button
                className="w-full bg-gradient-to-r from-teal-600 to-emerald-600 py-5 text-lg rounded-xl shadow-lg shadow-teal-500/20 mb-4"
                onClick={() => setLocation(`/results/${params.candidateId}`)}
              >
                <Trophy className="w-5 h-5 mr-2" /> View Full Results & Analysis
              </Button>
              <p className="text-sm text-slate-400">Your detailed gap analysis and potential report are ready.</p>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    );
  }

  const lastExplanation = explanationHistory[explanationHistory.length - 1];

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
      <AnimatePresence>
        {tabWarningVisible && (
          <motion.div
            initial={{ opacity: 0, y: -40 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -40 }}
            className="fixed top-0 left-0 right-0 z-50 bg-red-600 text-white px-4 py-3 flex items-center justify-center gap-2 shadow-lg"
          >
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
            <span className="text-sm font-medium">
              Tab switch detected! Leaving the assessment tab is being monitored and recorded.
              {totalTabSwitches > 1 && ` (${totalTabSwitches} switches detected)`}
            </span>
          </motion.div>
        )}
      </AnimatePresence>
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="mb-6">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-violet-600 rounded-xl flex items-center justify-center">
                <Brain className="w-5 h-5 text-white" />
              </div>
              <div>
                <p className="text-sm font-medium text-slate-900">
                  Part 1: Technical · Question {questionsAnswered + 1}
                  {jobContext && <span className="text-purple-500 ml-2">— {jobContext.title}</span>}
                </p>
                <p className="text-xs text-slate-400">of up to {totalQuestions}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Badge variant="secondary" className="text-xs capitalize">
                {currentQuestion?.category || "general"}
              </Badge>
              <button
                onClick={() => setShowExplanationPanel(!showExplanationPanel)}
                className="text-xs text-slate-400 hover:text-slate-600 flex items-center gap-1 transition-colors"
              >
                <BookOpen className="w-3.5 h-3.5" />
                {showExplanationPanel ? "Hide" : "Show"} Panel
              </button>
            </div>
          </div>
          <Progress value={progress} className="h-2 bg-slate-100" />
        </div>

        <div className={`grid gap-6 ${showExplanationPanel ? 'lg:grid-cols-[1fr,380px]' : 'max-w-3xl mx-auto'}`}>
          <div>
            <AnimatePresence mode="wait">
              <motion.div key={currentQuestion?.id} {...fadeSlide}>
                <Card className="border-0 shadow-xl mb-4">
                  <CardContent className="p-8">
                    <div className="flex items-center gap-2 mb-4">
                      <Badge variant="outline" className="text-[10px] uppercase tracking-wider text-purple-600 border-purple-200 bg-purple-50">
                        {currentQuestion?.category || "general"}
                      </Badge>
                      <span className="text-[10px] text-slate-400">Q{questionsAnswered + 1}</span>
                    </div>
                    <h2 className="text-lg font-semibold text-slate-900 leading-relaxed mb-8">
                      {currentQuestion?.question_text}
                    </h2>
                    <div className="space-y-3">
                      {currentQuestion?.options?.map((option: string, index: number) => {
                        let style = "border-slate-200 bg-white hover:border-purple-300 hover:bg-purple-50/30";
                        if (showFeedback) {
                          if (index === lastAnswer?.correct_index) {
                            style = "border-emerald-400 bg-emerald-50 ring-2 ring-emerald-200";
                          } else if (index === selectedAnswer && !lastAnswer?.is_correct) {
                            style = "border-red-400 bg-red-50 ring-2 ring-red-200";
                          } else {
                            style = "border-slate-100 bg-slate-50 opacity-50";
                          }
                        } else if (selectedAnswer === index) {
                          style = "border-purple-400 bg-purple-50 ring-2 ring-purple-200";
                        }

                        return (
                          <motion.button
                            key={index}
                            whileHover={!showFeedback && selectedAnswer === null ? { scale: 1.01 } : {}}
                            whileTap={!showFeedback && selectedAnswer === null ? { scale: 0.99 } : {}}
                            onClick={() => handleAnswer(index)}
                            disabled={selectedAnswer !== null}
                            className={`w-full text-left p-5 rounded-xl border-2 transition-all duration-200 ${style}`}
                          >
                            <div className="flex items-start gap-4">
                              <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold flex-shrink-0 ${
                                showFeedback && index === lastAnswer?.correct_index
                                  ? "bg-emerald-500 text-white"
                                  : showFeedback && index === selectedAnswer && !lastAnswer?.is_correct
                                    ? "bg-red-500 text-white"
                                    : selectedAnswer === index
                                      ? "bg-purple-500 text-white"
                                      : "bg-slate-100 text-slate-500"
                              }`}>
                                {String.fromCharCode(65 + index)}
                              </div>
                              <span className="text-slate-700 pt-1 text-sm leading-relaxed">{option}</span>
                            </div>
                          </motion.button>
                        );
                      })}
                    </div>

                    <AnimatePresence>
                      {showFeedback && lastAnswer && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          exit={{ opacity: 0, height: 0 }}
                          className="mt-6"
                        >
                          <div className={`rounded-xl p-5 ${lastAnswer.is_correct ? "bg-emerald-50 border border-emerald-200" : "bg-red-50 border border-red-200"}`}>
                            <div className="flex items-center gap-2 mb-3">
                              {lastAnswer.is_correct ? (
                                <><CheckCircle2 className="w-5 h-5 text-emerald-600" /><span className="font-semibold text-emerald-700">Correct!</span></>
                              ) : (
                                <><AlertCircle className="w-5 h-5 text-red-600" /><span className="font-semibold text-red-700">Incorrect</span></>
                              )}
                            </div>
                            {lastAnswer.explanation && (
                              <p className="text-sm text-slate-700 leading-relaxed">{lastAnswer.explanation}</p>
                            )}
                          </div>
                          <Button
                            className="w-full mt-4 bg-gradient-to-r from-purple-600 to-violet-600 py-5 rounded-xl shadow-md"
                            onClick={handleNextQuestion}
                          >
                            {lastAnswer.status === "completed" || !lastAnswer.next_question
                              ? "See Results"
                              : "Next Question"}
                            <ArrowRight className="w-4 h-4 ml-2" />
                          </Button>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </CardContent>
                </Card>
              </motion.div>
            </AnimatePresence>
          </div>

          {showExplanationPanel && (
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="hidden lg:block"
            >
              <Card className="border-0 shadow-lg sticky top-8">
                <CardContent className="p-5">
                  <h3 className="font-semibold text-slate-900 text-sm mb-4 flex items-center gap-2">
                    <Lightbulb className="w-4 h-4 text-amber-500" />
                    Learning Insights
                  </h3>

                  {explanationHistory.length === 0 ? (
                    <div className="text-center py-8">
                      <div className="w-12 h-12 bg-slate-50 rounded-xl flex items-center justify-center mx-auto mb-3">
                        <BookOpen className="w-6 h-6 text-slate-300" />
                      </div>
                      <p className="text-xs text-slate-400">Answer your first question to see explanations and insights here.</p>
                    </div>
                  ) : (
                    <div className="space-y-3 max-h-[calc(100vh-200px)] overflow-y-auto pr-1">
                      {[...explanationHistory].reverse().map((item, i) => (
                        <motion.div
                          key={explanationHistory.length - 1 - i}
                          initial={i === 0 ? { opacity: 0, y: -10 } : {}}
                          animate={{ opacity: 1, y: 0 }}
                          className={`p-3 rounded-lg border text-xs ${
                            item.isCorrect
                              ? 'bg-emerald-50/70 border-emerald-100'
                              : 'bg-red-50/70 border-red-100'
                          }`}
                        >
                          <div className="flex items-center gap-2 mb-1.5">
                            <div className={`w-4 h-4 rounded-full flex items-center justify-center flex-shrink-0 ${
                              item.isCorrect ? 'bg-emerald-500' : 'bg-red-500'
                            }`}>
                              {item.isCorrect
                                ? <CheckCircle2 className="w-2.5 h-2.5 text-white" />
                                : <AlertCircle className="w-2.5 h-2.5 text-white" />}
                            </div>
                            <span className="font-medium text-slate-700">Q{item.questionNumber}</span>
                            <Badge variant="secondary" className="text-[9px] capitalize ml-auto">{item.category}</Badge>
                          </div>
                          <p className="text-slate-600 line-clamp-2 mb-1.5">{item.questionText}</p>
                          {!item.isCorrect && item.options && (
                            <p className="text-emerald-700 text-[11px] mb-1">
                              Correct: {String.fromCharCode(65 + item.correctIndex)}. {item.options[item.correctIndex]}
                            </p>
                          )}
                          {item.explanation && (
                            <p className="text-slate-500 text-[11px] leading-relaxed border-t border-slate-100 pt-1.5 mt-1.5">
                              {item.explanation}
                            </p>
                          )}
                        </motion.div>
                      ))}

                      <div className="border-t border-slate-100 pt-3 mt-3">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-slate-400">Progress</span>
                          <span className="font-medium text-slate-600">
                            {explanationHistory.filter(e => e.isCorrect).length}/{explanationHistory.length} correct
                          </span>
                        </div>
                        <div className="w-full bg-slate-100 rounded-full h-1.5 mt-1.5">
                          <div
                            className="bg-gradient-to-r from-emerald-400 to-teal-500 h-1.5 rounded-full transition-all"
                            style={{
                              width: `${explanationHistory.length > 0
                                ? (explanationHistory.filter(e => e.isCorrect).length / explanationHistory.length) * 100
                                : 0}%`
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
}
