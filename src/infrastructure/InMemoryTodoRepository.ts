import type { Task } from '../domain/todo'
import type { TodoRepository } from '../application/todoRepository'

export class InMemoryTodoRepository implements TodoRepository {
  private tasks: Task[] = []

  listByUser(userId: string): Task[] {
    return this.tasks.filter((task) => task.userId === userId)
  }

  save(task: Task): void {
    const index = this.tasks.findIndex((item) => item.id === task.id)
    if (index < 0) this.tasks.push(task)
    else this.tasks[index] = task
  }

  delete(userId: string, taskId: string): void {
    this.tasks = this.tasks.filter(
      (task) => !(task.userId === userId && task.id === taskId)
    )
  }
}
