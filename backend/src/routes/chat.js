import { Router } from 'express';
import { answerQuestion } from '../rag.js';

const router = Router();

router.post('/chat', async (req, res, next) => {
  try {
    const { project, question, top_k } = req.body;
    if (!project || !question) {
      return res.status(400).json({ error: 'project and question are required fields' });
    }
    const topK = top_k ? parseInt(top_k, 10) : 6;
    const result = await answerQuestion(project, question, topK);
    return res.json(result);
  } catch (err) {
    next(err);
  }
});

export default router;
