import { useState, useRef, useEffect } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import EmployerLayout from "@/components/employer/EmployerLayout";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { 
  Sparkles, 
  Loader2,
  User,
  Lightbulb,
  Zap,
  ArrowUp,
  RotateCcw,
  Copy,
  Check,
  FileText,
  Database,
  Users,
  Briefcase,
  TrendingUp,
  Search,
  ChevronRight,
  CalendarDays,
  MessageSquare,
  BarChart3,
  Plus,
  ClipboardList,
  Clock,
  Target,
  Brain,
  Send,
  Wand2
} from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import daleelLogo from "@assets/daleel.ai_-_black_logo_1772068844992.png";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
  isTyping?: boolean;
  sources?: DataSource[];
  action?: ActionCard;
}

interface DataSource {
  type: "candidate" | "job" | "insight" | "document" | "action";
  title: string;
  description: string;
  metadata?: Record<string, string | number>;
}

interface ActionCard {
  type: "job_post" | "interview" | "analysis" | "schedule" | "task";
  title: string;
  description: string;
  status: "pending" | "in_progress" | "completed";
  progress?: number;
  data?: any;
}

const quickActions = [
  { 
    icon: Briefcase, 
    label: "Post New Job", 
    description: "Create and publish a job listing",
    prompt: "Help me create a new job posting for my company",
    color: "bg-blue-50 text-blue-600 border-blue-200"
  },
  { 
    icon: Users, 
    label: "Find Candidates", 
    description: "Search for top matching talent",
    prompt: "Find me the best candidates for my open positions",
    color: "bg-purple-50 text-purple-600 border-purple-200"
  },
  { 
    icon: CalendarDays, 
    label: "Schedule Interviews", 
    description: "Set up interviews with candidates",
    prompt: "Help me schedule interviews with my shortlisted candidates",
    color: "bg-amber-50 text-amber-600 border-amber-200"
  },
  { 
    icon: BarChart3, 
    label: "Pipeline Analytics", 
    description: "Analyze your hiring metrics",
    prompt: "Show me analytics and insights about my hiring pipeline",
    color: "bg-teal-50 text-teal-600 border-teal-200"
  },
  { 
    icon: ClipboardList, 
    label: "Interview Prep", 
    description: "Prepare interview questions",
    prompt: "Help me prepare interview questions for a candidate",
    color: "bg-rose-50 text-rose-600 border-rose-200"
  },
  { 
    icon: MessageSquare, 
    label: "Candidate Outreach", 
    description: "Draft personalized messages",
    prompt: "Help me write outreach messages to potential candidates",
    color: "bg-indigo-50 text-indigo-600 border-indigo-200"
  },
];

const suggestedQuestions = [
  { icon: Zap, text: "What's the status of my open positions?", category: "Pipeline" },
  { icon: Lightbulb, text: "Who are the top candidates this week?", category: "Insights" },
  { icon: Brain, text: "Explain the AI matching algorithm", category: "Understanding" },
  { icon: Target, text: "How can I improve my job descriptions?", category: "Optimization" },
];

const generateMockSources = (query: string): DataSource[] => {
  const lowerQuery = query.toLowerCase();
  
  if (lowerQuery.includes("candidate") || lowerQuery.includes("top") || lowerQuery.includes("find")) {
    return [
      { type: "candidate", title: "Ahmad Hassan - BIM Manager", description: "92% match score, 8 years experience", metadata: { skills: "Revit, AutoCAD, Navisworks", location: "Dubai" } },
      { type: "candidate", title: "Sara Al-Rashid - Structural Engineer", description: "88% match score, 6 years experience", metadata: { skills: "ETABS, SAP2000, Revit", location: "Riyadh" } },
      { type: "candidate", title: "Omar Khalil - MEP Designer", description: "85% match score, 5 years experience", metadata: { skills: "Revit MEP, AutoCAD MEP", location: "Cairo" } },
    ];
  }
  
  if (lowerQuery.includes("job") || lowerQuery.includes("post") || lowerQuery.includes("position")) {
    return [
      { type: "job", title: "Senior BIM Manager", description: "Active posting, 12 applications received", metadata: { status: "Active", location: "Dubai" } },
      { type: "job", title: "Structural Engineer", description: "Posted 2 weeks ago, 8 candidates in review", metadata: { status: "Active", location: "Riyadh" } },
      { type: "action", title: "Create New Job Post", description: "Start a new job listing with AI assistance" },
    ];
  }
  
  if (lowerQuery.includes("interview") || lowerQuery.includes("schedule")) {
    return [
      { type: "document", title: "Interview Guide: Technical Assessment", description: "Best practices for AEC technical interviews" },
      { type: "insight", title: "Upcoming Interviews", description: "3 interviews scheduled this week" },
      { type: "action", title: "Schedule New Interview", description: "Set up an interview with a candidate" },
    ];
  }
  
  if (lowerQuery.includes("analytics") || lowerQuery.includes("metrics") || lowerQuery.includes("pipeline")) {
    return [
      { type: "insight", title: "Pipeline Overview", description: "23 candidates in review, 8 in interview stage, 3 offers pending" },
      { type: "insight", title: "Time to Hire", description: "Average 18 days from application to offer" },
      { type: "insight", title: "Source Effectiveness", description: "AI matches convert 40% better than job board applicants" },
    ];
  }
  
  return [
    { type: "document", title: "Daleel.ai Knowledge Base", description: "Comprehensive AEC talent matching documentation" },
    { type: "insight", title: "Platform Analytics", description: "Real-time insights from your hiring data" },
  ];
};

const generateActionFromQuery = (query: string): ActionCard | undefined => {
  const lowerQuery = query.toLowerCase();
  
  if (lowerQuery.includes("post") && lowerQuery.includes("job")) {
    return {
      type: "job_post",
      title: "Create Job Posting",
      description: "I'll help you create a new job posting. What role are you hiring for?",
      status: "in_progress",
      progress: 25
    };
  }
  
  if (lowerQuery.includes("schedule") && lowerQuery.includes("interview")) {
    return {
      type: "schedule",
      title: "Schedule Interview",
      description: "I'll help you schedule interviews. Which candidates would you like to interview?",
      status: "in_progress",
      progress: 20
    };
  }
  
  if (lowerQuery.includes("interview") && (lowerQuery.includes("prep") || lowerQuery.includes("question"))) {
    return {
      type: "interview",
      title: "Interview Preparation",
      description: "I'll help you prepare for interviews. What role is this for?",
      status: "in_progress",
      progress: 15
    };
  }
  
  if (lowerQuery.includes("analytics") || lowerQuery.includes("analysis") || lowerQuery.includes("metrics")) {
    return {
      type: "analysis",
      title: "Data Analysis",
      description: "Analyzing your hiring data...",
      status: "in_progress",
      progress: 50
    };
  }
  
  return undefined;
};

export default function DaleelyPage() {
  const [, setLocation] = useLocation();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [activeMessageId, setActiveMessageId] = useState<string | null>(null);
  const [activeAction, setActiveAction] = useState<ActionCard | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const { data: employerData } = useQuery({
    queryKey: ["/api/employer/dashboard-stats"],
    enabled: true
  });

  const queryMutation = useMutation({
    mutationFn: async (query: string) => {
      const response = await apiRequest("POST", "/api/ai/daleely/query", {
        query,
        context: {
          currentPage: "Daleely AI Workspace",
        }
      });
      return response.json();
    },
    onSuccess: (data, variables) => {
      const sources = generateMockSources(variables);
      const action = generateActionFromQuery(variables);
      
      if (action) {
        setActiveAction(action);
      }
      
      setMessages(prev => prev.map(msg => 
        msg.isTyping ? { ...msg, content: data.response, isTyping: false, sources, action } : msg
      ));
    },
    onError: () => {
      setMessages(prev => prev.map(msg => 
        msg.isTyping 
          ? { ...msg, content: "I apologize, but I encountered an issue. Please try again.", isTyping: false } 
          : msg
      ));
    }
  });

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, 120) + 'px';
    }
  }, [input]);

  useEffect(() => {
    const lastAssistantMsg = messages.filter(m => m.role === "assistant" && !m.isTyping).pop();
    if (lastAssistantMsg) {
      setActiveMessageId(lastAssistantMsg.id);
    }
  }, [messages]);

  const handleSend = () => {
    if (!input.trim() || queryMutation.isPending) return;

    const userMessage: Message = {
      id: `user-${Date.now()}`,
      role: "user",
      content: input,
      timestamp: new Date(),
    };

    const typingMessage: Message = {
      id: `assistant-${Date.now()}`,
      role: "assistant",
      content: "",
      timestamp: new Date(),
      isTyping: true,
    };

    setMessages(prev => [...prev, userMessage, typingMessage]);
    queryMutation.mutate(input);
    setInput("");
  };

  const handleQuickAction = (prompt: string) => {
    if (queryMutation.isPending) return;
    
    const userMessage: Message = {
      id: `user-${Date.now()}`,
      role: "user",
      content: prompt,
      timestamp: new Date(),
    };

    const typingMessage: Message = {
      id: `assistant-${Date.now()}`,
      role: "assistant",
      content: "",
      timestamp: new Date(),
      isTyping: true,
    };

    setMessages(prev => [...prev, userMessage, typingMessage]);
    queryMutation.mutate(prompt);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const copyToClipboard = (content: string, id: string) => {
    navigator.clipboard.writeText(content);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const clearChat = () => {
    setMessages([]);
    setActiveMessageId(null);
    setActiveAction(null);
  };

  const getSourceIcon = (type: DataSource["type"]) => {
    switch (type) {
      case "candidate": return Users;
      case "job": return Briefcase;
      case "insight": return TrendingUp;
      case "document": return FileText;
      case "action": return Wand2;
      default: return Database;
    }
  };

  const getSourceColor = (type: DataSource["type"]) => {
    switch (type) {
      case "candidate": return "bg-blue-50 text-blue-700 border-blue-200";
      case "job": return "bg-purple-50 text-purple-700 border-purple-200";
      case "insight": return "bg-amber-50 text-amber-700 border-amber-200";
      case "document": return "bg-teal-50 text-teal-700 border-teal-200";
      case "action": return "bg-rose-50 text-rose-700 border-rose-200";
      default: return "bg-gray-50 text-gray-700 border-gray-200";
    }
  };

  const activeMessage = messages.find(m => m.id === activeMessageId);

  return (
    <EmployerLayout>
      <div className="h-[calc(100vh-64px)] flex">
        <div className="flex-1 flex flex-col bg-white">
          <div className="bg-gradient-to-r from-teal-600 via-teal-500 to-emerald-500 px-6 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="relative">
                  <div className="p-2.5 bg-white rounded-xl shadow-sm">
                    <img src={daleelLogo} alt="Daleely" className="h-8 w-8 object-contain" />
                  </div>
                  <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-400 rounded-full border-2 border-teal-500" />
                </div>
                <div>
                  <h1 className="text-white font-semibold text-xl tracking-tight">Daleely AI Workspace</h1>
                  <p className="text-teal-100 text-sm flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 bg-green-400 rounded-full" />
                    Your AI-powered hiring assistant
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {messages.length > 0 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-white/80 hover:text-white hover:bg-white/10"
                    onClick={clearChat}
                  >
                    <RotateCcw className="h-4 w-4 mr-2" />
                    New Chat
                  </Button>
                )}
              </div>
            </div>
          </div>

          <ScrollArea className="flex-1 min-h-0" ref={scrollRef}>
            <div className="p-6 space-y-4 max-w-4xl mx-auto">
              {messages.length === 0 ? (
                <div className="space-y-8 py-8">
                  <div className="text-center">
                    <div className="inline-flex p-5 bg-gradient-to-br from-teal-50 to-emerald-50 rounded-2xl mb-5 shadow-sm">
                      <img src={daleelLogo} alt="Daleely" className="h-16 w-16 object-contain" />
                    </div>
                    <h2 className="font-semibold text-gray-900 text-2xl mb-2">Welcome to Daleely</h2>
                    <p className="text-gray-500 max-w-lg mx-auto">
                      I'm your AI hiring assistant. I can help you post jobs, find candidates, schedule interviews, analyze your pipeline, and automate routine tasks.
                    </p>
                  </div>

                  <div>
                    <h3 className="text-sm font-medium text-gray-700 mb-3 flex items-center gap-2">
                      <Zap className="h-4 w-4 text-amber-500" />
                      Quick Actions
                    </h3>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                      {quickActions.map((action, i) => (
                        <button
                          key={i}
                          onClick={() => handleQuickAction(action.prompt)}
                          className={`p-4 text-left border rounded-xl transition-all hover:shadow-md group ${action.color}`}
                          disabled={queryMutation.isPending}
                        >
                          <div className="flex items-start gap-3">
                            <div className="p-2 bg-white rounded-lg shadow-sm">
                              <action.icon className="h-5 w-5" />
                            </div>
                            <div>
                              <p className="font-medium text-sm">{action.label}</p>
                              <p className="text-xs opacity-70 mt-0.5">{action.description}</p>
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h3 className="text-sm font-medium text-gray-700 mb-3 flex items-center gap-2">
                      <Lightbulb className="h-4 w-4 text-teal-500" />
                      Suggested Questions
                    </h3>
                    <div className="grid grid-cols-2 gap-3">
                      {suggestedQuestions.map((q, i) => (
                        <button
                          key={i}
                          onClick={() => handleQuickAction(q.text)}
                          className="p-4 text-left bg-gray-50 hover:bg-teal-50 border border-gray-100 hover:border-teal-200 rounded-xl transition-all group"
                          disabled={queryMutation.isPending}
                        >
                          <div className="flex items-start gap-3">
                            <div className="p-2 bg-white rounded-lg shadow-sm group-hover:shadow-md transition-shadow">
                              <q.icon className="h-4 w-4 text-teal-600" />
                            </div>
                            <div>
                              <p className="text-xs text-gray-400 mb-0.5">{q.category}</p>
                              <p className="text-sm text-gray-700 group-hover:text-teal-700 leading-tight font-medium">{q.text}</p>
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                messages.map((message) => (
                  <div
                    key={message.id}
                    className={`flex gap-3 ${message.role === "user" ? "flex-row-reverse" : ""}`}
                    onClick={() => message.role === "assistant" && !message.isTyping && setActiveMessageId(message.id)}
                  >
                    {message.role === "assistant" ? (
                      <div className="flex-shrink-0 w-10 h-10 rounded-xl bg-white border border-gray-200 flex items-center justify-center shadow-sm">
                        <img src={daleelLogo} alt="Daleely" className="h-6 w-6 object-contain" />
                      </div>
                    ) : (
                      <div className="flex-shrink-0 w-10 h-10 rounded-xl bg-teal-600 flex items-center justify-center">
                        <User className="h-5 w-5 text-white" />
                      </div>
                    )}
                    
                    <div className={`flex-1 max-w-[80%] ${message.role === "user" ? "flex justify-end" : ""}`}>
                      {message.isTyping ? (
                        <div className="bg-gray-50 rounded-2xl rounded-tl-sm px-5 py-4 border border-gray-100">
                          <div className="flex items-center gap-2">
                            <div className="flex items-center gap-1">
                              <div className="w-2 h-2 bg-teal-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                              <div className="w-2 h-2 bg-teal-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                              <div className="w-2 h-2 bg-teal-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                            </div>
                            <span className="text-sm text-gray-400">Thinking...</span>
                          </div>
                        </div>
                      ) : (
                        <div 
                          className={`relative group cursor-pointer ${
                            message.role === "user"
                              ? "bg-teal-600 text-white rounded-2xl rounded-tr-sm"
                              : `bg-gray-50 text-gray-800 rounded-2xl rounded-tl-sm border ${
                                  activeMessageId === message.id ? "border-teal-300 ring-2 ring-teal-100" : "border-gray-100"
                                }`
                          } px-5 py-4`}
                        >
                          <p className="text-sm whitespace-pre-wrap leading-relaxed">{message.content}</p>
                          
                          {message.role === "assistant" && message.action && (
                            <div className="mt-3 p-3 bg-white border border-teal-200 rounded-lg">
                              <div className="flex items-center gap-2 mb-2">
                                <Wand2 className="h-4 w-4 text-teal-600" />
                                <span className="text-sm font-medium text-teal-700">{message.action.title}</span>
                                <Badge variant="outline" className="text-xs ml-auto">
                                  {message.action.status === "in_progress" ? "In Progress" : message.action.status}
                                </Badge>
                              </div>
                              {message.action.progress !== undefined && (
                                <Progress value={message.action.progress} className="h-1.5" />
                              )}
                            </div>
                          )}
                          
                          {message.role === "assistant" && message.sources && message.sources.length > 0 && (
                            <div className="mt-3 pt-3 border-t border-gray-200/50 flex items-center gap-2 text-xs text-gray-500">
                              <Database className="h-3 w-3" />
                              <span>{message.sources.length} sources</span>
                              <ChevronRight className="h-3 w-3 ml-auto" />
                            </div>
                          )}
                          
                          {message.role === "assistant" && (
                            <div className="absolute -bottom-8 left-0 opacity-0 group-hover:opacity-100 transition-opacity flex gap-1">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  copyToClipboard(message.content, message.id);
                                }}
                                className="p-1.5 hover:bg-gray-200 rounded-lg transition-colors"
                                title="Copy response"
                              >
                                {copiedId === message.id ? (
                                  <Check className="h-3.5 w-3.5 text-green-600" />
                                ) : (
                                  <Copy className="h-3.5 w-3.5 text-gray-400" />
                                )}
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </ScrollArea>

          <div className="p-4 border-t border-gray-100 bg-gray-50/50">
            <div className="max-w-4xl mx-auto relative">
              <Textarea
                ref={textareaRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask Daleely to help with hiring tasks, find candidates, schedule interviews, or analyze your pipeline..."
                className="min-h-[56px] max-h-[120px] pr-14 resize-none rounded-xl border-gray-200 focus:border-teal-300 focus:ring-teal-200 bg-white text-sm"
                disabled={queryMutation.isPending}
                rows={1}
              />
              <Button
                onClick={handleSend}
                disabled={!input.trim() || queryMutation.isPending}
                size="icon"
                className="absolute right-2 bottom-2 h-10 w-10 rounded-lg bg-teal-600 hover:bg-teal-700 disabled:bg-gray-300 disabled:opacity-100 transition-colors"
              >
                {queryMutation.isPending ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <ArrowUp className="h-5 w-5" />
                )}
              </Button>
            </div>
          </div>
        </div>

        <div className="w-96 flex flex-col bg-gray-50 border-l border-gray-200">
          <div className="px-5 py-4 border-b border-gray-200 bg-white">
            <div className="flex items-center gap-2">
              <Search className="h-4 w-4 text-gray-400" />
              <h3 className="font-semibold text-gray-900">Context & Data</h3>
            </div>
            <p className="text-xs text-gray-500 mt-1">Sources and actions for AI responses</p>
          </div>

          <ScrollArea className="flex-1">
            <div className="p-4 space-y-4">
              {activeAction && (
                <div className="mb-4">
                  <h4 className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <Clock className="h-3 w-3" />
                    Active Task
                  </h4>
                  <Card className="border-teal-200 bg-gradient-to-br from-teal-50 to-white shadow-sm">
                    <CardContent className="p-4">
                      <div className="flex items-center gap-2 mb-2">
                        <Wand2 className="h-5 w-5 text-teal-600" />
                        <span className="font-medium text-teal-800">{activeAction.title}</span>
                      </div>
                      <p className="text-sm text-teal-700 mb-3">{activeAction.description}</p>
                      {activeAction.progress !== undefined && (
                        <div>
                          <div className="flex items-center justify-between text-xs text-teal-600 mb-1">
                            <span>Progress</span>
                            <span>{activeAction.progress}%</span>
                          </div>
                          <Progress value={activeAction.progress} className="h-2" />
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </div>
              )}

              {activeMessage && activeMessage.sources && activeMessage.sources.length > 0 ? (
                <>
                  <div className="flex items-center gap-2 text-xs text-gray-500">
                    <Database className="h-3.5 w-3.5" />
                    <span>{activeMessage.sources.length} sources found</span>
                  </div>
                  
                  {activeMessage.sources.map((source, index) => {
                    const Icon = getSourceIcon(source.type);
                    const colorClass = getSourceColor(source.type);
                    
                    return (
                      <Card key={index} className={`border ${colorClass} shadow-sm hover:shadow-md transition-shadow cursor-pointer`}>
                        <CardContent className="p-4">
                          <div className="flex items-start gap-3">
                            <div className={`p-2 rounded-lg ${colorClass.replace('text-', 'bg-').replace('700', '100')}`}>
                              <Icon className="h-4 w-4" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-1">
                                <Badge variant="outline" className={`text-[10px] px-1.5 py-0 ${colorClass}`}>
                                  {source.type.toUpperCase()}
                                </Badge>
                              </div>
                              <h4 className="font-medium text-sm text-gray-900 truncate">{source.title}</h4>
                              <p className="text-xs text-gray-600 mt-1 line-clamp-2">{source.description}</p>
                              
                              {source.metadata && (
                                <div className="mt-2 pt-2 border-t border-gray-100">
                                  <div className="flex flex-wrap gap-1.5">
                                    {Object.entries(source.metadata).map(([key, value]) => (
                                      <span key={key} className="text-[10px] bg-white px-2 py-0.5 rounded-full border border-gray-200 text-gray-600">
                                        {key}: {value}
                                      </span>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </>
              ) : messages.length === 0 ? (
                <div className="text-center py-12">
                  <div className="inline-flex p-4 bg-gray-100 rounded-2xl mb-4">
                    <Sparkles className="h-8 w-8 text-teal-500" />
                  </div>
                  <h4 className="font-medium text-gray-700 mb-1">Ready to help</h4>
                  <p className="text-sm text-gray-500 max-w-[240px] mx-auto">
                    Use quick actions or ask me anything about hiring, candidates, or your pipeline.
                  </p>
                </div>
              ) : (
                <div className="text-center py-12">
                  <div className="inline-flex p-4 bg-gray-100 rounded-2xl mb-4">
                    <Search className="h-8 w-8 text-gray-400" />
                  </div>
                  <h4 className="font-medium text-gray-700 mb-1">Select a response</h4>
                  <p className="text-sm text-gray-500 max-w-[240px] mx-auto">
                    Click on an AI response to view its sources and context.
                  </p>
                </div>
              )}
            </div>
          </ScrollArea>

          <div className="p-4 border-t border-gray-200 bg-white">
            <div className="flex items-center gap-2 text-xs text-gray-400">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Powered by Daleel.ai RAG</span>
            </div>
          </div>
        </div>
      </div>
    </EmployerLayout>
  );
}
