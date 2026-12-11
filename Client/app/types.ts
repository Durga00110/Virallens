export type Doc = {
  id: string;
  name: string;
  chunkCount: number;
  createdAt: string;
};

export type Source = {
  sourceId: string;
  documentId: string;
  documentName: string;
  pageNumber: number;
  excerpt: string;
};

export type Message = {
  role: "user" | "assistant";
  text: string;
  sources?: Source[];
};
