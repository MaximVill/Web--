import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import type { Task, TodoDraft, ValidationResult } from '../domain/todo'
import { useUserStore } from './user'
import { todoService } from '../config/todoService'

// Все задачи лежат в одном списке, у каждой есть userId владельца.
// Наружу отдаётся только список текущего пользователя.
export const useTodoStore = defineStore('todo', () => {
  const userStore = useUserStore()
  const allTasks = ref<Task[]>([])

  watch(
    () => userStore.currentUserId,
    (userId) => {
      allTasks.value = userId ? todoService.list(userId) : []
    },
    { immediate: true }
  )

  const tasks = computed(() => allTasks.value)
  const doneCount = computed(() => tasks.value.filter((t) => t.done).length)

  function addTask(draft: TodoDraft | string): ValidationResult<Task> | null {
    const userId = userStore.currentUserId
    if (!userId) return null
    const result = todoService.create(
      userId,
      typeof draft === 'string' ? { title: draft } : draft
    )
    if (result.ok) allTasks.value = todoService.list(userId)
    return result
  }

  function updateTask(
    id: string,
    draft: Partial<TodoDraft> | string
  ): ValidationResult<Task> | null {
    const userId = userStore.currentUserId
    if (!userId) return null
    const result = todoService.update(
      userId,
      id,
      typeof draft === 'string' ? { title: draft } : draft
    )
    if (result?.ok) allTasks.value = todoService.list(userId)
    return result
  }

  function toggleTask(id: string): void {
    const userId = userStore.currentUserId
    if (!userId || !todoService.toggle(userId, id)) return
    allTasks.value = todoService.list(userId)
  }

  function removeTask(id: string): void {
    const userId = userStore.currentUserId
    if (!userId || !todoService.remove(userId, id)) return
    allTasks.value = todoService.list(userId)
  }

  return {
    allTasks,
    tasks,
    doneCount,
    addTask,
    updateTask,
    toggleTask,
    removeTask
  }
})
