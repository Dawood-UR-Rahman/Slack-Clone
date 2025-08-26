import React, { createContext, useContext, useEffect, useState } from "react";

interface SocketContextType {
  socket: WebSocket | null;
  isConnected: boolean;
}

const SocketContext = createContext<SocketContextType | undefined>(undefined);

interface SocketProviderProps {
  children: React.ReactNode;
  user: any;
  token: string | null;
}

export function SocketProvider({ children, user, token }: SocketProviderProps): JSX.Element {
  const [socket, setSocket] = useState<WebSocket | null>(null);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    if (!user || !token) {
      // Close socket if user logs out
      if (socket) {
        socket.close();
        setSocket(null);
        setIsConnected(false);
      }
      return;
    }

    // Create WebSocket connection
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const wsUrl = `${protocol}//${window.location.host}/ws`;
    const ws = new WebSocket(wsUrl);

    ws.onopen = () => {
      console.log("WebSocket connected");
      setIsConnected(true);
      
      // Authenticate with the server
      ws.send(JSON.stringify({
        type: "authenticate",
        token,
      }));
    };

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      
      if (data.type === "authenticated") {
        console.log("WebSocket authenticated for user:", data.userId);
      } else if (data.type === "error") {
        console.error("WebSocket error:", data.message);
      }
      
      // Other message handling is done in individual components
    };

    ws.onclose = () => {
      console.log("WebSocket disconnected");
      setIsConnected(false);
    };

    ws.onerror = (error) => {
      console.error("WebSocket error:", error);
      setIsConnected(false);
    };

    setSocket(ws);

    // Cleanup on unmount or user change
    return () => {
      ws.close();
    };
  }, [user, token]);

  const socketValue = { socket, isConnected };
  
  return React.createElement(
    SocketContext.Provider,
    { value: socketValue },
    children
  );
}

export function useSocket() {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error("useSocket must be used within a SocketProvider");
  }
  return context;
}
