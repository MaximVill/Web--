import { createTodoService } from '../application/createTodoService'
import { createId } from '../utils/id'
import { LocalStorageTodoRepository } from '../infrastructure/LocalStorageTodoRepository'

// The storage adapter is selected here; application scenarios depend only on the contract.
export const todoService = createTodoService(
  new LocalStorageTodoRepository(),
  createId
)
