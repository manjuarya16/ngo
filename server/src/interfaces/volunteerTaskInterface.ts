export interface IVolunteerTaskManagement {
  id?: number;
  user_id: number;
  task_title: string;
  task_description?: string;
  priority?: string;
  status?: string;
  task_start_date?: string;
  due_date?: string;
  completion_date?: string;
  remarks?: string;
  created_by?: number;
  updated_by?: number;
}
