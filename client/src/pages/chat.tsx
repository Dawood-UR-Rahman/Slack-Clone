import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Sidebar } from "@/components/sidebar";
import { MessageList } from "@/components/message-list";
import { MessageInput } from "@/components/message-input";
import { MemberList } from "@/components/member-list";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/use-auth";
import { useSocket } from "@/hooks/use-socket";
import { useTheme } from "@/components/theme-provider";
import { Search, Info, Moon, Sun } from "lucide-react";
import type { Channel } from "@shared/schema";

export default function Chat() {
  const [, setLocation] = useLocation();
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { socket } = useSocket();
  const [selectedChannel, setSelectedChannel] = useState<Channel | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  const { data: channels } = useQuery({
    queryKey: ["/api/channels"],
    enabled: !!user,
  });

  // Auto-select general channel on load
  useEffect(() => {
    if (channels && Array.isArray(channels) && channels.length > 0 && !selectedChannel) {
      const generalChannel = channels.find((c: Channel) => c.name === "general");
      setSelectedChannel(generalChannel || channels[0]);
    }
  }, [channels, selectedChannel]);

  if (!user) {
    setLocation("/login");
    return null;
  }

  return (
    <div className="flex h-screen overflow-hidden bg-white dark:bg-slack-gray-800">
      {/* Sidebar */}
      <Sidebar
        channels={channels || []}
        selectedChannel={selectedChannel}
        onChannelSelect={setSelectedChannel}
        user={user}
        onLogout={logout}
      />

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <div className="bg-white dark:bg-slack-gray-800 border-b border-gray-200 dark:border-gray-700 px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <h2 className="text-xl font-semibold text-slack-gray-900 dark:text-white mr-2">
                {selectedChannel ? `# ${selectedChannel.name}` : "Select a channel"}
              </h2>
              {selectedChannel && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                  data-testid="button-star-channel"
                >
                  ⭐
                </Button>
              )}
            </div>
            
            <div className="flex items-center space-x-4">
              {/* Search */}
              <div className="relative">
                <Input
                  type="text"
                  placeholder="Search messages..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="bg-gray-100 dark:bg-gray-700 border-0 rounded-md pl-10 pr-4 py-2 w-64 text-sm focus:ring-2 focus:ring-slack-blue focus:outline-none"
                  data-testid="input-search"
                />
                <Search className="absolute left-3 top-3 text-gray-400 text-sm w-4 h-4" />
              </div>
              
              {/* Theme Toggle */}
              <Button
                variant="ghost"
                size="sm"
                onClick={toggleTheme}
                className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 p-2"
                data-testid="button-theme-toggle"
              >
                {theme === "light" ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
              </Button>
              
              {/* Channel Info */}
              <Button
                variant="ghost"
                size="sm"
                className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                data-testid="button-channel-info"
              >
                <Info className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 flex overflow-hidden">
          <div className="flex-1 flex flex-col">
            {selectedChannel ? (
              <>
                <MessageList channelId={selectedChannel.id} />
                <MessageInput channelId={selectedChannel.id} />
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center">
                <div className="text-center">
                  <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                    Welcome to SlackClone
                  </h3>
                  <p className="text-gray-500 dark:text-gray-400">
                    Select a channel to start chatting
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Right Sidebar - Member List */}
          {selectedChannel && (
            <MemberList channelId={selectedChannel.id} />
          )}
        </div>
      </div>
    </div>
  );
}
