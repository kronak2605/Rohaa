import { Router } from 'express'

import {
  analyzeController
} from '../controllers/analysisController.js'

const router = Router()

router.post('/analyze', analyzeController)

export default router