export type WorkspaceRole = "ADMIN" | "MANAGER" | "MEMBER";
export type TaskPriority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";
export type DashboardTab =
  | "admin-control"
  | "manager-hub"
  | "member-focus"
  | "board"
  | "ai-copilot"
  | "analytics";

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
  primaryBoardId?: string | null;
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

export interface TaskComment {
  id: string;
  content: string;
  taskId: string;
  userId: string;
  createdAt: string;
  user: Pick<User, "id" | "name" | "email" | "avatarUrl">;
}

export interface Task {
  id: string;
  title: string;
  description: string | null;
  priority: TaskPriority;
  estimatedHours: number;
  loggedHours?: number;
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
  _count?: {
    comments: number;
  };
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

// AI Co-Pilot Types
export type RiskLevel = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";

export interface ParsedAiTask {
  title: string;
  description: string;
  priority: TaskPriority;
  estimatedHours: number;
  suggestedAssigneeId: string | null;
  suggestedAssignee?: {
    id: string;
    name: string;
    role: WorkspaceRole;
  } | null;
  dependsOnIndex: number | null;
}

export interface OverloadedMember {
  userId: string;
  name: string;
  riskLevel: RiskLevel;
  totalEstimatedHours: number;
  highUrgentCount: number;
  overdueCount: number;
  reason: string;
}

export interface BurnoutBottleneck {
  taskId: string;
  taskTitle: string;
  severity: RiskLevel;
  blockedTaskCount: number;
  reason: string;
}

export interface ReassignmentSuggestion {
  taskId: string;
  taskTitle: string;
  fromUserId: string | null;
  toUserId: string;
  reason: string;
}

export interface BurnoutMemberMetric {
  userId: string;
  name: string;
  avatarUrl: string | null;
  role: WorkspaceRole;
  activeTaskCount: number;
  totalEstimatedHours: number;
  highUrgentCount: number;
  overdueCount: number;
  blockedTaskCount: number;
}

export interface BurnoutRadarReport {
  workspaceId: string;
  generatedAt: string;
  summary: string;
  overloadedMembers: OverloadedMember[];
  bottlenecks: BurnoutBottleneck[];
  suggestions: ReassignmentSuggestion[];
  memberMetrics: BurnoutMemberMetric[];
}

// Workspace Analytics Types
export interface StatusCountMetric {
  status: string;
  count: number;
}

export interface PriorityCountMetric {
  priority: TaskPriority;
  count: number;
}

export interface MemberWorkloadMetric {
  userId: string;
  name: string;
  avatarUrl: string | null;
  totalTasks: number;
  completedTasks: number;
  totalEstimatedHours: number;
}

export interface OverdueTaskItem {
  id: string;
  title: string;
  priority: TaskPriority;
  estimatedHours: number;
  dueDate: string;
  columnId: string;
  columnTitle: string;
  boardId: string;
  boardTitle: string;
  assignee: Pick<User, "id" | "name" | "email" | "avatarUrl"> | null;
}

export interface WorkspaceAnalyticsData {
  workspaceId: string;
  summary: {
    totalTasks: number;
    completedTasks: number;
    activeTasks: number;
    overdueCount: number;
    completionRate: number;
  };
  tasksByStatus: StatusCountMetric[];
  tasksByPriority: PriorityCountMetric[];
  memberWorkload: MemberWorkloadMetric[];
  overdueTasks: OverdueTaskItem[];
}


