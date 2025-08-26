import { useQuery } from "@tanstack/react-query";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import type { ChannelMember, User } from "@shared/schema";

interface MemberListProps {
  channelId: string;
}

interface MemberWithUser extends ChannelMember {
  user: User;
}

export function MemberList({ channelId }: MemberListProps) {
  const { data: members, isLoading } = useQuery({
    queryKey: ["/api/channels", channelId, "members"],
    enabled: !!channelId,
  });

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((word) => word[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  const getStatusColor = (isOnline: boolean) => {
    return isOnline ? "bg-green-400" : "bg-gray-400";
  };

  if (isLoading) {
    return (
      <div className="w-64 bg-gray-50 dark:bg-slack-gray-800 border-l border-gray-200 dark:border-gray-700 p-4">
        <div className="text-gray-500 dark:text-gray-400">Loading members...</div>
      </div>
    );
  }

  const memberList = members as MemberWithUser[] || [];

  return (
    <div className="w-64 bg-gray-50 dark:bg-slack-gray-800 border-l border-gray-200 dark:border-gray-700 flex flex-col">
      {/* Channel Info */}
      <div className="p-4 border-b border-gray-200 dark:border-gray-600">
        <h3 className="font-semibold text-slack-gray-900 dark:text-white mb-2">
          About this channel
        </h3>
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
          Company-wide announcements and work-based matters
        </p>
        <div className="text-xs text-gray-500 dark:text-gray-400">
          Created March 15, 2024
        </div>
      </div>

      {/* Members List */}
      <div className="flex-1 overflow-y-auto">
        <div className="p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-slack-gray-900 dark:text-white">Members</h3>
            <span className="text-sm text-gray-500 dark:text-gray-400" data-testid="text-member-count">
              {memberList.length}
            </span>
          </div>
          
          <div className="space-y-2">
            {memberList.map((member) => (
              <div
                key={member.id}
                className="flex items-center p-2 rounded hover:bg-gray-100 dark:hover:bg-gray-700 cursor-pointer"
                data-testid={`member-${member.user.username}`}
              >
                <div className="relative">
                  <Avatar className="w-8 h-8 mr-3">
                    <AvatarImage src={member.user.avatar} />
                    <AvatarFallback className="bg-gray-300 dark:bg-gray-600 text-gray-700 dark:text-gray-300 text-sm">
                      {getInitials(member.user.displayName)}
                    </AvatarFallback>
                  </Avatar>
                  <div className={`absolute -bottom-1 -right-1 w-3 h-3 border-2 border-white dark:border-gray-800 rounded-full ${getStatusColor(member.user.isOnline)}`}></div>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-slack-gray-900 dark:text-white truncate">
                    {member.user.displayName}
                  </div>
                  <div className="text-xs text-gray-500 dark:text-gray-400">
                    {member.role === "owner" ? "Channel Owner" : 
                     member.role === "admin" ? "Admin" : "Member"}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {memberList.length > 10 && (
            <Button
              variant="ghost"
              className="w-full mt-4 text-sm text-slack-blue hover:text-slack-purple font-medium"
              data-testid="button-show-all-members"
            >
              Show all members
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
