import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import App from "./App";
import "./index.css";

const root = createRoot(document.getElementById("root")!);

flushSync(() => {
  root.render(<App />);
});
