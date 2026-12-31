import { createRequire } from "node:module";
import { createElement } from "react";
import { Font, renderToBuffer } from "@react-pdf/renderer";
import { getResumeData } from "./getResumeData";
import { RESUME_PDF_FILE } from "./openResumePdf";
import InfrastructureResumePdf from "./InfrastructureResumePdf";

const require = createRequire(import.meta.url);
const font = (weight) => ({
  src: require.resolve(`@fontsource/selawik/files/selawik-latin-${weight}-normal.woff`),
  fontWeight: weight,
});

// Selawik has the same letter widths as Segoe UI, the font that /resume uses on Windows.
Font.register({ family: "Selawik", fonts: [font(400), font(700)] });
Font.registerHyphenationCallback((word) => [word]);

const countPages = (pdf) => pdf.toString("latin1").match(/\/Type \/Page\b/g).length;

/** Shrinks slightly to stay on one page. Longer resumes continue on a second page. */
async function renderResumePdf() {
  const data = getResumeData();
  const render = (scale) => renderToBuffer(createElement(InfrastructureResumePdf, { data, scale }));

  for (const scale of [1, 0.97, 0.94, 0.91, 0.88]) {
    const pdf = await render(scale);
    if (countPages(pdf) === 1) return pdf;
  }
  return render(1);
}

/**
 * Creates the resume PDF from the site's data, so every device downloads the same file.
 * Nothing here needs a browser, so it runs wherever `vite build` runs.
 */
export default function resumePdf() {
  return {
    name: "resume-pdf",

    configureServer(server) {
      server.middlewares.use(encodeURI(`/${RESUME_PDF_FILE}`), async (req, res, next) => {
        try {
          const pdf = await renderResumePdf();
          res.setHeader("Content-Type", "application/pdf");
          res.end(pdf);
        } catch (error) {
          next(error);
        }
      });
    },

    async generateBundle() {
      this.emitFile({
        type: "asset",
        fileName: RESUME_PDF_FILE,
        source: await renderResumePdf(),
      });
    },
  };
}
