import { Link } from "react-router-dom";
import workProjects from "../data/workProjects.json";
import WorkFlow from "./WorkFlow";

export default function FeaturedWork() {
  const project = workProjects.find((item) => item.featured);
  if (!project) return null;

  return (
    <section className="workPanel workFeatured">
      <p className="workKicker">Featured work · Built at the Technion</p>
      <h2 className="workTitle">{project.title}</h2>
      <p className="workTagline">{project.tagline}</p>
      <WorkFlow steps={project.flow} />
      <div className="workTags">
        {project.tools.map((tool) => (
          <span key={tool}>{tool}</span>
        ))}
      </div>
      <Link className="workButton" to={`/work/${project.id}`}>
        How it works
      </Link>
    </section>
  );
}
