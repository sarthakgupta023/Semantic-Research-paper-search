import axios from "axios";

const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

export const api = axios.create({ baseURL: BASE_URL });

export const uploadFiles = (project, fileList) => {
  const formData = new FormData();
  formData.append("project", project);
  Array.from(fileList).forEach((f) => formData.append("files", f));
  return api.post("/api/upload", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
};

export const askQuestion = (project, question, topK = 6) =>
  api.post("/api/chat", { project, question, top_k: topK });

export const fetchProjects = () => api.get("/api/projects");

export const deleteProject = (project) => api.delete(`/api/projects/${project}`);
