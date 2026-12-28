import workProjects from "./workProjects.json";

// Work projects in the shape used by the carousel and the project grid
export const workCards = workProjects.map((p) => ({
  id: p.id,
  title: p.title,
  subtitle: p.tagline,
  tags: p.tools,
  score: p.score,
  featured: p.featured,
  steps: p.flow.map((step) => step.title),
  detailsUrl: `/work/${p.id}`,
}));
