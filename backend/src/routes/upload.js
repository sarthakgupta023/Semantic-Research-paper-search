import { Router } from 'express';
import multer from 'multer';
import { processUploads } from '../ingestion.js';
import { deleteProject, listProjects } from '../vectorStore.js';

const upload = multer({ storage: multer.memoryStorage() });
const router = Router();

router.post('/upload', upload.array('files'), async (req, res, next) => {
  try {
    const project = req.body.project;
    const files = req.files || [];

    if (!project) {
      return res.status(400).json({ error: 'Project field is required' });
    }

    const result = await processUploads(project, files);
    return res.json(result);
  } catch (err) {
    next(err);
  }
});

router.get('/projects', async (req, res, next) => {
  try {
    const projects = await listProjects();
    return res.json({ projects });
  } catch (err) {
    next(err);
  }
});

router.delete('/projects/:project', async (req, res, next) => {
  try {
    const { project } = req.params;
    await deleteProject(project);
    return res.json({ deleted: project });
  } catch (err) {
    next(err);
  }
});

export default router;
