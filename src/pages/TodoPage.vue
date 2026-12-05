<script setup lang="ts">
import {
  computed,
  nextTick,
  onUnmounted,
  ref,
  useTemplateRef,
  watch
} from 'vue'
import type { Task, TodoDraft } from '../domain/todo'
import {
  filterTasksByDueDate,
  sortTasks,
  type TaskDateView
} from '../domain/todoRules'
import TodoList from '../components/TodoList.vue'
import AddTodoModal from '../components/AddTodoModal.vue'
import SearchBar from '../components/SearchBar.vue'
import { useTodoStore } from '../stores/todo'

type ViewKey = 'search' | 'all' | 'today' | 'upcoming' | 'completed'

const views: { key: ViewKey; label: string }[] = [
  { key: 'search', label: 'Поиск' },
  { key: 'all', label: 'Все' },
  { key: 'today', label: 'На сегодня' },
  { key: 'upcoming', label: 'Грядущие' },
  { key: 'completed', label: 'Выполненные' }
]

const todoStore = useTodoStore()
const activeView = ref<ViewKey>('search')
const isModalOpen = ref(false)
const editingTask = ref<Task | null>(null)
const search = ref('')
const selectedTag = ref('')
const showCompletedToday = ref(false)
const showCompletedUpcoming = ref(false)
const now = ref(new Date())
const addButtonEl = useTemplateRef<HTMLButtonElement>('addButton')

const clockId = window.setInterval(() => {
  now.value = new Date()
}, 60_000)
onUnmounted(() => window.clearInterval(clockId))

const today = computed(() =>
  now.value.toLocaleDateString('ru-RU', {
    weekday: 'long',
    day: 'numeric',
    month: 'long'
  })
)

const tagOptions = computed(() =>
  [...new Set(todoStore.tasks.flatMap((task) => task.tags))].sort((a, b) =>
    a.localeCompare(b, 'ru')
  )
)

watch(tagOptions, (tags) => {
  if (selectedTag.value && !tags.includes(selectedTag.value))
    selectedTag.value = ''
})

const visibleTasks = computed(() => {
  let tasks: Task[]
  switch (activeView.value) {
    case 'search': {
      const query = search.value.trim().toLocaleLowerCase('ru')
      tasks = todoStore.tasks.filter(
        (task) =>
          !task.done &&
          task.title.toLocaleLowerCase('ru').includes(query) &&
          (!selectedTag.value || task.tags.includes(selectedTag.value))
      )
      break
    }
    case 'all':
      tasks = todoStore.tasks
      break
    case 'today':
    case 'upcoming':
      tasks = filterTasksByDueDate(
        todoStore.tasks,
        activeView.value as TaskDateView,
        now.value,
        activeView.value === 'today'
          ? showCompletedToday.value
          : showCompletedUpcoming.value
      )
      break
    case 'completed':
      tasks = todoStore.tasks.filter((task) => task.done)
      break
  }
  return sortTasks(tasks)
})

const listHeading = computed(
  () =>
    views.find((view) => view.key === activeView.value)?.label ?? 'Список задач'
)

const emptyState = computed(() => {
  if (!todoStore.tasks.length) {
    return {
      title: 'Пока нет задач',
      text: 'Добавьте первую задачу — она сохранится в этом браузере.'
    }
  }
  const messages: Record<ViewKey, { title: string; text: string }> = {
    search: {
      title: 'Ничего не найдено',
      text: 'Измените запрос или снимите фильтр метки.'
    },
    all: { title: 'Задач нет', text: 'Добавьте новую задачу.' },
    today: {
      title: 'На сегодня задач нет',
      text: 'Здесь появятся задачи с дедлайном сегодня.'
    },
    upcoming: {
      title: 'На этой неделе задач нет',
      text: 'Здесь появятся задачи с дедлайном до конца недели.'
    },
    completed: {
      title: 'Выполненных задач нет',
      text: 'Завершённые задачи будут отображаться здесь.'
    }
  }
  return messages[activeView.value]
})

const searchMessage = computed(() =>
  activeView.value === 'search' && (search.value || selectedTag.value)
    ? `Найдено задач: ${visibleTasks.value.length}`
    : ''
)

function openModal(task: Task | null = null) {
  editingTask.value = task
  isModalOpen.value = true
}

function closeModal() {
  isModalOpen.value = false
  editingTask.value = null
}

function saveTask(draft: TodoDraft) {
  const result = editingTask.value
    ? todoStore.updateTask(editingTask.value.id, draft)
    : todoStore.addTask(draft)
  if (result?.ok) closeModal()
}

async function deleteTask(id: string) {
  todoStore.removeTask(id)

  await nextTick()
  const firstCheckbox = document.querySelector<HTMLInputElement>(
    '.task-item__checkbox'
  )
  if (firstCheckbox) firstCheckbox.focus()
  else addButtonEl.value?.focus()
}
</script>

<template>
  <div class="page__heading">
    <h1 class="page__title">Мои задачи</h1>
    <p class="page__subtitle">{{ today }}</p>
  </div>

  <div class="view-tabs" role="group" aria-label="Представления задач">
    <button
      v-for="view in views"
      :key="view.key"
      type="button"
      class="view-tabs__button"
      :class="{ 'view-tabs__button--active': activeView === view.key }"
      :aria-pressed="activeView === view.key"
      @click="activeView = view.key"
    >
      {{ view.label }}
    </button>
  </div>

  <div class="controls">
    <div v-if="activeView === 'search'" class="controls__filters">
      <SearchBar v-model="search" />
      <div class="tag-filter">
        <label for="tag-filter" class="visually-hidden">Фильтр по метке</label>
        <select id="tag-filter" v-model="selectedTag" class="form-group__input">
          <option value="">Все метки</option>
          <option v-for="tag in tagOptions" :key="tag" :value="tag">
            {{ tag }}
          </option>
        </select>
      </div>
    </div>
    <button
      ref="addButton"
      type="button"
      class="btn btn--primary btn--block-mobile"
      @click="openModal()"
    >
      <svg
        class="icon"
        viewBox="0 0 24 24"
        aria-hidden="true"
        focusable="false"
      >
        <path d="M12 5v14M5 12h14" />
      </svg>
      Добавить задачу
    </button>
  </div>

  <div v-if="activeView === 'today'" class="view-options">
    <label class="checkbox-label">
      <input v-model="showCompletedToday" type="checkbox" />
      Показать выполненные
    </label>
  </div>
  <div v-else-if="activeView === 'upcoming'" class="view-options">
    <label class="checkbox-label">
      <input v-model="showCompletedUpcoming" type="checkbox" />
      Показать выполненные
    </label>
  </div>

  <section class="tasks-section">
    <div class="tasks-section__head">
      <h2 id="list-heading">{{ listHeading }}</h2>
      <span v-if="todoStore.tasks.length" class="tasks-section__count">
        Выполнено: {{ todoStore.doneCount }} из {{ todoStore.tasks.length }}
      </span>
    </div>
    <TodoList
      :tasks="visibleTasks"
      :empty-title="emptyState.title"
      :empty-text="emptyState.text"
      @toggle="todoStore.toggleTask"
      @edit="openModal"
      @delete="deleteTask"
    />
  </section>

  <div class="visually-hidden" aria-live="polite">{{ searchMessage }}</div>

  <AddTodoModal
    :open="isModalOpen"
    :task="editingTask"
    @save="saveTask"
    @close="closeModal"
  />
</template>
