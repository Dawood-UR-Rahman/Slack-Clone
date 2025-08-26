import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { useSocket } from "@/hooks/use-socket";
import { formatDistanceToNow } from "date-fns";
import { Reply, Share, ThumbsUp, Heart } from "lucide-react";
import type { Message, User } from "@shared/schema";

interface MessageListProps {
  channelId: string;
}

interface MessageWithAuthor extends Message {
  author: User;
}

interface TypingUser {
  userId: string;
  user: User;
}

export function MessageList({ channelId }: MessageListProps) {
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [messages, setMessages] = useState<MessageWithAuthor[]>([]);
  const [typingUsers, setTypingUsers] = useState<TypingUser[]>([]);
  const { socket } = useSocket();

  const { data: initialMessages, isLoading } = useQuery({
    queryKey: ["/api/channels", channelId, "messages"],
    enabled: !!channelId,
  });

  // Initialize messages from API
  useEffect(() => {
    if (initialMessages) {
      setMessages(initialMessages);
    }
  }, [initialMessages]);

  // Handle real-time messages
  useEffect(() => {
    if (!socket) return;

    const handleNewMessage = (data: { message: MessageWithAuthor }) => {
      if (data.message.channelId === channelId) {
        setMessages((prev) => [...prev, data.message]);
      }
    };

    const handleUserTyping = (data: { channelId: string; user: User }) => {
      if (data.channelId === channelId) {
        setTypingUsers((prev) => {
          const exists = prev.find((u) => u.userId === data.user.id);
          if (!exists) {
            return [...prev, { userId: data.user.id, user: data.user }];
          }
          return prev;
        });

        // Auto-remove typing indicator after 3 seconds
        setTimeout(() => {
          setTypingUsers((prev) => prev.filter((u) => u.userId !== data.user.id));
        }, 3000);
      }
    };

    const handleUserStopTyping = (data: { channelId: string; userId: string }) => {
      if (data.channelId === channelId) {
        setTypingUsers((prev) => prev.filter((u) => u.userId !== data.userId));
      }
    };

    socket.addEventListener("message", (event) => {
      const data = JSON.parse(event.data);
      
      switch (data.type) {
        case "new_message":
          handleNewMessage(data);
          break;
        case "user_typing":
          handleUserTyping(data);
          break;
        case "user_stop_typing":
          handleUserStopTyping(data);
          break;
      }
    });

    return () => {
      // WebSocket cleanup happens in useSocket hook
    };
  }, [socket, channelId]);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((word) => word[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  const formatTimestamp = (date: Date | string) => {
    const messageDate = new Date(date);
    const now = new Date();
    const isToday = messageDate.toDateString() === now.toDateString();
    
    if (isToday) {
      return messageDate.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    }
    
    return formatDistanceToNow(messageDate, { addSuffix: true });
  };

  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-gray-500 dark:text-gray-400">Loading messages...</div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto bg-white dark:bg-slack-gray-800 px-6">
      <div className="py-4 space-y-4">
        {messages.map((message) => (
          <div key={message.id} className="flex items-start space-x-3" data-testid={`message-${message.id}`}>
            <Avatar className="w-10 h-10">
              <AvatarImage src={message.author.avatar} />
              <AvatarFallback className="bg-gray-300 dark:bg-gray-600 text-gray-700 dark:text-gray-300">
                {getInitials(message.author.displayName)}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <div className="flex items-center space-x-2 mb-1">
                <span className="font-semibold text-slack-gray-900 dark:text-white" data-testid={`message-author-${message.id}`}>
                  {message.author.displayName}
                </span>
                <span className="text-xs text-gray-500 dark:text-gray-400" data-testid={`message-timestamp-${message.id}`}>
                  {formatTimestamp(message.createdAt)}
                </span>
              </div>
              <div className="text-slack-gray-900 dark:text-gray-100 message-content" data-testid={`message-content-${message.id}`}>
                {message.content}
              </div>
              
              {/* Message attachments */}
              {message.attachments && message.attachments.length > 0 && (
                <div className="mt-2">
                  {message.attachments.map((attachment, index) => (
                    <div key={index} className="border border-gray-200 dark:border-gray-600 rounded-lg p-3 bg-gray-50 dark:bg-gray-700 max-w-sm">
                      <div className="flex items-center">
                        <div className="w-10 h-10 bg-slack-blue rounded flex items-center justify-center mr-3">
                          <i className="fas fa-file text-white"></i>
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-medium text-slack-gray-900 dark:text-white truncate">
                            {attachment}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              
              <div className="mt-2 flex items-center space-x-4 text-sm">
                <Button
                  variant="ghost"
                  size="sm"
                  className="flex items-center text-gray-500 hover:text-slack-blue dark:text-gray-400 dark:hover:text-slack-blue px-2 py-1"
                  data-testid={`button-like-${message.id}`}
                >
                  <ThumbsUp className="w-3 h-3 mr-1" />
                  <span>3</span>
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-gray-500 hover:text-slack-blue dark:text-gray-400 dark:hover:text-slack-blue px-2 py-1"
                  data-testid={`button-reply-${message.id}`}
                >
                  <Reply className="w-3 h-3 mr-1" />
                  Reply
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-gray-500 hover:text-slack-blue dark:text-gray-400 dark:hover:text-slack-blue px-2 py-1"
                  data-testid={`button-share-${message.id}`}
                >
                  <Share className="w-3 h-3 mr-1" />
                  Share
                </Button>
              </div>
            </div>
          </div>
        ))}

        {/* Typing Indicators */}
        {typingUsers.map((typingUser) => (
          <div key={typingUser.userId} className="flex items-center space-x-3 opacity-75" data-testid={`typing-${typingUser.userId}`}>
            <Avatar className="w-10 h-10">
              <AvatarImage src={typingUser.user.avatar} />
              <AvatarFallback className="bg-gray-300 dark:bg-gray-600 text-gray-700 dark:text-gray-300">
                {getInitials(typingUser.user.displayName)}
              </AvatarFallback>
            </Avatar>
            <div className="flex items-center space-x-1">
              <span className="text-sm text-gray-500 dark:text-gray-400">
                {typingUser.user.displayName} is typing
              </span>
              <div className="flex space-x-1">
                <div className="w-1 h-1 bg-gray-400 rounded-full animate-bounce typing-dot"></div>
                <div className="w-1 h-1 bg-gray-400 rounded-full animate-bounce typing-dot"></div>
                <div className="w-1 h-1 bg-gray-400 rounded-full animate-bounce typing-dot"></div>
              </div>
            </div>
          </div>
        ))}

        <div ref={messagesEndRef} />
      </div>
    </div>
  );
}
