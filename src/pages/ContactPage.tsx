import markup from "../markup/ContactPage.html?raw";
import HtmlFragment from "../components/HtmlFragment";

export default function ContactPage() {
  return <HtmlFragment markup={markup} />;
}
