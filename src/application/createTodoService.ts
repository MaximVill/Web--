import type { Task, TodoDraft, ValidationResult } from '../domain/todo'
import { validateTodoDraft } from '../domain/todoRules'
import type { TodoRepository } from './todoRepository'

export interface TodoService {
  list(userId: string): Task[]
  create(userId: string, draft: TodoDraft): ValidationResult<Task>
  update(
    userId: string,
    taskId: string,
    draft: Partial<TodoDraft>
  ): ValidationResult<Task> | null
  toggle(userId: string, taskId: string): Task | null
  remove(userId: string, taskId: string): boolean
}

export function createTodoService(
  repository: TodoRepository,
  createId: () => string
): TodoService {
  function findTask(userId: string, taskId: string): Task | undefined {
    return repository.listByUser(userId).find((task) => task.id === taskId)
  }

  return {
    list: (userId) => repository.listByUser(userId),

    create(userId, draft) {
      const result = validateTodoDraft(draft)
      if (!result.ok) return result

      const task: Task = {
        id: createId(),
        userId,
        ...result.value,
        done: false
      }
      repository.save(task)
      return { ok: true, value: task }
    },

    update(userId, taskId, draft) {
      const existing = findTask(userId, taskId)
      if (!existing) return null

      const result = validateTodoDraft({ ...existing, ...draft })
      if (!result.ok) return result

      const updated = { ...existing, ...result.value }
      repository.save(updated)
      return { ok: true, value: updated }
    },

    toggle(userId, taskId) {
      const existing = findTask(userId, taskId)
      if (!existing) return null
      const updated = { ...existing, done: !existing.done }
      repository.save(updated)
      return updated
    },

    remove(userId, taskId) {
      if (!findTask(userId, taskId)) return false
      repository.delete(userId, taskId)
      return true
    }
  }
}
