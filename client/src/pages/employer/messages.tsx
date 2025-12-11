import { useState } from "react";
import EmployerLayout from "@/components/employer/EmployerLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Search, Send, Paperclip, MoreVertical, Phone, Video } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";

export default function Messages() {
  const [selectedConversation, setSelectedConversation] = useState<any>(null);
  const [newMessage, setNewMessage] = useState("");

  const conversations = [
    {
      id: "1",
      name: "Ahmed Al-Rashid",
      avatar: "AR",
      lastMessage: "Thank you for considering my application...",
      time: "2 min ago",
      unread: 2,
      status: "online",
    },
    {
      id: "2",
      name: "Sara Mohammed",
      avatar: "SM",
      lastMessage: "I'm available for the interview on Monday",
      time: "1 hour ago",
      unread: 0,
      status: "offline",
    },
    {
      id: "3",
      name: "Omar Hassan",
      avatar: "OH",
      lastMessage: "Looking forward to hearing from you",
      time: "3 hours ago",
      unread: 0,
      status: "offline",
    },
    {
      id: "4",
      name: "Fatima Ali",
      avatar: "FA",
      lastMessage: "Attached is my updated portfolio",
      time: "Yesterday",
      unread: 1,
      status: "online",
    },
  ];

  const messages = [
    { id: 1, sender: "candidate", text: "Hello! Thank you for reaching out about the Senior MEP Engineer position.", time: "10:30 AM" },
    { id: 2, sender: "employer", text: "Hi Ahmed! We were impressed by your profile and would like to schedule an interview.", time: "10:32 AM" },
    { id: 3, sender: "candidate", text: "That sounds great! I'm very interested in the opportunity.", time: "10:35 AM" },
    { id: 4, sender: "employer", text: "Perfect. Are you available for a video call this Thursday at 2 PM?", time: "10:38 AM" },
    { id: 5, sender: "candidate", text: "Yes, Thursday at 2 PM works perfectly for me. Should I prepare anything specific?", time: "10:40 AM" },
    { id: 6, sender: "employer", text: "Please have your portfolio ready and be prepared to discuss your experience with HVAC design.", time: "10:42 AM" },
    { id: 7, sender: "candidate", text: "Thank you for considering my application. I'll prepare everything and see you Thursday!", time: "10:45 AM" },
  ];

  const sendMessage = () => {
    if (!newMessage.trim()) return;
    setNewMessage("");
  };

  return (
    <EmployerLayout>
      <div className="p-6 lg:p-8 h-[calc(100vh-2rem)]">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900" data-testid="text-messages-title">
            Messages
          </h1>
          <p className="text-gray-500 mt-1">Communicate with candidates</p>
        </div>

        <Card className="h-[calc(100%-5rem)]" data-testid="card-messages">
          <div className="flex h-full">
            <div className="w-80 border-r border-gray-200 flex flex-col">
              <div className="p-4 border-b border-gray-100">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input placeholder="Search conversations..." className="pl-9" data-testid="input-search-messages" />
                </div>
              </div>
              <ScrollArea className="flex-1">
                {conversations.map((conversation) => (
                  <div
                    key={conversation.id}
                    onClick={() => setSelectedConversation(conversation)}
                    className={`p-4 cursor-pointer border-b border-gray-50 transition-colors ${
                      selectedConversation?.id === conversation.id
                        ? "bg-teal-50"
                        : "hover:bg-gray-50"
                    }`}
                    data-testid={`conversation-${conversation.id}`}
                  >
                    <div className="flex items-start gap-3">
                      <div className="relative">
                        <Avatar className="h-12 w-12">
                          <AvatarFallback className="bg-teal-100 text-teal-700">
                            {conversation.avatar}
                          </AvatarFallback>
                        </Avatar>
                        <div className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-white ${
                          conversation.status === 'online' ? 'bg-green-500' : 'bg-gray-300'
                        }`} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-medium text-gray-900">{conversation.name}</span>
                          <span className="text-xs text-gray-400">{conversation.time}</span>
                        </div>
                        <p className="text-sm text-gray-500 truncate">{conversation.lastMessage}</p>
                      </div>
                      {conversation.unread > 0 && (
                        <Badge className="bg-teal-600 h-5 min-w-5 flex items-center justify-center">
                          {conversation.unread}
                        </Badge>
                      )}
                    </div>
                  </div>
                ))}
              </ScrollArea>
            </div>

            <div className="flex-1 flex flex-col">
              {!selectedConversation ? (
                <div className="flex-1 flex items-center justify-center">
                  <div className="text-center text-gray-400">
                    <Send className="h-16 w-16 mx-auto mb-4 opacity-50" />
                    <p>Select a conversation to start messaging</p>
                  </div>
                </div>
              ) : (
                <>
                  <div className="p-4 border-b border-gray-200 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Avatar className="h-10 w-10">
                        <AvatarFallback className="bg-teal-100 text-teal-700">
                          {selectedConversation.avatar}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium text-gray-900">{selectedConversation.name}</p>
                        <p className="text-sm text-gray-500 capitalize">{selectedConversation.status}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button variant="ghost" size="icon" data-testid="button-call">
                        <Phone className="h-5 w-5" />
                      </Button>
                      <Button variant="ghost" size="icon" data-testid="button-video">
                        <Video className="h-5 w-5" />
                      </Button>
                      <Button variant="ghost" size="icon" data-testid="button-more">
                        <MoreVertical className="h-5 w-5" />
                      </Button>
                    </div>
                  </div>

                  <ScrollArea className="flex-1 p-4">
                    <div className="space-y-4">
                      {messages.map((message) => (
                        <div
                          key={message.id}
                          className={`flex ${message.sender === 'employer' ? 'justify-end' : 'justify-start'}`}
                        >
                          <div
                            className={`max-w-[70%] rounded-2xl px-4 py-2 ${
                              message.sender === 'employer'
                                ? 'bg-teal-600 text-white rounded-br-md'
                                : 'bg-gray-100 text-gray-900 rounded-bl-md'
                            }`}
                          >
                            <p className="text-sm">{message.text}</p>
                            <p className={`text-xs mt-1 ${
                              message.sender === 'employer' ? 'text-teal-100' : 'text-gray-400'
                            }`}>
                              {message.time}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </ScrollArea>

                  <div className="p-4 border-t border-gray-200">
                    <div className="flex items-center gap-2">
                      <Button variant="ghost" size="icon" data-testid="button-attach">
                        <Paperclip className="h-5 w-5" />
                      </Button>
                      <Input
                        placeholder="Type a message..."
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                        onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
                        className="flex-1"
                        data-testid="input-message"
                      />
                      <Button 
                        className="bg-teal-600 hover:bg-teal-700"
                        onClick={sendMessage}
                        data-testid="button-send"
                      >
                        <Send className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </Card>
      </div>
    </EmployerLayout>
  );
}
