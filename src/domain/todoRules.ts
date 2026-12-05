import type {
  Task,
  TaskPriority,
  TodoDraft,
  TodoErrors,
  ValidatedTodoDraft,
  ValidationResult
} from './todo'
import { isLocalDateTime } from './todo'

export type TaskDateView = 'today' | 'upcoming'

export function validateTodoDraft(
  draft: TodoDraft
): ValidationResult<ValidatedTodoDraft> {
  const errors: TodoErrors = {}
  const title = draft.title.trim()
  const startDate = draft.startDate || null
  const dueDate = draft.dueDate || null
  const priority = draft.priority ?? 0
  const tags = draft.tags ?? []

  if (!title) errors.title = 'Введите название задачи.'
  if (startDate && !isLocalDateTime(startDate)) {
    errors.startDate = 'Укажите корректную дату начала.'
  }
  if (dueDate && !isLocalDateTime(dueDate)) {
    errors.dueDate = 'Укажите корректный дедлайн.'
  }
  if (
    startDate &&
    dueDate &&
    isLocalDateTime(startDate) &&
    isLocalDateTime(dueDate) &&
    dueDate < startDate
  ) {
    errors.dueDate = 'Дедлайн не может быть раньше даты начала.'
  }
  if (!Number.isInteger(priority) || priority < 0 || priority > 3) {
    errors.priority = 'Выберите приоритет от 0 до 3.'
  }
  if (!Array.isArray(tags) || tags.some((tag) => typeof tag !== 'string')) {
    errors.tags = 'Проверьте список меток.'
  }

  if (Object.keys(errors).length) return { ok: false, errors }

  return {
    ok: true,
    value: {
      title,
      startDate,
      dueDate,
      priority: priority as TaskPriority,
      tags: [...new Set(tags.map((tag) => tag.trim()).filter(Boolean))]
    }
  }
}

function compareDate(a: string | null, b: string | null): number {
  if (a === b) return 0
  if (a === null) return 1
  if (b === null) return -1
  return a.localeCompare(b)
}

export function sortTasks(tasks: readonly Task[]): Task[] {
  return [...tasks].sort((a, b) => {
    const completion = Number(a.done) - Number(b.done)
    if (completion) return completion

    const priority = b.priority - a.priority
    if (priority) return priority

    const deadline = compareDate(a.dueDate, b.dueDate)
    if (deadline) return deadline

    return compareDate(a.startDate, b.startDate)
  })
}

export function filterTasksByDueDate(
  tasks: readonly Task[],
  view: TaskDateView,
  now: Date,
  showCompleted = false
): Task[] {
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  let end: Date

  if (view === 'today') {
    end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 1)
  } else {
    const mondayOffset = (start.getDay() + 6) % 7
    start.setDate(start.getDate() - mondayOffset)
    end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 7)
  }

  const startKey = toLocalDateTime(start)
  const endKey = toLocalDateTime(end)
  return tasks.filter((task) => {
    if (!task.dueDate || (!showCompleted && task.done)) return false
    return task.dueDate >= startKey && task.dueDate < endKey
  })
}

function toLocalDateTime(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}
