import { useState, useRef, useEffect } from "react";
import { useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  MessageCircle, 
  Send, 
  Sparkles, 
  X, 
  Minimize2, 
  Maximize2,
  Loader2,
  Bot,
  User,
  Lightbulb
} from "lucide-react";
import { apiRequest } from "@/lib/queryClient";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
}

interface DaleelyChatbotProps {
  currentPage?: string;
  selectedCandidates?: string[];
  jobPostingId?: string;
}

const suggestedQuestions = [
  "Explain the matching algorithm",
  "How is cultural fit calculated?",
  "Top skills in demand?",
  "Interview tips for BIM candidates",
];

export default function DaleelyChatbot({ 
  currentPage = "Dashboard",
  selectedCandidates = [],
  jobPostingId
}: DaleelyChatbotProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "assistant",
      content: "Hi! I'm Daleely, your AI hiring assistant. I can help you understand candidate matches, explain AI decisions, and provide insights about your hiring pipeline. What would you like to know?",
      timestamp: new Date(),
    }
  ]);
  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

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
      const assistantMessage: Message = {
        id: `msg-${Date.now()}`,
        role: "assistant",
        content: data.response,
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, assistantMessage]);
    },
    onError: (error: any) => {
      const errorMessage: Message = {
        id: `msg-${Date.now()}`,
        role: "assistant",
        content: "I apologize, but I encountered an issue processing your request. Please try again.",
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, errorMessage]);
    }
  });

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = () => {
    if (!input.trim() || queryMutation.isPending) return;

    const userMessage: Message = {
      id: `msg-${Date.now()}`,
      role: "user",
      content: input,
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    queryMutation.mutate(input);
    setInput("");
  };

  const handleSuggestedQuestion = (question: string) => {
    setInput(question);
    handleSend();
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 z-50 p-4 bg-gradient-to-r from-teal-600 to-teal-500 text-white rounded-full shadow-lg hover:shadow-xl transition-all hover:scale-105 group"
        data-testid="button-open-daleely"
      >
        <div className="relative">
          <MessageCircle className="h-6 w-6" />
          <Sparkles className="h-3 w-3 absolute -top-1 -right-1 text-yellow-300" />
        </div>
        <span className="absolute right-full mr-3 top-1/2 -translate-y-1/2 bg-gray-900 text-white text-sm px-3 py-1 rounded-lg whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity">
          Ask Daleely
        </span>
      </button>
    );
  }

  return (
    <div 
      className={`fixed bottom-6 right-6 z-50 transition-all duration-300 ${
        isMinimized ? "w-72" : "w-96"
      }`}
    >
      <Card className="shadow-2xl border-teal-200 overflow-hidden">
        <CardHeader className="bg-gradient-to-r from-teal-600 to-teal-500 text-white py-3 px-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="p-1.5 bg-white/20 rounded-lg">
                <Bot className="h-5 w-5" />
              </div>
              <div>
                <CardTitle className="text-base font-semibold">Daleely</CardTitle>
                {!isMinimized && (
                  <p className="text-xs text-teal-100">AI Hiring Assistant</p>
                )}
              </div>
            </div>
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-white hover:bg-white/20"
                onClick={() => setIsMinimized(!isMinimized)}
              >
                {isMinimized ? <Maximize2 className="h-4 w-4" /> : <Minimize2 className="h-4 w-4" />}
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-white hover:bg-white/20"
                onClick={() => setIsOpen(false)}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardHeader>

        {!isMinimized && (
          <CardContent className="p-0">
            <ScrollArea className="h-80 p-4" ref={scrollRef}>
              <div className="space-y-4">
                {messages.map((message) => (
                  <div
                    key={message.id}
                    className={`flex gap-2 ${message.role === "user" ? "justify-end" : "justify-start"}`}
                  >
                    {message.role === "assistant" && (
                      <div className="p-1.5 bg-teal-100 rounded-full h-fit">
                        <Bot className="h-4 w-4 text-teal-600" />
                      </div>
                    )}
                    <div
                      className={`max-w-[80%] p-3 rounded-lg text-sm ${
                        message.role === "user"
                          ? "bg-teal-600 text-white rounded-br-none"
                          : "bg-gray-100 text-gray-800 rounded-bl-none"
                      }`}
                    >
                      {message.content}
                    </div>
                    {message.role === "user" && (
                      <div className="p-1.5 bg-gray-200 rounded-full h-fit">
                        <User className="h-4 w-4 text-gray-600" />
                      </div>
                    )}
                  </div>
                ))}

                {queryMutation.isPending && (
                  <div className="flex gap-2 justify-start">
                    <div className="p-1.5 bg-teal-100 rounded-full h-fit">
                      <Bot className="h-4 w-4 text-teal-600" />
                    </div>
                    <div className="bg-gray-100 p-3 rounded-lg rounded-bl-none">
                      <Loader2 className="h-4 w-4 animate-spin text-teal-600" />
                    </div>
                  </div>
                )}
              </div>
            </ScrollArea>

            {messages.length === 1 && (
              <div className="px-4 pb-2">
                <p className="text-xs text-gray-500 mb-2 flex items-center gap-1">
                  <Lightbulb className="h-3 w-3" />
                  Try asking:
                </p>
                <div className="flex flex-wrap gap-1">
                  {suggestedQuestions.map((q, i) => (
                    <Badge
                      key={i}
                      variant="outline"
                      className="cursor-pointer hover:bg-teal-50 hover:border-teal-300 text-xs"
                      onClick={() => {
                        setInput(q);
                        const userMessage: Message = {
                          id: `msg-${Date.now()}`,
                          role: "user",
                          content: q,
                          timestamp: new Date(),
                        };
                        setMessages(prev => [...prev, userMessage]);
                        queryMutation.mutate(q);
                      }}
                    >
                      {q}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            <div className="p-3 border-t bg-gray-50">
              <div className="flex gap-2">
                <Input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="Ask Daleely..."
                  className="flex-1 text-sm"
                  disabled={queryMutation.isPending}
                />
                <Button
                  onClick={handleSend}
                  disabled={!input.trim() || queryMutation.isPending}
                  size="icon"
                  className="bg-teal-600 hover:bg-teal-700"
                >
                  <Send className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </CardContent>
        )}
      </Card>
    </div>
  );
}
