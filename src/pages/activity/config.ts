import type { Entry, Kind } from "../../database/database";
export type Field = [key: Exclude<keyof Entry, "id" | "images" | "createdAt" | "updatedAt">, label: string,
  type: "date" | "text" | "number" | "select" | "textarea", required: boolean, options?: string[]];
export const CONFIG: Record<string, { table: Kind; name: string; filter?: "topic" | "status"; images?: string; fields: Field[] }> = {
  art: { table: "artworks", name: "Art", filter: "topic", images: "Upload images", fields: [
    ["date", "Date", "date", true],
    ["topic", "Topic", "text", true], ["artType", "Art type", "text", true]] },
  travel: { table: "travel", name: "Travel", fields: [["date", "Date", "date", true], ["place", "Place", "text", true]] },
  entertainment: { table: "entertainment", name: "Entertainment", filter: "status", fields: [
    ["title", "Title", "text", true], ["category", "Category", "select", true, ["Movie", "Anime", "Series"]],
    ["status", "Status", "select", true, ["Watch Later", "Watching", "Watched"]],
    ["date", "Date watched", "date", false]] },
};
