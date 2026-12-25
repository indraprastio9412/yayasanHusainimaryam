import markup from "../markup/VirtualTourPage.html?raw";
import HtmlFragment from "../components/HtmlFragment";

export default function VirtualTourPage() {
  return <HtmlFragment markup={markup} />;
}
