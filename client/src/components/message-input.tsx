import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useSocket } from "@/hooks/use-socket";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { Bold, Italic, List, Link, Smile, AtSign, Paperclip, Mic, Video } from "lucide-react";

interface MessageInputProps {
  channelId: string;
}

export function MessageInput({ channelId }: MessageInputProps) {
  const [message, setMessage] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const { socket } = useSocket();
  const { user } = useAuth();
  const { toast } = useToast();

  const sendMessage = () => {
    if (!message.trim() || !socket || !user) return;

    try {
      socket.send(JSON.stringify({
        type: "send_message",
        content: message.trim(),
        channelId,
      }));

      setMessage("");
      stopTyping();
    } catch (error) {
      toast({
        title: "Failed to send message",
        description: "Please try again.",
        variant: "destructive",
      });
    }
  };

  const startTyping = () => {
    if (!socket || !user || isTyping) return;

    setIsTyping(true);
    socket.send(JSON.stringify({
      type: "typing_start",
      channelId,
    }));

    // Auto-stop typing after 3 seconds
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    
    typingTimeoutRef.current = setTimeout(() => {
      stopTyping();
    }, 3000);
  };

  const stopTyping = () => {
    if (!socket || !user || !isTyping) return;

    setIsTyping(false);
    socket.send(JSON.stringify({
      type: "typing_stop",
      channelId,
    }));

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = null;
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setMessage(e.target.value);
    
    if (e.target.value.trim() && !isTyping) {
      startTyping();
    } else if (!e.target.value.trim() && isTyping) {
      stopTyping();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className="bg-white dark:bg-slack-gray-800 border-t border-gray-200 dark:border-gray-700 p-4">
      <div className="relative">
        <div className="border border-gray-300 dark:border-gray-600 rounded-lg">
          {/* Formatting Toolbar */}
          <div className="flex items-center p-2 border-b border-gray-200 dark:border-gray-600">
            <Button
              variant="ghost"
              size="sm"
              className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 p-1 mr-2"
              data-testid="button-bold"
            >
              <Bold className="w-4 h-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 p-1 mr-2"
              data-testid="button-italic"
            >
              <Italic className="w-4 h-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 p-1 mr-2"
              data-testid="button-list"
            >
              <List className="w-4 h-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 p-1 mr-2"
              data-testid="button-link"
            >
              <Link className="w-4 h-4" />
            </Button>
            <div className="flex-1"></div>
            <Button
              variant="ghost"
              size="sm"
              className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 p-1"
              data-testid="button-emoji"
            >
              <Smile className="w-4 h-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 p-1 ml-2"
              data-testid="button-mention"
            >
              <AtSign className="w-4 h-4" />
            </Button>
          </div>
          
          {/* Message Input */}
          <Textarea
            value={message}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            placeholder={`Message #${channelId}`}
            className="w-full p-3 border-0 resize-none focus:outline-none bg-transparent text-slack-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 min-h-[80px]"
            data-testid="textarea-message"
          />
          
          {/* Action Buttons */}
          <div className="flex items-center justify-between p-3 pt-0">
            <div className="flex items-center space-x-2">
              <Button
                variant="ghost"
                size="sm"
                className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 p-1"
                data-testid="button-attach"
              >
                <Paperclip className="w-4 h-4" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 p-1"
                data-testid="button-voice"
              >
                <Mic className="w-4 h-4" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 p-1"
                data-testid="button-video"
              >
                <Video className="w-4 h-4" />
              </Button>
            </div>
            <Button
              onClick={sendMessage}
              disabled={!message.trim()}
              className="slack-green text-white hover:slack-green-hover px-4 py-2 font-medium text-sm disabled:opacity-50 disabled:cursor-not-allowed"
              data-testid="button-send"
            >
              Send
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
