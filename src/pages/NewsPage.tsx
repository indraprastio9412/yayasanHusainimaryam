import markup from "../markup/NewsPage.html?raw";
import HtmlFragment from "../components/HtmlFragment";

export default function NewsPage() {
  return <HtmlFragment markup={markup} />;
}
