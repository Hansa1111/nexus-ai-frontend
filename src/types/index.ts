export type WorkspaceRole = "ADMIN" | "MANAGER" | "MEMBER";
export type TaskPriority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";
export type DashboardTab = "board" | "ai-copilot" | "analytics";

export interface User {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  createdAt?: string;
}

export interface WorkspaceSummary {
  id: string;
  name: string;
  description: string | null;
  ownerId: string;
  createdAt: string;
  owner: User;
  role: WorkspaceRole;
  joinedAt?: string;
  memberCount: number;
  boardCount?: number;
}

export interface WorkspaceMember {
  id: string;
  role: WorkspaceRole;
  joinedAt: string;
  workspaceId?: string;
  user: User;
}

export interface BoardSummary {
  id: string;
  title: string;
  workspaceId: string;
  createdAt: string;
  _count?: {
    columns: number;
  };
}

export interface ActivityLog {
  id: string;
  workspaceId: string;
  userId: string;
  action: string;
  entityTitle: string;
  createdAt: string;
  user: Pick<User, "id" | "name" | "email" | "avatarUrl">;
}

export interface WorkspaceDetail extends WorkspaceSummary {
  members: WorkspaceMember[];
  boards: BoardSummary[];
  activityLogs: ActivityLog[];
}

export interface BlockingTaskRef {
  id: string;
  title: string;
  priority: TaskPriority;
  columnId: string;
  column?: {
    id: string;
    title: string;
  };
}

export interface Task {
  id: string;
  title: string;
  description: string | null;
  priority: TaskPriority;
  estimatedHours: number;
  dueDate: string | null;
  order: number;
  columnId: string;
  assigneeId: string | null;
  isAiGenerated: boolean;
  blockedByTaskId: string | null;
  createdAt: string;
  updatedAt: string;
  assignee: Pick<User, "id" | "name" | "email" | "avatarUrl"> | null;
  blockedByTask: BlockingTaskRef | null;
}

export interface Column {
  id: string;
  title: string;
  order: number;
  boardId: string;
  tasks: Task[];
}

export interface BoardDetail {
  id: string;
  title: string;
  workspaceId: string;
  createdAt: string;
  userRole?: WorkspaceRole;
  columns: Column[];
}

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
}

export interface ApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

