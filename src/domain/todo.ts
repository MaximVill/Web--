export type TaskPriority = 0 | 1 | 2 | 3

export interface Task {
  id: string
  userId: string
  title: string
  done: boolean
  startDate: string | null
  dueDate: string | null
  priority: TaskPriority
  tags: string[]
}

export interface TodoDraft {
  title: string
  startDate?: string | null
  dueDate?: string | null
  priority?: number
  tags?: string[]
}

export interface ValidatedTodoDraft {
  title: string
  startDate: string | null
  dueDate: string | null
  priority: TaskPriority
  tags: string[]
}

export type TodoField = keyof TodoDraft
export type TodoErrors = Partial<Record<TodoField, string>>

export type ValidationResult<T> =
  { ok: true; value: T } | { ok: false; errors: TodoErrors }

export function isLocalDateTime(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value)
  if (!match) return false

  const [, year, month, day, hour, minute] = match.map(Number)
  const date = new Date(year, month - 1, day, hour, minute)
  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day &&
    date.getHours() === hour &&
    date.getMinutes() === minute
  )
}

export function normalizeTask(value: unknown): Task | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return null
  }

  const task = value as Record<string, unknown>
  if (
    typeof task.id !== 'string' ||
    typeof task.userId !== 'string' ||
    typeof task.title !== 'string' ||
    typeof task.done !== 'boolean'
  ) {
    return null
  }

  const startDate =
    typeof task.startDate === 'string' && isLocalDateTime(task.startDate)
      ? task.startDate
      : null
  let dueDate =
    typeof task.dueDate === 'string' && isLocalDateTime(task.dueDate)
      ? task.dueDate
      : null

  // Keep an otherwise valid saved task if newly added date fields are damaged.
  if (startDate && dueDate && dueDate < startDate) dueDate = null

  const priority = task.priority
  const tags = task.tags

  return {
    id: task.id,
    userId: task.userId,
    title: task.title,
    done: task.done,
    startDate,
    dueDate,
    priority:
      typeof priority === 'number' &&
      Number.isInteger(priority) &&
      priority >= 0 &&
      priority <= 3
        ? (priority as TaskPriority)
        : 0,
    tags: Array.isArray(tags)
      ? [
          ...new Set(
            tags
              .filter((tag): tag is string => typeof tag === 'string')
              .map((tag) => tag.trim())
              .filter(Boolean)
          )
        ]
      : []
  }
}
