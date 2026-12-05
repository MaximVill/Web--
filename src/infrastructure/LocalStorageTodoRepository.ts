import type { Task } from '../domain/todo'
import { normalizeTask } from '../domain/todo'
import type { TodoRepository } from '../application/todoRepository'

const STORAGE_KEY = 'todo_tasks'
const LEGACY_STORAGE_KEY = 'todo_store'

export class LocalStorageTodoRepository implements TodoRepository {
  private cache: Task[] | null = null

  listByUser(userId: string): Task[] {
    return this.readAll().filter((task) => task.userId === userId)
  }

  save(task: Task): void {
    const tasks = this.readAll()
    const index = tasks.findIndex((item) => item.id === task.id)
    if (index < 0) tasks.push(task)
    else tasks[index] = task
    this.writeAll(tasks)
  }

  delete(userId: string, taskId: string): void {
    this.writeAll(
      this.readAll().filter(
        (task) => !(task.userId === userId && task.id === taskId)
      )
    )
  }

  private readAll(): Task[] {
    if (this.cache) return this.cache

    try {
      const current = localStorage.getItem(STORAGE_KEY)
      if (current !== null) {
        this.cache = parseTasks(current)
        return this.cache
      }

      const legacy = localStorage.getItem(LEGACY_STORAGE_KEY)
      this.cache = legacy === null ? [] : parseTasks(legacy)
      if (legacy !== null) {
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(this.cache))
          localStorage.removeItem(LEGACY_STORAGE_KEY)
        } catch {
          // Keep the legacy data and in-memory copy if storage is unavailable.
        }
      }
      return this.cache
    } catch {
      this.cache = []
      return this.cache
    }
  }

  private writeAll(tasks: Task[]): void {
    this.cache = tasks
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks))
    } catch {
      // The in-memory cache keeps the current session usable if storage is full.
    }
  }
}

function parseTasks(raw: string): Task[] {
  try {
    const parsed: unknown = JSON.parse(raw)
    const values = Array.isArray(parsed)
      ? parsed
      : typeof parsed === 'object' && parsed !== null && 'allTasks' in parsed
        ? (parsed as { allTasks?: unknown }).allTasks
        : null
    if (!Array.isArray(values)) return []

    const tasks = values
      .map(normalizeTask)
      .filter((task): task is Task => task !== null)
    const seen = new Set<string>()
    return tasks.filter((task) => {
      const key = `${task.userId}:${task.id}`
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
  } catch {
    return []
  }
}
