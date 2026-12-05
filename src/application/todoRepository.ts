import type { Task } from '../domain/todo'

export interface TodoRepository {
  listByUser(userId: string): Task[]
  save(task: Task): void
  delete(userId: string, taskId: string): void
}
