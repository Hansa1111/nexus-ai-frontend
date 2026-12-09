import { io, Socket } from "socket.io-client";

const SOCKET_URL =
  process.env.NEXT_PUBLIC_SOCKET_URL || "http://localhost:5000";

export const SOCKET_EVENTS = {
  // Client -> Server
  WORKSPACE_JOIN: "workspace:join",
  WORKSPACE_LEAVE: "workspace:leave",

  // Server -> Client
  WORKSPACE_JOINED: "workspace:joined",
  WORKSPACE_LEFT: "workspace:left",
  BOARD_UPDATED: "board:updated",
  BOARD_REFRESHED: "board:refreshed",
  COLUMN_UPDATED: "column:updated",
  TASK_CREATED: "task:created",
  TASK_UPDATED: "task:updated",
  TASK_MOVED: "task:moved",
  TASK_DELETED: "task:deleted",
  TASK_COMMENTED: "task:commented",
  ACTIVITY_CREATED: "activity:created",
  ACTIVITY_DELETED: "activity_deleted",
  ACTIVITIES_CLEARED: "activities_cleared",
  AI_GENERATION_COMPLETED: "ai:generation_completed",
  PRESENCE_UPDATE: "presence:update",
  WORKSPACE_UPDATED: "workspace:updated",
  WORKSPACE_DELETED: "workspace_deleted",
  MEMBER_ROLE_UPDATED: "member:role_updated",
  MEMBER_REMOVED: "member:removed",
  SOCKET_ERROR: "socket:error",
} as const;

let socketInstance: Socket | null = null;
let currentToken: string | null = null;

export const connectSocket = (token: string): Socket => {
  if (socketInstance && currentToken === token) {
    if (!socketInstance.connected) {
      socketInstance.connect();
    }
    return socketInstance;
  }

  if (socketInstance) {
    socketInstance.removeAllListeners();
    socketInstance.disconnect();
    socketInstance = null;
  }

  currentToken = token;
  socketInstance = io(SOCKET_URL, {
    auth: { token },
    withCredentials: true,
    transports: ["websocket", "polling"],
    reconnection: true,
    reconnectionAttempts: 8,
    reconnectionDelay: 1000,
  });

  return socketInstance;
};

export const getSocket = (): Socket | null => socketInstance;

export const disconnectSocket = (): void => {
  if (socketInstance) {
    socketInstance.removeAllListeners();
    socketInstance.disconnect();
    socketInstance = null;
  }
  currentToken = null;
};

export interface WorkspaceJoinAck {
  success: boolean;
  workspaceId?: string;
  onlineUserIds?: string[];
  error?: string;
}

export const joinWorkspaceRoom = (
  workspaceId: string,
  onAck?: (response: WorkspaceJoinAck) => void
): void => {
  if (!socketInstance || !workspaceId) return;
  if (onAck) {
    socketInstance.emit(SOCKET_EVENTS.WORKSPACE_JOIN, { workspaceId }, onAck);
  } else {
    socketInstance.emit(SOCKET_EVENTS.WORKSPACE_JOIN, { workspaceId });
  }
};

export const leaveWorkspaceRoom = (workspaceId: string): void => {
  if (!socketInstance || !workspaceId) return;
  socketInstance.emit(SOCKET_EVENTS.WORKSPACE_LEAVE, { workspaceId });
};

