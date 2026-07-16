import { useRef, useState } from "react";
import { uploadFiles } from "../api";

export default function UploadPanel({ project, onIndexed }) {
  const [dragActive, setDragActive] = useState(false);
  const [busy, setBusy] = useState(false);
  const [lastResult, setLastResult] = useState(null);
  const [error, setError] = useState(null);
  const inputRef = useRef(null);

  const runUpload = async (fileList) => {
    if (!project.trim()) {
      setError("Set a project name first.");
      return;
    }
    if (!fileList || fileList.length === 0) return;

    setBusy(true);
    setError(null);
    try {
      const { data } = await uploadFiles(project.trim(), fileList);
      setLastResult(data);
      onIndexed?.();
    } catch (err) {
      setError(err?.response?.data?.detail || "Upload failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <span className="field-label">Index files</span>
      <div
        className={`dropzone ${dragActive ? "active" : ""}`}
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragActive(false);
          runUpload(e.dataTransfer.files);
        }}
      >
        {busy ? "Indexing…" : "Drop files or a .zip, or click to browse"}
      </div>
      <input
        ref={inputRef}
        type="file"
        multiple
        style={{ display: "none" }}
        onChange={(e) => runUpload(e.target.files)}
      />

      {error && (
        <div className="status-line" style={{ color: "#e07a7a" }}>
          {error}
        </div>
      )}

      {lastResult && !error && (
        <div className="status-line">
          <span className="ok">✓</span> {lastResult.files_indexed} files,{" "}
          {lastResult.chunks_indexed} chunks indexed
          {lastResult.skipped_files.length > 0 && (
            <div>{lastResult.skipped_files.length} files skipped</div>
          )}
        </div>
      )}
    </div>
  );
}
