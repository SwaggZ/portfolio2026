import "../styles/tech.css";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faHtml5, faCss3Alt, faJs, faNodeJs, faPython, faJava, faGitAlt,
  faGithub, faReact, faUnity, faWindows, faLinux, faDocker,
} from "@fortawesome/free-brands-svg-icons";
import {
  faCloudMeatball, faCode, faGears, faHashtag, faPepperHot, faRobot,
  faServer, faTerminal, faNetworkWired, faUsersGear, faPlug,
  faMicrochip, faShieldHalved,
} from "@fortawesome/free-solid-svg-icons";

const iconMap = {
  faHtml5, faCss3Alt, faJs, faTypeScript: faCode, faReact, faNodeJs,
  faPython, faJava, faGitAlt, faGithub, faPepperHot, faHashtag, faRobot,
  faGears, faCloudMeatball, faServer, faUnity, faWindows, faLinux, faDocker,
  faTerminal, faNetworkWired, faUsersGear, faPlug, faMicrochip, faShieldHalved,
};

export default function TechnologiesGrid({ groups = [] }) {
  return (
    <section className="techSection">
      <h2 className="techTitle">Technologies &amp; skills</h2>
      {groups.map((group) => (
        <section className="techGroup" key={group.title}>
          <h3 className="techGroupTitle">{group.title}</h3>
          <div className="techGrid">
            {group.items.map((t) => (
              <div key={t.id} className="techItem">
                <FontAwesomeIcon
                  icon={iconMap[t.fa] || faCode}
                  style={{ color: t.color }}
                  className="techFaIcon"
                  aria-hidden="true"
                />
                <span className="techName">{t.name}</span>
              </div>
            ))}
          </div>
        </section>
      ))}
    </section>
  );
}
