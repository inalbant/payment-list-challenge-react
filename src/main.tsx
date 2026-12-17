import React from "react";
import ReactDOM from "react-dom/client";
import "./index.css";
import App from "./App";
import { I18N } from "./constants/i18n";
import { startRum } from "./observability/datadog";
import { reactErrorHandlers, reportAppFailure } from "./observability/telemetry";

startRum();

const root = ReactDOM.createRoot(document.getElementById("root")!, reactErrorHandlers);

async function start() {
  if (import.meta.env.DEV || import.meta.env.MODE === "demo") {
    try {
      const { worker } = await import("./mocks/browser");
      await worker.start({ quiet: true });
    } catch {
      // Don't send searches to an unmocked endpoint if the demo API failed.
      reportAppFailure("mock.start.failed");
      root.render(<p role="alert">{I18N.SOMETHING_WENT_WRONG}</p>);
      return;
    }
  }

  root.render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
}

void start();
