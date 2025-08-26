import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { storage } from "./storage";
import { insertUserSchema, loginSchema, insertChannelSchema, insertMessageSchema } from "@shared/schema";

const JWT_SECRET = process.env.JWT_SECRET || "your-secret-key";

interface AuthenticatedWebSocket extends WebSocket {
  userId?: string;
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth routes
  app.post("/api/register", async (req, res) => {
    try {
      const userData = insertUserSchema.parse(req.body);
      
      // Check if user already exists
      const existingUser = await storage.getUserByUsername(userData.username) || 
                          await storage.getUserByEmail(userData.email);
      
      if (existingUser) {
        return res.status(400).json({ message: "User already exists" });
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(userData.password, 10);
      
      const user = await storage.createUser({
        ...userData,
        password: hashedPassword,
      });

      // Add user to general channel
      try {
        await storage.addChannelMember("general", user.id);
      } catch (error) {
        console.warn("Could not add user to general channel:", error);
      }

      // Create JWT token
      const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: "7d" });
      
      res.json({ 
        user: { ...user, password: undefined }, 
        token 
      });
    } catch (error) {
      res.status(400).json({ message: "Invalid data" });
    }
  });

  app.post("/api/login", async (req, res) => {
    try {
      const { username, password } = loginSchema.parse(req.body);
      
      const user = await storage.getUserByUsername(username);
      if (!user) {
        return res.status(401).json({ message: "Invalid credentials" });
      }

      const isValidPassword = await bcrypt.compare(password, user.password);
      if (!isValidPassword) {
        return res.status(401).json({ message: "Invalid credentials" });
      }

      // Update online status
      await storage.updateUserOnlineStatus(user.id, true);

      // Ensure user is in general channel
      try {
        const isGeneralMember = await storage.isChannelMember("general", user.id);
        if (!isGeneralMember) {
          await storage.addChannelMember("general", user.id);
        }
      } catch (error) {
        console.warn("Could not add user to general channel:", error);
      }

      const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: "7d" });
      
      res.json({ 
        user: { ...user, password: undefined }, 
        token 
      });
    } catch (error) {
      res.status(400).json({ message: "Invalid data" });
    }
  });

  // Middleware to verify JWT
  const authenticateToken = (req: any, res: any, next: any) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
      return res.status(401).json({ message: "Access token required" });
    }

    jwt.verify(token, JWT_SECRET, (err: any, decoded: any) => {
      if (err) {
        return res.status(403).json({ message: "Invalid token" });
      }
      req.userId = decoded.userId;
      next();
    });
  };

  // Channel routes
  app.get("/api/channels", authenticateToken, async (req: any, res) => {
    try {
      const userChannels = await storage.getUserChannels(req.userId);
      res.json(userChannels);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch channels" });
    }
  });

  app.post("/api/channels", authenticateToken, async (req: any, res) => {
    try {
      const channelData = insertChannelSchema.parse({
        ...req.body,
        createdBy: req.userId,
      });
      
      const existingChannel = await storage.getChannelByName(channelData.name);
      if (existingChannel) {
        return res.status(400).json({ message: "Channel already exists" });
      }

      const channel = await storage.createChannel(channelData);
      res.json(channel);
    } catch (error) {
      res.status(400).json({ message: "Invalid data" });
    }
  });

  app.get("/api/channels/:channelId/messages", authenticateToken, async (req: any, res) => {
    try {
      const { channelId } = req.params;
      const { limit = 50, offset = 0 } = req.query;

      const isMember = await storage.isChannelMember(channelId, req.userId);
      if (!isMember) {
        return res.status(403).json({ message: "Not a member of this channel" });
      }

      const messages = await storage.getChannelMessages(channelId, parseInt(limit), parseInt(offset));
      res.json(messages);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch messages" });
    }
  });

  app.get("/api/channels/:channelId/members", authenticateToken, async (req: any, res) => {
    try {
      const { channelId } = req.params;

      const isMember = await storage.isChannelMember(channelId, req.userId);
      if (!isMember) {
        return res.status(403).json({ message: "Not a member of this channel" });
      }

      const members = await storage.getChannelMembers(channelId);
      res.json(members);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch members" });
    }
  });

  app.post("/api/channels/:channelId/join", authenticateToken, async (req: any, res) => {
    try {
      const { channelId } = req.params;

      const channel = await storage.getChannel(channelId);
      if (!channel) {
        return res.status(404).json({ message: "Channel not found" });
      }

      if (channel.isPrivate) {
        return res.status(403).json({ message: "Cannot join private channel" });
      }

      const isMember = await storage.isChannelMember(channelId, req.userId);
      if (isMember) {
        return res.status(400).json({ message: "Already a member" });
      }

      await storage.addChannelMember(channelId, req.userId);
      res.json({ message: "Joined channel successfully" });
    } catch (error) {
      res.status(500).json({ message: "Failed to join channel" });
    }
  });

  // User routes
  app.get("/api/users/me", authenticateToken, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      res.json({ ...user, password: undefined });
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  app.get("/api/users/online", authenticateToken, async (req: any, res) => {
    try {
      const onlineUsers = await storage.getOnlineUsers();
      res.json(onlineUsers.map(user => ({ ...user, password: undefined })));
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch online users" });
    }
  });

  const httpServer = createServer(app);

  // WebSocket server for real-time communication
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });

  const connectedClients = new Map<string, AuthenticatedWebSocket>();

  wss.on('connection', (ws: AuthenticatedWebSocket) => {
    console.log('New WebSocket connection');

    ws.on('message', async (message) => {
      try {
        const data = JSON.parse(message.toString());
        
        switch (data.type) {
          case 'authenticate':
            try {
              const decoded = jwt.verify(data.token, JWT_SECRET) as any;
              ws.userId = decoded.userId;
              connectedClients.set(decoded.userId, ws);
              
              // Update user online status
              await storage.updateUserOnlineStatus(decoded.userId, true);
              
              ws.send(JSON.stringify({ type: 'authenticated', userId: decoded.userId }));
              
              // Broadcast user online status to all connected clients
              broadcastToAll({
                type: 'user_online',
                userId: decoded.userId,
              });
            } catch (error) {
              ws.send(JSON.stringify({ type: 'error', message: 'Authentication failed' }));
            }
            break;

          case 'send_message':
            if (!ws.userId) {
              ws.send(JSON.stringify({ type: 'error', message: 'Not authenticated' }));
              return;
            }

            try {
              const messageData = insertMessageSchema.parse({
                content: data.content,
                authorId: ws.userId,
                channelId: data.channelId,
                parentId: data.parentId,
              });

              // Check if user is member of the channel
              const isMember = await storage.isChannelMember(data.channelId, ws.userId);
              if (!isMember) {
                ws.send(JSON.stringify({ type: 'error', message: 'Not a member of this channel' }));
                return;
              }

              const message = await storage.createMessage(messageData);
              const author = await storage.getUser(ws.userId);

              const messageWithAuthor = { ...message, author };

              // Broadcast message to all channel members
              const channelMembers = await storage.getChannelMembers(data.channelId);
              channelMembers.forEach(member => {
                const memberWs = connectedClients.get(member.userId);
                if (memberWs && memberWs.readyState === WebSocket.OPEN) {
                  memberWs.send(JSON.stringify({
                    type: 'new_message',
                    message: messageWithAuthor,
                  }));
                }
              });
            } catch (error) {
              ws.send(JSON.stringify({ type: 'error', message: 'Failed to send message' }));
            }
            break;

          case 'typing_start':
            if (!ws.userId) return;
            
            // Broadcast typing indicator to channel members
            const typingMembers = await storage.getChannelMembers(data.channelId);
            const typingUser = await storage.getUser(ws.userId);
            
            typingMembers.forEach(member => {
              if (member.userId !== ws.userId) {
                const memberWs = connectedClients.get(member.userId);
                if (memberWs && memberWs.readyState === WebSocket.OPEN) {
                  memberWs.send(JSON.stringify({
                    type: 'user_typing',
                    channelId: data.channelId,
                    user: typingUser,
                  }));
                }
              }
            });
            break;

          case 'typing_stop':
            if (!ws.userId) return;
            
            // Broadcast stop typing to channel members
            const stopTypingMembers = await storage.getChannelMembers(data.channelId);
            
            stopTypingMembers.forEach(member => {
              if (member.userId !== ws.userId) {
                const memberWs = connectedClients.get(member.userId);
                if (memberWs && memberWs.readyState === WebSocket.OPEN) {
                  memberWs.send(JSON.stringify({
                    type: 'user_stop_typing',
                    channelId: data.channelId,
                    userId: ws.userId,
                  }));
                }
              }
            });
            break;

          case 'join_channel':
            if (!ws.userId) return;
            
            try {
              const channel = await storage.getChannel(data.channelId);
              if (!channel) {
                ws.send(JSON.stringify({ type: 'error', message: 'Channel not found' }));
                return;
              }

              if (channel.isPrivate) {
                ws.send(JSON.stringify({ type: 'error', message: 'Cannot join private channel' }));
                return;
              }

              const isMember = await storage.isChannelMember(data.channelId, ws.userId);
              if (!isMember) {
                await storage.addChannelMember(data.channelId, ws.userId);
              }

              ws.send(JSON.stringify({ 
                type: 'channel_joined', 
                channel,
              }));
            } catch (error) {
              ws.send(JSON.stringify({ type: 'error', message: 'Failed to join channel' }));
            }
            break;
        }
      } catch (error) {
        ws.send(JSON.stringify({ type: 'error', message: 'Invalid message format' }));
      }
    });

    ws.on('close', async () => {
      if (ws.userId) {
        connectedClients.delete(ws.userId);
        await storage.updateUserOnlineStatus(ws.userId, false);
        
        // Broadcast user offline status
        broadcastToAll({
          type: 'user_offline',
          userId: ws.userId,
        });
      }
    });
  });

  function broadcastToAll(message: any) {
    connectedClients.forEach((ws) => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify(message));
      }
    });
  }

  return httpServer;
}
