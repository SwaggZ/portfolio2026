import experience from "../data/experience.json" with { type: "json" };

const dateFormat = new Intl.DateTimeFormat("en-US", {
  month: "short", year: "numeric", timeZone: "UTC",
});
const date = (value) => value ? dateFormat.format(new Date(value)) : "Present";

function position(id, bullets) {
  const org = experience.work.find((item) => item.positions.some((p) => p.id === id));
  if (!org) throw new Error(`Missing resume position: ${id}`);
  const p = org.positions.find((item) => item.id === id);
  return { org: org.org, role: p.role, start: date(p.startDate), end: date(p.endDate), bullets };
}

export function getInfrastructureResumeData(header) {
  return {
    header: { ...header, title: "IT Infrastructure | AI Systems & Automation" },
    summary: "IT infrastructure and automation professional with technical experience since 2020 across systems administration, networking, virtualization, technical leadership and AI integration. At the Technion, I develop AI-enabled IT workflows and remote infrastructure tooling while pursuing software engineering studies.",
    skills: [
      { label: "Systems & networking", text: "Windows administration, Active Directory, virtualization, network troubleshooting, hardware and software deployment; Linux and Cisco fundamentals" },
      { label: "Automation & development", text: "PowerShell, Python, Bash, Node.js, Git, REST APIs, Docker" },
      { label: "AI & integration", text: "Model Context Protocol (MCP), AI agents, local model experimentation, OAuth 2.1, Microsoft 365" },
    ],
    work: [
      position("work-technion-network-administrator-2026", [
        "Administer and troubleshoot enterprise Windows systems, network infrastructure and IT services; support endpoint deployment and technical incident resolution.",
        "Develop and integrate AI agents using MCP for remote diagnostics, infrastructure management, operational monitoring and reporting.",
        "Plan infrastructure improvements including server and storage solutions, and document technical processes and troubleshooting procedures.",
      ]),
      position("work-idf-tech-specialist-2025", [
        "Provided technical consulting and instruction, led data optimization initiatives and advised on network administration and project implementation.",
      ]),
      position("work-idf-consultant-instructor-2023", [
        "Created technical training curricula, supported network administration and coordinated infrastructure and implementation initiatives.",
      ]),
      position("work-idf-lead-tech-specialist-2023", [
        "Led a technical support team, coordinated infrastructure operations and oversaw security and virtualization improvements.",
      ]),
      position("work-idf-tech-specialist-2020", [
        "Maintained critical IT systems and network services; implemented and supported virtualization solutions.",
      ]),
    ],
    projects: [
      { title: "Technion MCP", description: "AI-to-IT integration using a permission-aware gateway, enabling reviewed remote computer actions, service management and recurring workflows.", url: "https://avivs-portfolio.onrender.com/work/technion-mcp" },
      { title: "Classroom Manager", description: "PowerShell-based Windows network discovery and endpoint availability monitoring, with organized inventory and fault tracking.", url: "https://avivs-portfolio.onrender.com/work/classroom-manager" },
      { title: "Local AI experimentation", description: "Explored local LLM deployment and AI agent integration for IT operations; evaluated model suitability and tool integration." },
    ],
    education: [
      { title: "Software Engineering studies (in progress)", org: "The Open University of Israel", dates: "Oct 2023 - Present" },
      { title: "Snunit (Atlantis) technical course", org: "Israeli Military Intelligence", dates: "Aug 2020 - Oct 2020" },
      { title: "Commander Course", org: "Israeli Military Intelligence", dates: "Jun 2022 - Jul 2022" },
    ],
    languages: "Hebrew (native); English (fluent)",
  };
}
