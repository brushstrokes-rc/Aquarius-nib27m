import type { Entry, Kind } from "../../database/database";
export type Field = [key: Exclude<keyof Entry, "id" | "images" | "createdAt" | "updatedAt">, label: string,
  type: "date" | "text" | "number" | "select" | "textarea", required: boolean, options?: string[]];
export const TOPICS = ["Anime", "Characters", "Places", "Creatures", "Mythical creatures", "Landscapes", "Architecture"];
export const CONFIG: Record<string, { table: Kind; name: string; filter?: "topic" | "status"; images: string; fields: Field[] }> = {
  art: { table: "artworks", name: "Art", filter: "topic", images: "Artwork images", fields: [
    ["date", "Date", "date", true], ["topic", "Topic (pick or type your own)", "text", true], ["title", "Artwork title", "text", true],
    ["count", "Number of drawings", "number", true], ["notes", "Notes", "textarea", false]] },
  travel: { table: "travel", name: "Travel", images: "Photos (optional)", fields: [
    ["date", "Date", "date", true], ["place", "Place", "text", true], ["title", "Travel title", "text", true],
    ["notes", "Notes", "textarea", false]] },
  entertainment: { table: "entertainment", name: "Entertainment", filter: "status", images: "Poster (optional)", fields: [
    ["title", "Title", "text", true], ["category", "Category", "select", true, ["Movie", "Anime", "Series"]],
    ["status", "Status", "select", true, ["Watch Later", "Watching", "Watched"]],
    ["date", "Date watched", "date", false], ["notes", "Notes", "textarea", false]] },
};
