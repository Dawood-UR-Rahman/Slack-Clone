# Overview

This is a real-time chat application similar to Slack, built with a modern full-stack architecture. The application provides real-time messaging capabilities with channels, user management, and presence tracking. It features a React frontend with shadcn/ui components, an Express.js backend with WebSocket support, and uses Drizzle ORM for database operations with PostgreSQL.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
The client is built with React and TypeScript, utilizing a component-based architecture with shadcn/ui for consistent design. The application uses Wouter for client-side routing and TanStack Query for server state management. The UI follows a modern chat interface pattern with:

- **Sidebar**: Channel navigation and user management
- **Message Area**: Real-time message display with threading support
- **Member List**: Channel member information and online status
- **Theme Support**: Light/dark mode toggle with CSS custom properties

## Backend Architecture
The server implements a RESTful API with WebSocket support for real-time features:

- **Express.js Server**: Handles HTTP requests for authentication, channel management, and message history
- **WebSocket Integration**: Provides real-time messaging, typing indicators, and presence updates
- **In-Memory Storage**: Currently uses a memory-based storage implementation (IStorage interface allows for easy database migration)
- **JWT Authentication**: Stateless authentication with bcrypt password hashing

## Data Layer
The application uses Drizzle ORM with PostgreSQL for data persistence:

- **Schema Design**: Normalized tables for users, channels, channel_members, messages, and direct_messages
- **Database Relations**: Foreign key relationships between users, channels, and messages
- **Migration Support**: Drizzle-kit configuration for database schema management

## Component Structure
The frontend follows a modular component architecture:

- **Pages**: Login and Chat views with route-based navigation
- **UI Components**: Reusable shadcn/ui components for consistent design
- **Custom Components**: Specialized chat components (MessageList, MessageInput, Sidebar, MemberList)
- **Hooks**: Custom hooks for authentication, WebSocket management, and mobile detection

## Real-time Features
WebSocket implementation provides:

- **Live Messaging**: Instant message delivery and display
- **Typing Indicators**: Shows when users are typing
- **Presence System**: Online/offline status tracking
- **Channel Management**: Real-time channel updates and member management

# External Dependencies

## Core Framework Dependencies
- **React 18**: Frontend framework with modern hooks and concurrent features
- **Express.js**: Web server framework for REST API endpoints
- **Vite**: Build tool and development server with HMR support

## Database and ORM
- **Drizzle ORM**: Type-safe SQL query builder and schema management
- **Neon Database**: Serverless PostgreSQL database (via @neondatabase/serverless)
- **PostgreSQL**: Primary database for persistent data storage

## Authentication and Security
- **bcryptjs**: Password hashing and verification
- **jsonwebtoken**: JWT token generation and validation for stateless authentication

## UI and Styling
- **Tailwind CSS**: Utility-first CSS framework for styling
- **shadcn/ui**: Component library built on Radix UI primitives
- **Radix UI**: Accessible UI primitives for complex components
- **class-variance-authority**: Utility for creating variant-based component APIs

## Real-time Communication
- **WebSocket (ws)**: WebSocket server implementation for real-time messaging
- **Native WebSocket API**: Client-side WebSocket connection management

## State Management and Data Fetching
- **TanStack Query**: Server state management and caching
- **React Hook Form**: Form state management with validation
- **Zod**: Runtime type validation and schema definition

## Development and Build Tools
- **TypeScript**: Static type checking for both client and server code
- **esbuild**: Fast JavaScript bundler for production builds
- **PostCSS**: CSS processing with Autoprefixer for vendor prefixes