import markup from "../../markup/footer.html?raw";
import HtmlFragment from "../HtmlFragment";

export default function Footer() {
  return <HtmlFragment markup={markup} />;
}
