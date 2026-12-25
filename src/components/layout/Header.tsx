import markup from "../../markup/header.html?raw";
import HtmlFragment from "../HtmlFragment";

export default function Header() {
  return <HtmlFragment markup={markup} />;
}
