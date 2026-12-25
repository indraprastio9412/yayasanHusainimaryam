import markup from "../markup/ProfilePage.html?raw";
import HtmlFragment from "../components/HtmlFragment";

export default function ProfilePage() {
  return <HtmlFragment markup={markup} />;
}
