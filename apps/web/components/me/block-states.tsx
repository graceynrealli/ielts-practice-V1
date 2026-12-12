export const BlockLoading = ({ label }: { label: string }) => (
  <div className="card me-card me-skeleton" aria-busy="true" aria-label={`Đang tải ${label}`}>
    <span className="muted">Đang tải...</span>
  </div>
);

export const BlockError = ({ onRetry }: { onRetry: () => void }) => (
  <div className="card me-card me-error" role="alert">
    <p>Không tải được tiến độ.</p>
    <button type="button" className="btn btn-secondary btn-small" onClick={onRetry}>
      Thử lại
    </button>
  </div>
);
