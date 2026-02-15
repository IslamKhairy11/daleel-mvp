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
  Target, Sparkles, Trophy, AlertCircle, Heart, Users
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

  const [phase, setPhase] = useState<"intro" | "loading" | "question" | "irt_done" | "behavioral" | "completed" | "error">("intro");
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

  const [behavioralQuestions, setBehavioralQuestions] = useState<any[]>([]);
  const [behavioralAnswers, setBehavioralAnswers] = useState<Record<string, number>>({});
  const [currentBehavioralIndex, setCurrentBehavioralIndex] = useState(0);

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

      setTimeout(() => {
        setShowFeedback(false);
        setSelectedAnswer(null);

        if (data.status === "completed" || !data.next_question) {
          setFinalScore(data.score || 0);
          setPhase("irt_done");
        } else {
          setCurrentQuestion(data.next_question);
          setStartTime(Date.now());
        }
      }, 2000);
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
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
          <Card className="max-w-lg border-0 shadow-xl">
            <CardContent className="p-10 text-center">
              <motion.div
                initial={{ scale: 0.8 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
                className="w-20 h-20 bg-gradient-to-br from-purple-500 to-violet-600 rounded-3xl flex items-center justify-center mx-auto mb-8 shadow-lg shadow-purple-500/30"
              >
                <Brain className="w-10 h-10 text-white" />
              </motion.div>
              <h1 className="text-3xl font-bold text-slate-900 mb-3 tracking-tight">Talent Assessment</h1>
              <p className="text-slate-500 mb-6 leading-relaxed">
                This assessment has two parts: an adaptive technical evaluation that adjusts to your skill level,
                followed by a behavioral profile to understand your work style.
              </p>
              <div className="bg-purple-50 rounded-xl p-4 mb-6 text-center">
                <Clock className="w-6 h-6 text-purple-500 mx-auto mb-2" />
                <p className="text-lg font-bold text-purple-700">Estimated Time: 15-25 minutes</p>
                <p className="text-xs text-purple-400 mt-1">Part 1: Technical (10-20 min) · Part 2: Behavioral (5 min)</p>
              </div>
              <div className="grid grid-cols-2 gap-4 mb-8">
                <div className="bg-slate-50 rounded-xl p-4 text-center">
                  <Brain className="w-5 h-5 text-purple-500 mx-auto mb-2" />
                  <p className="text-xs font-bold text-slate-700">Part 1: Technical</p>
                  <p className="text-xs text-slate-400">Adaptive questions that adjust to your ability</p>
                </div>
                <div className="bg-slate-50 rounded-xl p-4 text-center">
                  <Heart className="w-5 h-5 text-rose-500 mx-auto mb-2" />
                  <p className="text-xs font-bold text-slate-700">Part 2: Behavioral</p>
                  <p className="text-xs text-slate-400">Work style and personality profile</p>
                </div>
              </div>
              <Button
                className="w-full bg-gradient-to-r from-purple-600 to-violet-600 py-6 text-lg rounded-xl shadow-lg shadow-purple-500/25 hover:-translate-y-0.5 transition-all"
                onClick={handleStart}
              >
                Begin Assessment
                <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    );
  }

  if (phase === "loading") {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white flex items-center justify-center">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center">
          <Loader2 className="w-10 h-10 text-purple-600 animate-spin mx-auto mb-4" />
          <p className="text-slate-500">Preparing your assessment...</p>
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
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white flex items-center justify-center p-4">
        <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: "spring", damping: 20 }}>
          <Card className="max-w-lg border-0 shadow-xl">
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
              <p className="text-slate-500 mb-4">Technical assessment finished. Your score: <span className="font-bold text-teal-600">{finalScore.toFixed(0)}/100</span></p>
              <p className="text-slate-400 text-sm mb-8">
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
                  <span>+</span>
                  <span>Behavioral profile</span>
                </div>
              </motion.div>
              <Button
                className="w-full bg-gradient-to-r from-teal-600 to-emerald-600 py-5 text-lg rounded-xl shadow-lg shadow-teal-500/20 mb-4"
                onClick={() => setLocation(`/results/${params.candidateId}`)}
              >
                <Trophy className="w-5 h-5 mr-2" /> View Full Results
              </Button>
              <p className="text-sm text-slate-400">Your results have been sent to the employer for review.</p>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
      <div className="max-w-3xl mx-auto px-4 py-8">
        <div className="mb-8">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-violet-600 rounded-xl flex items-center justify-center">
                <Brain className="w-5 h-5 text-white" />
              </div>
              <div>
                <p className="text-sm font-medium text-slate-900">Part 1: Technical · Question {questionsAnswered + 1}</p>
                <p className="text-xs text-slate-400">of up to {totalQuestions}</p>
              </div>
            </div>
            <Badge variant="secondary" className="text-xs">
              {currentQuestion?.category || "general"}
            </Badge>
          </div>
          <Progress value={progress} className="h-2 bg-slate-100" />
        </div>

        <AnimatePresence mode="wait">
          <motion.div key={currentQuestion?.id} {...fadeSlide}>
            <Card className="border-0 shadow-xl mb-6">
              <CardContent className="p-8">
                <h2 className="text-xl font-semibold text-slate-900 leading-relaxed mb-8">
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
                          <span className="text-slate-700 pt-1">{option}</span>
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
                      <div className={`rounded-xl p-4 ${lastAnswer.is_correct ? "bg-emerald-50 border border-emerald-200" : "bg-red-50 border border-red-200"}`}>
                        <div className="flex items-center gap-2 mb-2">
                          {lastAnswer.is_correct ? (
                            <><CheckCircle2 className="w-5 h-5 text-emerald-600" /><span className="font-semibold text-emerald-700">Correct!</span></>
                          ) : (
                            <><AlertCircle className="w-5 h-5 text-red-600" /><span className="font-semibold text-red-700">Incorrect</span></>
                          )}
                        </div>
                        {lastAnswer.explanation && (
                          <p className="text-sm text-slate-600">{lastAnswer.explanation}</p>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </CardContent>
            </Card>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
