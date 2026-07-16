import { useEffect, useState } from "react";
import { deleteProject, fetchProjects } from "./api";
import ChatPanel from "./components/ChatPanel";
import UploadPanel from "./components/UploadPanel";

export default function App() {
  const [project, setProject] = useState("");
  const [projects, setProjects] = useState([]);

  const loadProjects = async () => {
    try {
      const { data } = await fetchProjects();
      setProjects(data.projects);
    } catch {
      setProjects([]);
    }
  };

  useEffect(() => {
    loadProjects();
  }, []);

  const removeProject = async (p) => {
    await deleteProject(p);
    if (p === project) setProject("");
    loadProjects();
  };

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark">&gt;_</span>
          <span className="brand-name">codebase.rag</span>
        </div>

        <div>
          <span className="field-label">Project name</span>
          <input
            type="text"
            placeholder="e.g. payments-service"
            value={project}
            onChange={(e) => setProject(e.target.value)}
          />
        </div>

        <UploadPanel project={project} onIndexed={loadProjects} />

        {projects.length > 0 && (
          <div>
            <span className="field-label">Indexed projects</span>
            <div className="project-list">
              {projects.map((p) => (
                <div
                  key={p}
                  className={`project-item ${p === project ? "selected" : ""}`}
                  onClick={() => setProject(p)}
                >
                  <span>{p}</span>
                  <button
                    className="btn-ghost"
                    style={{ padding: "2px 8px", fontSize: 11 }}
                    onClick={(e) => {
                      e.stopPropagation();
                      removeProject(p);
                    }}
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="status-line">
          backend: {import.meta.env.VITE_API_URL || "http://localhost:8000"}
        </div>
      </aside>

      <ChatPanel project={project} />
    </div>
  );
}
