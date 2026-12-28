import { useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import WorkFlow from "../components/WorkFlow";
import workProjects from "../data/workProjects.json";
import { fadeUp } from "../animations/fadeUp";
import { setMeta, setOg, setCanonical } from "../utills/seo";

function List({ title, items }) {
  if (!items) return null;

  return (
    <>
      <h2>{title}</h2>
      <ul>
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </>
  );
}

export default function WorkProject() {
  const { id } = useParams();
  const project = workProjects.find((item) => item.id === id);

  useEffect(() => {
    window.scrollTo(0, 0);

    const base = "https://avivs-portfolio.onrender.com";
    const title = `${project?.title ?? "Project not found"} | Aviv Tenenbaum`;
    const description = project?.tagline ?? "Project not found.";

    document.title = title;
    setMeta("description", description);
    setOg("og:title", title);
    setOg("og:description", description);
    setOg("og:url", `${base}/work/${id}`);
    setCanonical(`${base}/work/${id}`);
  }, [id, project]);

  return (
    <div>
      <motion.main
        className="workMain"
        variants={fadeUp}
        initial="hidden"
        animate="visible"
      >
        <article className="workPanel">
          <Link className="workButton workHome" to="/">
            ← Home
          </Link>
          {project ? (
            <>
              <h1 className="workTitle">{project.title}</h1>
              <p className="workTagline">{project.tagline}</p>
              <div className="workTags">
                {project.tools.map((tool) => (
                  <span key={tool}>{tool}</span>
                ))}
              </div>

              <h2>The problem</h2>
              <p>{project.problem}</p>

              <h2>{project.flowTitle}</h2>
              <WorkFlow steps={project.flow} />

              <List title="What it does" items={project.features} />
              <List title="Safety by design" items={project.safety} />

              {!project.personal && (
                <p className="workNote">
                  This work was developed by Aviv Tenenbaum Haddar and belongs
                  to the Technion, so its source code and a live link are not
                  shared here. This page describes it at a high level.
                </p>
              )}
            </>
          ) : (
            <p>Project not found.</p>
          )}

          <Link className="workButton" to="/projects">
            All projects
          </Link>
        </article>
      </motion.main>
    </div>
  );
}
