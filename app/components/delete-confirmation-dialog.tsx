import type { Doc } from "../types";

type DeleteConfirmationDialogProps = {
  document: Doc;
  busy: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

export default function DeleteConfirmationDialog({
  document,
  busy,
  onCancel,
  onConfirm,
}: DeleteConfirmationDialogProps) {
  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-slate-950/40 p-4"
      role="presentation"
    >
      <section
        aria-labelledby="delete-confirmation-title"
        aria-describedby="delete-confirmation-description"
        aria-modal="true"
        className="w-full max-w-md rounded-xl border border-red-200 bg-white p-6 shadow-xl"
        role="alertdialog"
      >
        <h2
          className="text-lg font-semibold text-slate-900"
          id="delete-confirmation-title"
        >
          Delete document?
        </h2>
        <p
          className="mt-2 text-sm text-slate-600"
          id="delete-confirmation-description"
        >
          Delete <span className="font-medium">{document.name}</span> and its
          indexed chunks? This action cannot be undone.
        </p>
        <div className="mt-5 flex justify-end gap-3">
          <button
            className="rounded-lg border px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            disabled={busy}
            onClick={onCancel}
            type="button"
          >
            Cancel
          </button>
          <button
            className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
            disabled={busy}
            onClick={onConfirm}
            type="button"
          >
            {busy ? "Deleting…" : "Delete"}
          </button>
        </div>
      </section>
    </div>
  );
}
