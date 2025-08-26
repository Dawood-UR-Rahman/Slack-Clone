import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { insertChannelSchema } from "@shared/schema";
import type { Channel, User, InsertChannel } from "@shared/schema";
import { Plus, Hash, Lock, ChevronDown, MessageSquare, AtSign, Bookmark, Settings } from "lucide-react";

interface SidebarProps {
  channels: Channel[];
  selectedChannel: Channel | null;
  onChannelSelect: (channel: Channel) => void;
  user: User;
  onLogout: () => void;
}

export function Sidebar({ channels, selectedChannel, onChannelSelect, user, onLogout }: SidebarProps) {
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<InsertChannel>({
    resolver: zodResolver(insertChannelSchema.omit({ createdBy: true })),
    defaultValues: {
      name: "",
      description: "",
      isPrivate: false,
    },
  });

  const createChannelMutation = useMutation({
    mutationFn: async (data: Omit<InsertChannel, "createdBy">) => {
      const response = await apiRequest("POST", "/api/channels", data);
      return response.json();
    },
    onSuccess: (newChannel: Channel) => {
      queryClient.invalidateQueries({ queryKey: ["/api/channels"] });
      onChannelSelect(newChannel);
      setIsCreateDialogOpen(false);
      form.reset();
      toast({
        title: "Channel created",
        description: `Successfully created #${newChannel.name}`,
      });
    },
    onError: (error) => {
      toast({
        title: "Failed to create channel",
        description: error instanceof Error ? error.message : "Please try again.",
        variant: "destructive",
      });
    },
  });

  const onCreateChannel = (data: Omit<InsertChannel, "createdBy">) => {
    createChannelMutation.mutate(data);
  };

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((word) => word[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <div className="w-64 slack-purple flex flex-col flex-shrink-0">
      {/* Workspace Header */}
      <div className="px-4 py-3 border-b border-purple-400/20">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-white font-semibold text-lg" data-testid="text-workspace-name">
              TechCorp Team
            </h1>
            <div className="flex items-center text-purple-100 text-sm">
              <div className="w-2 h-2 bg-green-400 rounded-full mr-2"></div>
              <span data-testid="text-user-name">{user.displayName}</span>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="text-white hover:bg-purple-500/20 p-1"
            data-testid="button-workspace-menu"
          >
            <ChevronDown className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Navigation Menu */}
      <div className="flex-1 overflow-y-auto">
        {/* Quick Actions */}
        <div className="px-4 py-2">
          <div className="space-y-1">
            <Button
              variant="ghost"
              className="w-full justify-start text-purple-100 hover:bg-purple-500/20 px-2 py-1 text-sm"
              data-testid="link-threads"
            >
              <MessageSquare className="w-4 h-4 mr-3" />
              Threads
            </Button>
            <Button
              variant="ghost"
              className="w-full justify-start text-purple-100 hover:bg-purple-500/20 px-2 py-1 text-sm"
              data-testid="link-mentions"
            >
              <AtSign className="w-4 h-4 mr-3" />
              Mentions & reactions
            </Button>
            <Button
              variant="ghost"
              className="w-full justify-start text-purple-100 hover:bg-purple-500/20 px-2 py-1 text-sm"
              data-testid="link-saved"
            >
              <Bookmark className="w-4 h-4 mr-3" />
              Saved items
            </Button>
          </div>
        </div>

        {/* Channels Section */}
        <div className="px-4 py-2">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-purple-100 font-medium text-sm">Channels</h3>
            <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
              <DialogTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-purple-100 hover:bg-purple-500/20 p-1"
                  data-testid="button-create-channel"
                >
                  <Plus className="w-3 h-3" />
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create a channel</DialogTitle>
                </DialogHeader>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onCreateChannel)} className="space-y-4">
                    <FormField
                      control={form.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Name</FormLabel>
                          <FormControl>
                            <Input
                              placeholder="e.g. marketing"
                              data-testid="input-channel-name"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="description"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Description (optional)</FormLabel>
                          <FormControl>
                            <Textarea
                              placeholder="What's this channel about?"
                              data-testid="input-channel-description"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="isPrivate"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                          <FormControl>
                            <Checkbox
                              checked={field.value}
                              onCheckedChange={field.onChange}
                              data-testid="checkbox-private-channel"
                            />
                          </FormControl>
                          <div className="space-y-1 leading-none">
                            <FormLabel>Make private</FormLabel>
                            <p className="text-sm text-muted-foreground">
                              Only invited members can see this channel
                            </p>
                          </div>
                        </FormItem>
                      )}
                    />
                    
                    <div className="flex justify-end space-x-3">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setIsCreateDialogOpen(false)}
                        data-testid="button-cancel-create"
                      >
                        Cancel
                      </Button>
                      <Button
                        type="submit"
                        disabled={createChannelMutation.isPending}
                        data-testid="button-submit-create"
                      >
                        {createChannelMutation.isPending ? "Creating..." : "Create"}
                      </Button>
                    </div>
                  </form>
                </Form>
              </DialogContent>
            </Dialog>
          </div>
          
          <div className="space-y-1">
            {channels.map((channel) => (
              <Button
                key={channel.id}
                variant="ghost"
                onClick={() => onChannelSelect(channel)}
                className={`w-full justify-start text-purple-100 hover:bg-purple-500/20 px-2 py-1 text-sm group ${
                  selectedChannel?.id === channel.id ? "bg-blue-600" : ""
                }`}
                data-testid={`channel-${channel.name}`}
              >
                {channel.isPrivate ? (
                  <Lock className="w-3 h-3 mr-2" />
                ) : (
                  <Hash className="w-3 h-3 mr-2" />
                )}
                <span className="flex-1 text-left">{channel.name}</span>
              </Button>
            ))}
          </div>
        </div>
      </div>

      {/* User Profile Footer */}
      <div className="px-4 py-3 border-t border-purple-400/20">
        <div className="flex items-center">
          <Avatar className="w-8 h-8 mr-3">
            <AvatarImage src={user.avatar} />
            <AvatarFallback className="bg-purple-600 text-white text-sm">
              {getInitials(user.displayName)}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1">
            <div className="text-white text-sm font-medium" data-testid="text-user-display-name">
              {user.displayName}
            </div>
            <div className="text-purple-100 text-xs">
              <div className="w-2 h-2 bg-green-400 rounded-full inline-block mr-1"></div>
              Active
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={onLogout}
            className="text-purple-100 hover:bg-purple-500/20 p-1"
            data-testid="button-logout"
          >
            <Settings className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
