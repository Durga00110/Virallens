import type { Doc } from "../types";

type DocumentSidebarProps = {
  documents: Doc[];
  selectedDocumentId: string | null;
  file: File | null;
  uploadInputResetKey: number;
  busy: boolean;
  onFileChange: (file: File | null) => void;
  onUpload: () => void;
  onSelectDocument: (id: string | null) => void;
  onRequestDelete: (document: Doc) => void;
};

export default function DocumentSidebar({
  documents,
  selectedDocumentId,
  file,
  uploadInputResetKey,
  busy,
  onFileChange,
  onUpload,
  onSelectDocument,
  onRequestDelete,
}: DocumentSidebarProps) {
  return (
    <aside className="space-y-5">
      <section className="rounded-2xl border bg-white p-5">
        <h2 className="font-semibold">Add a PDF</h2>
        <p className="mb-3 mt-1 text-sm text-slate-600">
          Text-based PDFs up to the configured upload limit.
        </p>
        <input
          key={uploadInputResetKey}
          type="file"
          accept="application/pdf,.pdf"
          onChange={(event) => onFileChange(event.target.files?.[0] || null)}
          className="w-full text-sm"
        />
        <button
          disabled={!file || busy}
          onClick={onUpload}
          type="button"
          className="mt-4 w-full rounded-lg bg-indigo-600 p-3 font-semibold text-white disabled:opacity-50"
        >
          {busy ? "Working…" : "Upload and index"}
        </button>
      </section>

      <section className="rounded-2xl border bg-white p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-semibold">Your documents</h2>
          <span className="rounded-full bg-slate-100 px-2 py-1 text-xs">
            {documents.length}
          </span>
        </div>
        {documents.length === 0 && (
          <p className="text-sm text-slate-500">
            No documents yet. Upload a PDF to begin.
          </p>
        )}
        <div className="space-y-3">
          {documents.map((document) => (
            <div key={document.id} className="rounded-xl border p-3">
              <label className="flex cursor-pointer items-start gap-2">
                <input
                  type="checkbox"
                  checked={selectedDocumentId === document.id}
                  onChange={(event) =>
                    onSelectDocument(
                      event.target.checked ? document.id : null,
                    )
                  }
                  className="mt-1"
                />
                <span className="min-w-0 flex-1">
                  <span className="block break-words text-sm font-medium">
                    {document.name}
                  </span>
                  <span className="text-xs text-slate-500">
                    {document.chunkCount} chunks
                  </span>
                </span>
              </label>
              <button
                onClick={() => onRequestDelete(document)}
                disabled={busy}
                type="button"
                className="mt-2 text-xs text-red-700 underline"
              >
                Delete document
              </button>
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs text-slate-500">
          Select one document to narrow the search. With none selected, all your
          documents are searched.
        </p>
      </section>
    </aside>
  );
}
