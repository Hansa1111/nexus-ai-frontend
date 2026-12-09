"use client";

import { useEffect, useRef, useState } from "react";
import {
  connectSocket,
  disconnectSocket,
  joinWorkspaceRoom,
  leaveWorkspaceRoom,
  SOCKET_EVENTS,
} from "@/lib/socket";
import { getStoredAuthToken, useAuthStore } from "@/store/useAuthStore";
import { useWorkspaceStore } from "@/store/useWorkspaceStore";
import type {
  ActivityLog,
  Column,
  Task,
  TaskComment,
  WorkspaceMember,
  WorkspaceSummary,
} from "@/types";

export function useWorkspaceSocket(): { isConnected: boolean } {
  const token = useAuthStore((state) => state.token);
  const user = useAuthStore((state) => state.user);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const activeWorkspaceId = useWorkspaceStore(
    (state) => state.activeWorkspace?.id ?? null
  );

  const [isConnected, setIsConnected] = useState(false);
  const joinedWorkspaceRef = useRef<string | null>(null);

  useEffect(() => {
    const storedToken = getStoredAuthToken();
    if (!storedToken || !token || !user || !isAuthenticated) {
      disconnectSocket();
      setIsConnected(false);
      return;
    }

    const socket = connectSocket(storedToken);

    const onConnect = () => {
      setIsConnected(true);
      const currentWsId = useWorkspaceStore.getState().activeWorkspace?.id;
      if (currentWsId) {
        joinWorkspaceRoom(currentWsId);
        joinedWorkspaceRef.current = currentWsId;
      }
    };

    const onDisconnect = () => {
      setIsConnected(false);
      useWorkspaceStore.getState().setOnlineUserIds(undefined, []);
    };

    const onTaskCreated = (payload: { boardId: string; task: Task }) => {
      useWorkspaceStore.getState().handleTaskCreated(payload);
    };

    const onTaskUpdated = (payload: {
      boardId: string;
      previousColumnId?: string;
      task: Task;
    }) => {
      useWorkspaceStore.getState().handleTaskUpdated(payload);
    };

    const onTaskDeleted = (payload: {
      boardId: string;
      columnId: string;
      taskId: string;
    }) => {
      useWorkspaceStore.getState().handleTaskDeleted(payload);
    };

    const onTaskCommented = (payload: {
      workspaceId?: string;
      boardId?: string;
      taskId: string;
      comment: TaskComment;
    }) => {
      useWorkspaceStore.getState().handleTaskCommented(payload);
    };

    const onColumnUpdated = (payload: {
      action: string;
      boardId: string;
      column?: Column;
      columnId?: string;
    }) => {
      useWorkspaceStore.getState().handleColumnUpdated(payload);
    };

    const onBoardRefreshed = (payload: { boardId: string }) => {
      useWorkspaceStore.getState().handleBoardRefreshed(payload);
    };

    const onActivityCreated = (activity: ActivityLog) => {
      useWorkspaceStore.getState().handleActivityCreated(activity);
    };

    const onPresenceUpdate = (payload: {
      workspaceId?: string;
      onlineUserIds: string[];
    }) => {
      if (Array.isArray(payload?.onlineUserIds)) {
        useWorkspaceStore
          .getState()
          .setOnlineUserIds(payload.workspaceId, payload.onlineUserIds);
      }
    };

    const onWorkspaceJoined = (payload: {
      workspaceId?: string;
      onlineUserIds?: string[];
    }) => {
      if (Array.isArray(payload?.onlineUserIds)) {
        useWorkspaceStore
          .getState()
          .setOnlineUserIds(payload.workspaceId, payload.onlineUserIds);
      }
    };

    const onWorkspaceUpdated = (payload: {
      workspaceId: string;
      workspace: Partial<WorkspaceSummary>;
    }) => {
      useWorkspaceStore.getState().handleWorkspaceUpdated(payload);
    };

    const onMemberRoleUpdated = (payload: {
      workspaceId: string;
      member: WorkspaceMember;
    }) => {
      useWorkspaceStore.getState().handleMemberRoleUpdated(payload);
    };

    const onMemberRemoved = (payload: {
      workspaceId: string;
      memberId: string;
      userId: string;
    }) => {
      useWorkspaceStore.getState().handleMemberRemoved(payload);
    };

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on(SOCKET_EVENTS.TASK_CREATED, onTaskCreated);
    socket.on(SOCKET_EVENTS.TASK_UPDATED, onTaskUpdated);
    socket.on(SOCKET_EVENTS.TASK_DELETED, onTaskDeleted);
    socket.on(SOCKET_EVENTS.TASK_COMMENTED, onTaskCommented);
    socket.on(SOCKET_EVENTS.COLUMN_UPDATED, onColumnUpdated);
    socket.on(SOCKET_EVENTS.BOARD_REFRESHED, onBoardRefreshed);
    socket.on(SOCKET_EVENTS.ACTIVITY_CREATED, onActivityCreated);
    socket.on(SOCKET_EVENTS.PRESENCE_UPDATE, onPresenceUpdate);
    socket.on(SOCKET_EVENTS.WORKSPACE_JOINED, onWorkspaceJoined);
    socket.on(SOCKET_EVENTS.WORKSPACE_UPDATED, onWorkspaceUpdated);
    socket.on(SOCKET_EVENTS.MEMBER_ROLE_UPDATED, onMemberRoleUpdated);
    socket.on(SOCKET_EVENTS.MEMBER_REMOVED, onMemberRemoved);

    if (socket.connected) {
      onConnect();
    }

    return () => {
      if (joinedWorkspaceRef.current) {
        leaveWorkspaceRoom(joinedWorkspaceRef.current);
        joinedWorkspaceRef.current = null;
      }
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off(SOCKET_EVENTS.TASK_CREATED, onTaskCreated);
      socket.off(SOCKET_EVENTS.TASK_UPDATED, onTaskUpdated);
      socket.off(SOCKET_EVENTS.TASK_DELETED, onTaskDeleted);
      socket.off(SOCKET_EVENTS.TASK_COMMENTED, onTaskCommented);
      socket.off(SOCKET_EVENTS.COLUMN_UPDATED, onColumnUpdated);
      socket.off(SOCKET_EVENTS.BOARD_REFRESHED, onBoardRefreshed);
      socket.off(SOCKET_EVENTS.ACTIVITY_CREATED, onActivityCreated);
      socket.off(SOCKET_EVENTS.PRESENCE_UPDATE, onPresenceUpdate);
      socket.off(SOCKET_EVENTS.WORKSPACE_JOINED, onWorkspaceJoined);
      socket.off(SOCKET_EVENTS.WORKSPACE_UPDATED, onWorkspaceUpdated);
      socket.off(SOCKET_EVENTS.MEMBER_ROLE_UPDATED, onMemberRoleUpdated);
      socket.off(SOCKET_EVENTS.MEMBER_REMOVED, onMemberRemoved);
      disconnectSocket();
      setIsConnected(false);
    };
  }, [token, user, isAuthenticated]);

  useEffect(() => {
    const prevWsId = joinedWorkspaceRef.current;

    if (prevWsId && prevWsId !== activeWorkspaceId) {
      leaveWorkspaceRoom(prevWsId);
      joinedWorkspaceRef.current = null;
    }

    if (activeWorkspaceId && activeWorkspaceId !== prevWsId && isConnected) {
      joinWorkspaceRoom(activeWorkspaceId);
      joinedWorkspaceRef.current = activeWorkspaceId;
    }
  }, [activeWorkspaceId, isConnected]);

  return { isConnected };
}
