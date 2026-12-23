/** Created from the site's data by resumePdfPlugin.js, in the root of the built site. */
export const RESUME_PDF_FILE = "Aviv Tenenbaum _ Resume.pdf";

export function openResumePdf() {
  window.open(encodeURI(`/${RESUME_PDF_FILE}`), "_blank", "noopener,noreferrer");
}
