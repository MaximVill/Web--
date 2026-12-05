<script setup lang="ts">
import { ref, watch, useTemplateRef } from 'vue'
import type { Task, TodoDraft, TodoErrors } from '../domain/todo'
import { validateTodoDraft } from '../domain/todoRules'

const props = defineProps<{
  open: boolean
  task: Task | null
}>()

const emit = defineEmits<{
  save: [draft: TodoDraft]
  close: []
}>()

const dialogEl = useTemplateRef<HTMLDialogElement>('dialog')
const title = ref('')
const startDate = ref('')
const dueDate = ref('')
const priority = ref(0)
const tagsText = ref('')
const errors = ref<TodoErrors>({})

watch(
  () => [props.open, props.task] as const,
  ([isOpen, task]) => {
    const dialog = dialogEl.value
    if (!dialog) return
    if (isOpen) {
      title.value = task?.title ?? ''
      startDate.value = task?.startDate ?? ''
      dueDate.value = task?.dueDate ?? ''
      priority.value = task?.priority ?? 0
      tagsText.value = task?.tags.join(', ') ?? ''
      errors.value = {}
      if (!dialog.open) dialog.showModal()
    } else if (dialog.open) {
      dialog.close()
    }
  },
  { immediate: true }
)

function submit() {
  const draft: TodoDraft = {
    title: title.value,
    startDate: startDate.value || null,
    dueDate: dueDate.value || null,
    priority: priority.value,
    tags: tagsText.value
      .split(',')
      .map((tag) => tag.trim())
      .filter(Boolean)
  }
  const result = validateTodoDraft(draft)
  if (!result.ok) {
    errors.value = result.errors
    return
  }

  errors.value = {}
  emit('save', result.value)
}
</script>

<template>
  <dialog
    ref="dialog"
    class="modal"
    aria-labelledby="dialog-title"
    @close="emit('close')"
  >
    <form class="modal__form" @submit.prevent="submit">
      <h2 id="dialog-title" class="modal__title">
        {{ task ? 'Редактировать задачу' : 'Новая задача' }}
      </h2>

      <div class="form-group">
        <label for="task-title" class="form-group__label"
          >Название задачи</label
        >
        <input
          id="task-title"
          v-model="title"
          type="text"
          class="form-group__input"
          name="title"
          required
          autofocus
          autocomplete="off"
          placeholder="Например, подготовить отчёт"
          :aria-invalid="Boolean(errors.title)"
          :aria-describedby="errors.title ? 'task-title-error' : undefined"
        />
        <p
          v-if="errors.title"
          id="task-title-error"
          class="form-error"
          role="alert"
        >
          {{ errors.title }}
        </p>
      </div>

      <div class="modal__fields">
        <div class="form-group">
          <label for="task-start" class="form-group__label">Начало</label>
          <input
            id="task-start"
            v-model="startDate"
            type="datetime-local"
            class="form-group__input"
            name="startDate"
            :aria-invalid="Boolean(errors.startDate)"
            :aria-describedby="
              errors.startDate ? 'task-start-error' : undefined
            "
          />
          <p
            v-if="errors.startDate"
            id="task-start-error"
            class="form-error"
            role="alert"
          >
            {{ errors.startDate }}
          </p>
        </div>

        <div class="form-group">
          <label for="task-due" class="form-group__label">Дедлайн</label>
          <input
            id="task-due"
            v-model="dueDate"
            type="datetime-local"
            class="form-group__input"
            name="dueDate"
            :aria-invalid="Boolean(errors.dueDate)"
            :aria-describedby="errors.dueDate ? 'task-due-error' : undefined"
          />
          <p
            v-if="errors.dueDate"
            id="task-due-error"
            class="form-error"
            role="alert"
          >
            {{ errors.dueDate }}
          </p>
        </div>

        <div class="form-group">
          <label for="task-priority" class="form-group__label">Приоритет</label>
          <select
            id="task-priority"
            v-model.number="priority"
            class="form-group__input"
            name="priority"
            :aria-invalid="Boolean(errors.priority)"
            :aria-describedby="
              errors.priority ? 'task-priority-error' : undefined
            "
          >
            <option :value="0">Низкий</option>
            <option :value="1">Обычный</option>
            <option :value="2">Высокий</option>
            <option :value="3">Срочный</option>
          </select>
          <p
            v-if="errors.priority"
            id="task-priority-error"
            class="form-error"
            role="alert"
          >
            {{ errors.priority }}
          </p>
        </div>

        <div class="form-group">
          <label for="task-tags" class="form-group__label">Метки</label>
          <input
            id="task-tags"
            v-model="tagsText"
            type="text"
            class="form-group__input"
            name="tags"
            autocomplete="off"
            aria-describedby="task-tags-hint"
            placeholder="Учёба, Дом"
          />
          <small id="task-tags-hint" class="form-hint"
            >Разделяйте метки запятыми.</small
          >
          <p v-if="errors.tags" class="form-error" role="alert">
            {{ errors.tags }}
          </p>
        </div>
      </div>

      <div class="modal__actions">
        <button type="button" class="btn btn--secondary" @click="emit('close')">
          Отмена
        </button>
        <button type="submit" class="btn btn--primary">Сохранить</button>
      </div>
    </form>
  </dialog>
</template>
