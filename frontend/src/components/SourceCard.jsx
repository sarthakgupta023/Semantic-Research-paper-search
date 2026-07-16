export default function SourceCard({ source }) {
  return (
    <div className="trace-item-wrap">
      <div className="trace-item">
        <span className="trace-path">{source.file_path}</span>
        <span className="trace-lines">
          L{source.start_line}-{source.end_line}
        </span>
        <span className="trace-score">{source.score}</span>
      </div>
      <div className="trace-snippet">{source.snippet}</div>
    </div>
  );
}
