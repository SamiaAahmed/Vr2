import { createClient } from "@supabase/supabase-js";

const url = process.env.REACT_APP_SUPABASE_URL;
const key = process.env.REACT_APP_SUPABASE_ANON_KEY;

const demo = [{ id: 0, category: "UX/UI", title: "No projects loaded", description: "Check the message at the bottom of the screen." }];

const first = (row, names) => names.map((n) => row[n]).find(Boolean);
const find = (row, pattern) => Object.values(row).find((v) => typeof v === "string" && pattern.test(v));

function normalize(row) {
  const images = row.project_images || [];
  return {
    ...row,
    title: first(row, ["title", "name", "title_en"]) || "Untitled",
    description: first(row, ["description", "short_description", "summary", "overview"]) || "",
    category: row.categories?.name || row.categories?.title || row.category || "Projects",
    image_url: first(row, ["image_url", "cover_url", "cover_image", "thumbnail_url", "thumbnail", "image"]) || first(images[0] || {}, ["image_url", "url"]),
    images: images.map((i) => first(i, ["image_url", "url"])).filter(Boolean),
    video_url: first(row, ["video_url", "video", "youtube_url", "video_link"]) || find(row, /youtu\.?be|\.(mp4|webm)/i)
  };
}

export async function getProjects() {
  if (!url || !key) return { projects: demo, error: "Supabase keys missing: add them to .env and restart npm start" };
  const table = createClient(url, key).from("projects");
  let result = await table.select("*, categories(*), project_images(*)");
  if (result.error) result = await table.select("*");
  if (result.error) return { projects: demo, error: `Supabase: ${result.error.message}` };
  if (!result.data.length) return { projects: demo, error: "Supabase returned 0 projects: check the public select policy" };
  return { projects: result.data.map(normalize).sort((a, b) => a.category.localeCompare(b.category)) };
}