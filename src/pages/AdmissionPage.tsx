import markup from "../markup/AdmissionPage.html?raw";
import HtmlFragment from "../components/HtmlFragment";

export default function AdmissionPage() {
  return <HtmlFragment markup={markup} />;
}
