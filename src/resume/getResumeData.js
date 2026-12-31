import { getInfrastructureResumeData } from "./getInfrastructureResumeData.js";

/** The single resume data source for the website and downloadable PDF. */
export function getResumeData() {
  return getInfrastructureResumeData({
    name: "Aviv Tenenbaum Haddar",
    location: "Haifa, Israel",
    email: "avivdth@gmail.com",
    links: [
      { label: "GitHub", url: "https://github.com/SwaggZ" },
      { label: "Portfolio", url: "https://avivs-portfolio.onrender.com" },
      { label: "LinkedIn", url: "https://www.linkedin.com/in/aviv-tenenbaum-haddar-0321b821b/" },
    ],
  });
}
