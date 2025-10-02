// Core enums & DTO shells — expand in Step 2
export type Role = 'Owner' | 'Admin' | 'Viewer';

export interface Organization {
  id: string;
  name: string;
  parentId?: string | null; // 2-level hierarchy
}

export interface UserDTO {
  id: string;
  username: string;
  orgId: string;
  role: Role;
}

export type TaskCategory = 'Work' | 'Personal';

export interface TaskDTO {
  id: string;
  title: string;
  description?: string;
  status: 'todo' | 'in-progress' | 'done';
  category?: TaskCategory;
  ownerId: string;
  orgId: string;
  createdAt: string;
  updatedAt: string;
}
