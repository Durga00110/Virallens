import type { Doc } from "./types";

export function normalizeDocument(value: unknown): Doc {
  if (!value || typeof value !== "object") {
    throw new Error("Invalid document in /documents response.");
  }

  const id =
    "_id" in value && typeof value._id === "string"
      ? value._id
      : "id" in value && typeof value.id === "string"
        ? value.id
        : null;
  if (!id) {
    throw new Error("Document response is missing its ID.");
  }

  return {
    id,
    name: "name" in value && typeof value.name === "string" ? value.name : id,
    chunkCount:
      "chunkCount" in value && typeof value.chunkCount === "number"
        ? value.chunkCount
        : 0,
    createdAt:
      "createdAt" in value && typeof value.createdAt === "string"
        ? value.createdAt
        : "",
  };
}
