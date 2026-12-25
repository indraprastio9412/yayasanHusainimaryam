import markup from "../markup/HomePage.html?raw";
import HtmlFragment from "../components/HtmlFragment";

export default function HomePage() {
  return <HtmlFragment markup={markup} />;
}
