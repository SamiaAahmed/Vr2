import { createClient } from "@supabase/supabase-js";

const url = process.env.REACT_APP_SUPABASE_URL;
const key = process.env.REACT_APP_SUPABASE_ANON_KEY;

const demo = [{ id: 0, category: "UX/UI", title: "No projects loaded", description: "Check the message at the bottom of the screen." }];

const find = (row, pattern) => Object.values(row).find((v) => typeof v === "string" && pattern.test(v));

function normalize(row, images, categories) {
  const own = images.filter((i) => i.project_id === row.id).sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));
  // "thumbnail" holds the id of a row in project_images, not a link
  const cover = own.find((i) => i.id === row.thumbnail) || images.find((i) => i.id === row.thumbnail) || own[0];
  const category = categories.find((c) => c.id === row.category_id);
  return {
    ...row,
    title: row.title || "Untitled",
    description: row.description || "",
    category: category?.name || category?.title || "Projects",
    image_url: cover?.url,
    images: own.map((i) => i.url).filter(Boolean),
    video_url: row.video_url || find(row, /youtu\.?be|\.(mp4|webm)/i)
  };
}

export async function getProjects() {
  if (!url || !key) return { projects: demo, error: "Supabase keys missing: add them to .env and restart npm start" };
  const db = createClient(url, key);
  const [p, i, c] = await Promise.all(["projects", "project_images", "categories"].map((t) => db.from(t).select("*")));
  const failed = p.error || i.error || c.error;
  if (failed) return { projects: demo, error: `Supabase: ${failed.message}` };
  if (!p.data.length) return { projects: demo, error: "Supabase returned 0 projects: check the public select policy" };
  const projects = p.data.map((row) => normalize(row, i.data, c.data)).filter((row) => row.video_url || (/\bapps?\b|application/i.test(row.category) && row.image_url));
  if (!projects.length) return { projects: demo, error: "No projects with a video, or apps with images, yet" };
  const error = i.data.length ? "" : "Supabase returned 0 images: check the public select policy on project_images";
  return { projects: projects.sort((a, b) => a.category.localeCompare(b.category)), error };
}