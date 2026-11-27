import { setupWorker } from 'msw/browser'

import { httpHandlers } from './http'
import { socketHandler } from './realtime/socket-handler'

export const worker = setupWorker(...httpHandlers, socketHandler)
