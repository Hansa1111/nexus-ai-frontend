"use client";

import { useEffect, useRef, useState } from "react";
import {
  connectSocket,
  disconnectSocket,
  joinWorkspaceRoom,
  leaveWorkspaceRoom,
  SOCKET_EVENTS,
} from "@/lib/socket";
import { useAuthStore } from "@/store/useAuthStore";
import { useWorkspaceStore } from "@/store/useWorkspaceStore";
import type { ActivityLog, Column, Task, WorkspaceMember } from "@/types";

export function useWorkspaceSocket(): { isConnected: boolean } {
  const token = useAuthStore((state) => state.token);
  const isHydrated = useAuthStore((state) => state.isHydrated);
  const activeWorkspaceId = useWorkspaceStore(
    (state) => state.activeWorkspace?.id ?? null
  );

  const [isConnected, setIsConnected] = useState(false);
  const joinedWorkspaceRef = useRef<string | null>(null);

  // Connect authenticated Socket.io client & subscribe to real-time workspace events
  useEffect(() => {
    if (!isHydrated || !token) return;

    const socket = connectSocket(token);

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

    const onColumnUpdated = (payload: {
      action: string;
      boardId: string;
      column: Column;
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

    const onMemberRoleUpdated = (payload: {
      workspaceId: string;
      member: WorkspaceMember;
    }) => {
      useWorkspaceStore.getState().handleMemberRoleUpdated(payload);
    };

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on(SOCKET_EVENTS.TASK_CREATED, onTaskCreated);
    socket.on(SOCKET_EVENTS.TASK_UPDATED, onTaskUpdated);
    socket.on(SOCKET_EVENTS.TASK_DELETED, onTaskDeleted);
    socket.on(SOCKET_EVENTS.COLUMN_UPDATED, onColumnUpdated);
    socket.on(SOCKET_EVENTS.BOARD_REFRESHED, onBoardRefreshed);
    socket.on(SOCKET_EVENTS.ACTIVITY_CREATED, onActivityCreated);
    socket.on(SOCKET_EVENTS.PRESENCE_UPDATE, onPresenceUpdate);
    socket.on(SOCKET_EVENTS.WORKSPACE_JOINED, onWorkspaceJoined);
    socket.on(SOCKET_EVENTS.MEMBER_ROLE_UPDATED, onMemberRoleUpdated);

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
      socket.off(SOCKET_EVENTS.COLUMN_UPDATED, onColumnUpdated);
      socket.off(SOCKET_EVENTS.BOARD_REFRESHED, onBoardRefreshed);
      socket.off(SOCKET_EVENTS.ACTIVITY_CREATED, onActivityCreated);
      socket.off(SOCKET_EVENTS.PRESENCE_UPDATE, onPresenceUpdate);
      socket.off(SOCKET_EVENTS.WORKSPACE_JOINED, onWorkspaceJoined);
      socket.off(SOCKET_EVENTS.MEMBER_ROLE_UPDATED, onMemberRoleUpdated);
      disconnectSocket();
      setIsConnected(false);
    };
  }, [isHydrated, token]);

  // Join/leave workspace:<id> room cleanly whenever active workspace changes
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
