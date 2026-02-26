import { useState, useRef, useEffect } from "react";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  Sparkles, 
  X, 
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
  ChevronRight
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
}

interface DataSource {
  type: "candidate" | "job" | "insight" | "document";
  title: string;
  description: string;
  metadata?: Record<string, string | number>;
}

interface DaleelyChatbotProps {
  currentPage?: string;
  selectedCandidates?: string[];
  jobPostingId?: string;
}

const suggestedQuestions = [
  { icon: Zap, text: "Explain how AI matching works", category: "Understanding" },
  { icon: Lightbulb, text: "Top candidates for my open roles", category: "Insights" },
  { icon: Sparkles, text: "Cultural fit analysis tips", category: "Best Practices" },
  { icon: TrendingUp, text: "Hiring pipeline metrics", category: "Analytics" },
];

const generateMockSources = (query: string): DataSource[] => {
  const lowerQuery = query.toLowerCase();
  
  if (lowerQuery.includes("candidate") || lowerQuery.includes("top")) {
    return [
      { type: "candidate", title: "Ahmad Hassan - BIM Manager", description: "92% match score, 8 years experience", metadata: { skills: "Revit, AutoCAD, Navisworks", location: "Dubai" } },
      { type: "candidate", title: "Sara Al-Rashid - Structural Engineer", description: "88% match score, 6 years experience", metadata: { skills: "ETABS, SAP2000, Revit", location: "Riyadh" } },
      { type: "candidate", title: "Omar Khalil - MEP Designer", description: "85% match score, 5 years experience", metadata: { skills: "Revit MEP, AutoCAD MEP", location: "Cairo" } },
    ];
  }
  
  if (lowerQuery.includes("match") || lowerQuery.includes("algorithm")) {
    return [
      { type: "document", title: "AI Matching Algorithm", description: "Weighted scoring: Skills (40%), Experience (30%), Culture (20%), Constraints (10%)" },
      { type: "insight", title: "Matching Accuracy", description: "94.2% accuracy rate based on successful placements" },
    ];
  }
  
  if (lowerQuery.includes("culture") || lowerQuery.includes("fit")) {
    return [
      { type: "document", title: "Cultural Assessment Framework", description: "5 cultural dimensions: Collaboration, Innovation, Structure, Autonomy, Growth" },
      { type: "insight", title: "Culture Fit Scoring", description: "Normalized vectors with cosine similarity for precise matching" },
    ];
  }
  
  if (lowerQuery.includes("pipeline") || lowerQuery.includes("metrics") || lowerQuery.includes("hiring")) {
    return [
      { type: "insight", title: "Pipeline Overview", description: "23 candidates in review, 8 in interview stage, 3 offers pending" },
      { type: "insight", title: "Time to Hire", description: "Average 18 days from application to offer" },
      { type: "job", title: "Active Positions", description: "5 open roles across BIM, Structural, and MEP disciplines" },
    ];
  }
  
  return [
    { type: "document", title: "Daleel.ai Knowledge Base", description: "Comprehensive AEC talent matching documentation" },
    { type: "insight", title: "Platform Analytics", description: "Real-time insights from your hiring data" },
  ];
};

export default function DaleelyChatbot({ 
  currentPage = "Dashboard",
  selectedCandidates = [],
  jobPostingId
}: DaleelyChatbotProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [activeMessageId, setActiveMessageId] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const queryMutation = useMutation({
    mutationFn: async (query: string) => {
      const response = await apiRequest("POST", "/api/ai/daleely/query", {
        query,
        context: {
          currentPage,
          selectedCandidates,
          jobPostingId,
        }
      });
      return response.json();
    },
    onSuccess: (data, variables) => {
      const sources = generateMockSources(variables);
      setMessages(prev => prev.map(msg => 
        msg.isTyping ? { ...msg, content: data.response, isTyping: false, sources } : msg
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

  const handleSuggestedQuestion = (question: string) => {
    if (queryMutation.isPending) return;
    
    const userMessage: Message = {
      id: `user-${Date.now()}`,
      role: "user",
      content: question,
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
    queryMutation.mutate(question);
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
  };

  const getSourceIcon = (type: DataSource["type"]) => {
    switch (type) {
      case "candidate": return Users;
      case "job": return Briefcase;
      case "insight": return TrendingUp;
      case "document": return FileText;
      default: return Database;
    }
  };

  const getSourceColor = (type: DataSource["type"]) => {
    switch (type) {
      case "candidate": return "bg-blue-50 text-blue-700 border-blue-200";
      case "job": return "bg-purple-50 text-purple-700 border-purple-200";
      case "insight": return "bg-amber-50 text-amber-700 border-amber-200";
      case "document": return "bg-teal-50 text-teal-700 border-teal-200";
      default: return "bg-gray-50 text-gray-700 border-gray-200";
    }
  };

  const activeMessage = messages.find(m => m.id === activeMessageId);

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 z-50 group"
        data-testid="button-open-daleely"
      >
        <div className="relative">
          <div className="absolute inset-0 bg-gradient-to-r from-teal-500 to-emerald-500 rounded-full blur-lg opacity-40 group-hover:opacity-60 transition-opacity animate-pulse" />
          <div className="relative p-3 bg-white rounded-full shadow-xl hover:shadow-2xl transition-all hover:scale-105 flex items-center justify-center border-2 border-teal-100">
            <img src={daleelLogo} alt="Daleely" className="h-8 w-8 object-contain" />
          </div>
          <div className="absolute -top-1 -right-1 w-3 h-3 bg-green-400 rounded-full border-2 border-white animate-pulse" />
        </div>
        <span className="absolute right-full mr-4 top-1/2 -translate-y-1/2 bg-gray-900/90 backdrop-blur-sm text-white text-sm px-4 py-2 rounded-xl whitespace-nowrap opacity-0 group-hover:opacity-100 transition-all shadow-lg">
          Ask Daleely AI
        </span>
      </button>
    );
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-6xl h-[85vh] flex overflow-hidden">
        <div className="w-1/2 flex flex-col border-r border-gray-200">
          <div className="bg-gradient-to-r from-teal-600 via-teal-500 to-emerald-500 px-5 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="relative">
                  <div className="p-2 bg-white rounded-xl shadow-sm">
                    <img src={daleelLogo} alt="Daleely" className="h-6 w-6 object-contain" />
                  </div>
                  <div className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-green-400 rounded-full border-2 border-teal-500" />
                </div>
                <div>
                  <h3 className="text-white font-semibold text-lg tracking-tight">Daleely</h3>
                  <p className="text-teal-100 text-xs flex items-center gap-1">
                    <span className="w-1.5 h-1.5 bg-green-400 rounded-full" />
                    AI Hiring Assistant
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                {messages.length > 0 && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-white/80 hover:text-white hover:bg-white/10 rounded-lg"
                    onClick={clearChat}
                    title="Clear chat"
                  >
                    <RotateCcw className="h-4 w-4" />
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-white/80 hover:text-white hover:bg-white/10 rounded-lg"
                  onClick={() => setIsOpen(false)}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>

          <ScrollArea className="flex-1 min-h-0" ref={scrollRef}>
            <div className="p-4 space-y-4">
              {messages.length === 0 ? (
                <div className="space-y-6 py-8">
                  <div className="text-center">
                    <div className="inline-flex p-4 bg-gradient-to-br from-teal-50 to-emerald-50 rounded-2xl mb-4 shadow-sm">
                      <img src={daleelLogo} alt="Daleely" className="h-12 w-12 object-contain" />
                    </div>
                    <h4 className="font-semibold text-gray-900 text-lg mb-1">How can I help you today?</h4>
                    <p className="text-sm text-gray-500 max-w-[340px] mx-auto">
                      I can explain AI matches, provide hiring insights, analyze candidates, and answer questions about your pipeline.
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-3 px-4">
                    {suggestedQuestions.map((q, i) => (
                      <button
                        key={i}
                        onClick={() => handleSuggestedQuestion(q.text)}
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
              ) : (
                messages.map((message) => (
                  <div
                    key={message.id}
                    className={`flex gap-3 ${message.role === "user" ? "flex-row-reverse" : ""}`}
                    onClick={() => message.role === "assistant" && !message.isTyping && setActiveMessageId(message.id)}
                  >
                    {message.role === "assistant" ? (
                      <div className="flex-shrink-0 w-9 h-9 rounded-xl bg-white border border-gray-200 flex items-center justify-center shadow-sm">
                        <img src={daleelLogo} alt="Daleely" className="h-5 w-5 object-contain" />
                      </div>
                    ) : (
                      <div className="flex-shrink-0 w-9 h-9 rounded-xl bg-teal-600 flex items-center justify-center">
                        <User className="h-4 w-4 text-white" />
                      </div>
                    )}
                    
                    <div className={`flex-1 max-w-[85%] ${message.role === "user" ? "flex justify-end" : ""}`}>
                      {message.isTyping ? (
                        <div className="bg-gray-50 rounded-2xl rounded-tl-sm px-4 py-3 border border-gray-100">
                          <div className="flex items-center gap-2">
                            <div className="flex items-center gap-1">
                              <div className="w-2 h-2 bg-teal-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                              <div className="w-2 h-2 bg-teal-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                              <div className="w-2 h-2 bg-teal-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                            </div>
                            <span className="text-xs text-gray-400">Thinking...</span>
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
                          } px-4 py-3`}
                        >
                          <p className="text-sm whitespace-pre-wrap leading-relaxed">{message.content}</p>
                          
                          {message.role === "assistant" && message.sources && message.sources.length > 0 && (
                            <div className="mt-2 pt-2 border-t border-gray-200/50 flex items-center gap-2 text-xs text-gray-500">
                              <Database className="h-3 w-3" />
                              <span>{message.sources.length} sources</span>
                              <ChevronRight className="h-3 w-3 ml-auto" />
                            </div>
                          )}
                          
                          {message.role === "assistant" && (
                            <div className="absolute -bottom-7 left-0 opacity-0 group-hover:opacity-100 transition-opacity flex gap-1">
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
            <div className="relative">
              <Textarea
                ref={textareaRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask Daleely anything about hiring, candidates, or AI matching..."
                className="min-h-[48px] max-h-[120px] pr-12 resize-none rounded-xl border-gray-200 focus:border-teal-300 focus:ring-teal-200 bg-white text-sm"
                disabled={queryMutation.isPending}
                rows={1}
              />
              <Button
                onClick={handleSend}
                disabled={!input.trim() || queryMutation.isPending}
                size="icon"
                className="absolute right-2 bottom-2 h-9 w-9 rounded-lg bg-teal-600 hover:bg-teal-700 disabled:bg-gray-300 disabled:opacity-100 transition-colors"
              >
                {queryMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <ArrowUp className="h-4 w-4" />
                )}
              </Button>
            </div>
          </div>
        </div>

        <div className="w-1/2 flex flex-col bg-gray-50/50">
          <div className="px-5 py-4 border-b border-gray-200 bg-white">
            <div className="flex items-center gap-2">
              <Search className="h-4 w-4 text-gray-400" />
              <h3 className="font-semibold text-gray-900">Retrieved Data</h3>
            </div>
            <p className="text-xs text-gray-500 mt-1">Sources and context for AI responses</p>
          </div>

          <ScrollArea className="flex-1">
            <div className="p-4 space-y-4">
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
                    <Database className="h-8 w-8 text-gray-400" />
                  </div>
                  <h4 className="font-medium text-gray-700 mb-1">No data yet</h4>
                  <p className="text-sm text-gray-500 max-w-[240px] mx-auto">
                    Ask a question and I'll retrieve relevant candidates, jobs, and insights.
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
    </div>
  );
}
