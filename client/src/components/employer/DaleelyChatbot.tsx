import { useState, useRef, useEffect } from "react";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Textarea } from "@/components/ui/textarea";
import { 
  Send, 
  Sparkles, 
  X, 
  Loader2,
  Bot,
  User,
  Lightbulb,
  Zap,
  ArrowUp,
  RotateCcw,
  Copy,
  Check,
  ChevronDown
} from "lucide-react";
import { apiRequest } from "@/lib/queryClient";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
  isTyping?: boolean;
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
  { icon: Bot, text: "How to improve job descriptions", category: "Optimization" },
];

export default function DaleelyChatbot({ 
  currentPage = "Dashboard",
  selectedCandidates = [],
  jobPostingId
}: DaleelyChatbotProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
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
    onSuccess: (data) => {
      setMessages(prev => prev.map(msg => 
        msg.isTyping ? { ...msg, content: data.response, isTyping: false } : msg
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
  };

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 z-50 group"
        data-testid="button-open-daleely"
      >
        <div className="relative">
          <div className="absolute inset-0 bg-gradient-to-r from-teal-500 to-emerald-500 rounded-full blur-lg opacity-40 group-hover:opacity-60 transition-opacity animate-pulse" />
          <div className="relative p-4 bg-gradient-to-br from-teal-500 to-emerald-600 text-white rounded-full shadow-xl hover:shadow-2xl transition-all hover:scale-105 flex items-center justify-center">
            <Sparkles className="h-6 w-6" />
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
    <div className="fixed bottom-6 right-6 z-50 w-[420px] max-h-[600px] flex flex-col">
      <div className="bg-white rounded-2xl shadow-2xl border border-gray-200/50 overflow-hidden flex flex-col max-h-[600px]">
        <div className="bg-gradient-to-r from-teal-600 via-teal-500 to-emerald-500 px-5 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="relative">
                <div className="p-2.5 bg-white/20 backdrop-blur-sm rounded-xl">
                  <Sparkles className="h-5 w-5 text-white" />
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
              <div className="space-y-4">
                <div className="text-center py-6">
                  <div className="inline-flex p-4 bg-gradient-to-br from-teal-50 to-emerald-50 rounded-2xl mb-4">
                    <Sparkles className="h-8 w-8 text-teal-600" />
                  </div>
                  <h4 className="font-semibold text-gray-900 mb-1">How can I help you today?</h4>
                  <p className="text-sm text-gray-500 max-w-[280px] mx-auto">
                    I can explain AI matches, provide hiring insights, and answer questions about candidates.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {suggestedQuestions.map((q, i) => (
                    <button
                      key={i}
                      onClick={() => handleSuggestedQuestion(q.text)}
                      className="p-3 text-left bg-gray-50 hover:bg-teal-50 border border-gray-100 hover:border-teal-200 rounded-xl transition-all group"
                      disabled={queryMutation.isPending}
                    >
                      <div className="flex items-start gap-2">
                        <q.icon className="h-4 w-4 text-teal-600 mt-0.5 flex-shrink-0" />
                        <div>
                          <p className="text-xs text-gray-400 mb-0.5">{q.category}</p>
                          <p className="text-sm text-gray-700 group-hover:text-teal-700 leading-tight">{q.text}</p>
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
                >
                  {message.role === "assistant" ? (
                    <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-gradient-to-br from-teal-500 to-emerald-500 flex items-center justify-center shadow-sm">
                      <Sparkles className="h-4 w-4 text-white" />
                    </div>
                  ) : (
                    <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-gray-100 flex items-center justify-center">
                      <User className="h-4 w-4 text-gray-600" />
                    </div>
                  )}
                  
                  <div className={`flex-1 max-w-[85%] ${message.role === "user" ? "flex justify-end" : ""}`}>
                    {message.isTyping ? (
                      <div className="bg-gray-50 rounded-2xl rounded-tl-sm px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          <div className="w-2 h-2 bg-teal-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                          <div className="w-2 h-2 bg-teal-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                          <div className="w-2 h-2 bg-teal-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                        </div>
                      </div>
                    ) : (
                      <div className={`relative group ${
                        message.role === "user"
                          ? "bg-gradient-to-br from-teal-500 to-teal-600 text-white rounded-2xl rounded-tr-sm"
                          : "bg-gray-50 text-gray-800 rounded-2xl rounded-tl-sm"
                      } px-4 py-3`}>
                        <p className="text-sm whitespace-pre-wrap leading-relaxed">{message.content}</p>
                        
                        {message.role === "assistant" && (
                          <div className="absolute -bottom-6 left-0 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button
                              onClick={() => copyToClipboard(message.content, message.id)}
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
              placeholder="Ask Daleely anything..."
              className="min-h-[44px] max-h-[120px] pr-12 resize-none rounded-xl border-gray-200 focus:border-teal-300 focus:ring-teal-200 bg-white text-sm"
              disabled={queryMutation.isPending}
              rows={1}
            />
            <Button
              onClick={handleSend}
              disabled={!input.trim() || queryMutation.isPending}
              size="icon"
              className="absolute right-2 bottom-2 h-8 w-8 rounded-lg bg-teal-600 hover:bg-teal-700 disabled:bg-gray-300 disabled:opacity-100 transition-colors"
            >
              {queryMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ArrowUp className="h-4 w-4" />
              )}
            </Button>
          </div>
          <p className="text-[10px] text-gray-400 text-center mt-2">
            Powered by AI - Responses may not always be accurate
          </p>
        </div>
      </div>
    </div>
  );
}
