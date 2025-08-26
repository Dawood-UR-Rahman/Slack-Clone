import { 
  type User, 
  type InsertUser, 
  type Channel, 
  type InsertChannel,
  type Message,
  type InsertMessage,
  type DirectMessage,
  type InsertDirectMessage,
  type ChannelMember
} from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  // User methods
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUserOnlineStatus(userId: string, isOnline: boolean): Promise<void>;
  getOnlineUsers(): Promise<User[]>;

  // Channel methods
  getChannel(id: string): Promise<Channel | undefined>;
  getChannelByName(name: string): Promise<Channel | undefined>;
  createChannel(channel: InsertChannel): Promise<Channel>;
  getUserChannels(userId: string): Promise<Channel[]>;
  getPublicChannels(): Promise<Channel[]>;

  // Channel member methods
  addChannelMember(channelId: string, userId: string, role?: string): Promise<ChannelMember>;
  removeChannelMember(channelId: string, userId: string): Promise<void>;
  getChannelMembers(channelId: string): Promise<(ChannelMember & { user: User })[]>;
  isChannelMember(channelId: string, userId: string): Promise<boolean>;

  // Message methods
  createMessage(message: InsertMessage): Promise<Message>;
  getChannelMessages(channelId: string, limit?: number, offset?: number): Promise<(Message & { author: User })[]>;
  getMessageReplies(parentId: string): Promise<(Message & { author: User })[]>;

  // Direct message methods
  createDirectMessage(dm: InsertDirectMessage): Promise<DirectMessage>;
  getDirectMessages(userId1: string, userId2: string): Promise<(DirectMessage & { sender: User, receiver: User })[]>;
  getDirectMessageContacts(userId: string): Promise<User[]>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private channels: Map<string, Channel>;
  private channelMembers: Map<string, ChannelMember>;
  private messages: Map<string, Message>;
  private directMessages: Map<string, DirectMessage>;

  constructor() {
    this.users = new Map();
    this.channels = new Map();
    this.channelMembers = new Map();
    this.messages = new Map();
    this.directMessages = new Map();

    // Create default general channel
    this.initializeDefaultData();
  }

  private async initializeDefaultData() {
    const generalChannel: Channel = {
      id: "general",
      name: "general",
      description: "Company-wide announcements and work-based matters",
      isPrivate: false,
      createdBy: "system",
      createdAt: new Date(),
    };
    this.channels.set("general", generalChannel);
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(user => user.username === username);
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(user => user.email === email);
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { 
      ...insertUser, 
      id, 
      avatar: insertUser.avatar || null,
      isOnline: false, 
      lastSeen: new Date(),
      createdAt: new Date(),
    };
    this.users.set(id, user);

    // Auto-join general channel
    await this.addChannelMember("general", id);

    return user;
  }

  async updateUserOnlineStatus(userId: string, isOnline: boolean): Promise<void> {
    const user = this.users.get(userId);
    if (user) {
      user.isOnline = isOnline;
      user.lastSeen = new Date();
      this.users.set(userId, user);
    }
  }

  async getOnlineUsers(): Promise<User[]> {
    return Array.from(this.users.values()).filter(user => user.isOnline);
  }

  async getChannel(id: string): Promise<Channel | undefined> {
    return this.channels.get(id);
  }

  async getChannelByName(name: string): Promise<Channel | undefined> {
    return Array.from(this.channels.values()).find(channel => channel.name === name);
  }

  async createChannel(insertChannel: InsertChannel): Promise<Channel> {
    const id = randomUUID();
    const channel: Channel = { 
      ...insertChannel, 
      id, 
      description: insertChannel.description || null,
      isPrivate: insertChannel.isPrivate || false,
      createdAt: new Date(),
    };
    this.channels.set(id, channel);

    // Add creator as owner
    await this.addChannelMember(id, insertChannel.createdBy, "owner");

    return channel;
  }

  async getUserChannels(userId: string): Promise<Channel[]> {
    const userChannelIds = Array.from(this.channelMembers.values())
      .filter(member => member.userId === userId)
      .map(member => member.channelId);

    return Array.from(this.channels.values())
      .filter(channel => userChannelIds.includes(channel.id));
  }

  async getPublicChannels(): Promise<Channel[]> {
    return Array.from(this.channels.values()).filter(channel => !channel.isPrivate);
  }

  async addChannelMember(channelId: string, userId: string, role = "member"): Promise<ChannelMember> {
    const id = randomUUID();
    const member: ChannelMember = {
      id,
      channelId,
      userId,
      role,
      joinedAt: new Date(),
    };
    this.channelMembers.set(id, member);
    return member;
  }

  async removeChannelMember(channelId: string, userId: string): Promise<void> {
    const memberToRemove = Array.from(this.channelMembers.entries())
      .find(([_, member]) => member.channelId === channelId && member.userId === userId);
    
    if (memberToRemove) {
      this.channelMembers.delete(memberToRemove[0]);
    }
  }

  async getChannelMembers(channelId: string): Promise<(ChannelMember & { user: User })[]> {
    const members = Array.from(this.channelMembers.values())
      .filter(member => member.channelId === channelId);

    return members.map(member => {
      const user = this.users.get(member.userId);
      return { ...member, user: user! };
    }).filter(member => member.user);
  }

  async isChannelMember(channelId: string, userId: string): Promise<boolean> {
    return Array.from(this.channelMembers.values())
      .some(member => member.channelId === channelId && member.userId === userId);
  }

  async createMessage(insertMessage: InsertMessage): Promise<Message> {
    const id = randomUUID();
    const message: Message = {
      ...insertMessage,
      id,
      reactions: (insertMessage.reactions as string[]) || [],
      attachments: (insertMessage.attachments as string[]) || [],
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.messages.set(id, message);
    return message;
  }

  async getChannelMessages(channelId: string, limit = 50, offset = 0): Promise<(Message & { author: User })[]> {
    const channelMessages = Array.from(this.messages.values())
      .filter(message => message.channelId === channelId)
      .sort((a, b) => {
        const aTime = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const bTime = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return aTime - bTime;
      })
      .slice(offset, offset + limit);

    return channelMessages.map(message => {
      const author = this.users.get(message.authorId);
      return { ...message, author: author! };
    }).filter(message => message.author);
  }

  async getMessageReplies(parentId: string): Promise<(Message & { author: User })[]> {
    const replies = Array.from(this.messages.values())
      .filter(message => message.parentId === parentId)
      .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());

    return replies.map(message => {
      const author = this.users.get(message.authorId);
      return { ...message, author: author! };
    }).filter(message => message.author);
  }

  async createDirectMessage(insertDM: InsertDirectMessage): Promise<DirectMessage> {
    const id = randomUUID();
    const dm: DirectMessage = {
      ...insertDM,
      id,
      attachments: insertDM.attachments || [],
      isRead: false,
      createdAt: new Date(),
    };
    this.directMessages.set(id, dm);
    return dm;
  }

  async getDirectMessages(userId1: string, userId2: string): Promise<(DirectMessage & { sender: User, receiver: User })[]> {
    const dms = Array.from(this.directMessages.values())
      .filter(dm => 
        (dm.senderId === userId1 && dm.receiverId === userId2) ||
        (dm.senderId === userId2 && dm.receiverId === userId1)
      )
      .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());

    return dms.map(dm => {
      const sender = this.users.get(dm.senderId);
      const receiver = this.users.get(dm.receiverId);
      return { ...dm, sender: sender!, receiver: receiver! };
    }).filter(dm => dm.sender && dm.receiver);
  }

  async getDirectMessageContacts(userId: string): Promise<User[]> {
    const contactIds = new Set<string>();
    
    Array.from(this.directMessages.values()).forEach(dm => {
      if (dm.senderId === userId) {
        contactIds.add(dm.receiverId);
      } else if (dm.receiverId === userId) {
        contactIds.add(dm.senderId);
      }
    });

    return Array.from(contactIds)
      .map(id => this.users.get(id))
      .filter((user): user is User => user !== undefined);
  }
}

export const storage = new MemStorage();
