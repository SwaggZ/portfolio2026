import { getResumeData } from "../resume/getResumeData";
import { openResumePdf } from "../resume/openResumePdf";
import "../styles/resume.css";

function Section({ title, children }) {
  return <section className="rSection"><h2 className="rH2">{title}</h2>{children}</section>;
}

export default function ResumePage() {
  const { header, summary, skills, work, projects, education, languages } = getResumeData();
  return (
    <main className="rPage rSingle">
      <header className="rTop">
        <div>
          <h1 className="rName">{header.name}</h1>
          <div className="rTitle">{header.title}</div>
          <div className="rContactLine">
            <span>{header.location}</span>
            <span aria-hidden="true">|</span>
            <a className="rLink" href={`mailto:${header.email}`}>{header.email}</a>
            {header.links.map((link) => <a key={link.url} href={link.url} className="rLink">{link.label}</a>)}
          </div>
        </div>
        <button className="rBtn noPrint" onClick={openResumePdf}>Download PDF</button>
      </header>
      <Section title="Professional Summary"><p className="rP">{summary}</p></Section>
      <Section title="Technical Skills">
        {skills.map((skill) => <p key={skill.label} className="rP rSkillLine"><strong>{skill.label}: </strong>{skill.text}</p>)}
      </Section>
      <Section title="Work Experience">
        <div className="rList">
          {work.map((item) => (
            <article className="rItem" key={`${item.role}-${item.start}`}>
              <div className="rItemTop"><div className="rItemTitle">{item.role}</div><div className="rItemMeta">{item.start} - {item.end}</div></div>
              <div className="rItemSub">{item.org}</div>
              <ul className="rBullets">{item.bullets.map((bullet) => <li key={bullet}>{bullet}</li>)}</ul>
            </article>
          ))}
        </div>
      </Section>
      <Section title="Infrastructure & AI Projects">
        {projects.map((project) => (
          <p key={project.title} className="rP rSkillLine"><strong>{project.title}: </strong>{project.description}{project.url && <> <a className="rLink" href={project.url}>Project</a></>}</p>
        ))}
      </Section>
      <Section title="Education & Training">
        <div className="rList compact">
          {education.map((item) => (
            <article className="rItem" key={item.title}>
              <div className="rItemTop"><div className="rItemTitle">{item.title}</div><div className="rItemMeta">{item.dates}</div></div>
              <div className="rItemSub">{item.org}</div>
            </article>
          ))}
        </div>
      </Section>
      <Section title="Languages"><p className="rP">{languages}</p></Section>
    </main>
  );
}
