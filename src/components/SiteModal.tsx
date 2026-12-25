import markup from "../markup/modal.html?raw";
import HtmlFragment from "./HtmlFragment";

export default function SiteModal() {
  return <HtmlFragment markup={markup} />;
}
