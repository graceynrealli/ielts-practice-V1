/** What the next save will change, one line per setting. Renders nothing when nothing changes. */
export const ChangeSummary = ({ changes }: { changes: readonly string[] }) =>
  changes.length === 0 ? null : (
    <div className="adm-changes">
      <strong>Sẽ đổi</strong>
      <ul aria-label="Thay đổi sẽ lưu">
        {changes.map((line) => <li key={line}>{line}</li>)}
      </ul>
    </div>
  );
