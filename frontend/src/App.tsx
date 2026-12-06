import { AccessibilityMenu } from "./features/accessibility/AccessibilityMenu.tsx";
import { Router } from "./app/Router.tsx";

function App() {
  return (
    <>
      <AccessibilityMenu />
      <Router />
    </>
  );
}

export default App;
