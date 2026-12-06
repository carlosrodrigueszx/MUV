import { useEffect, useState } from "react";
import { FaUniversalAccess } from "react-icons/fa";
import { LuContrast, LuX } from "react-icons/lu";
import "./accessibility.css";

const storageKey = "muv:accessibility";
const fontSizes = [87.5, 100, 112.5, 125, 150, 175, 200];
const defaultFontIndex = fontSizes.indexOf(100);
const menuId = "muv-accessibility-menu";

type Preferences = {
  fontIndex: number;
  highContrast: boolean;
};

function readPreferences(): Preferences {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? "null");
    return {
      fontIndex: Number.isInteger(saved?.fontIndex) && fontSizes[saved.fontIndex]
        ? saved.fontIndex
        : defaultFontIndex,
      highContrast: saved?.highContrast === true,
    };
  } catch {
    return { fontIndex: defaultFontIndex, highContrast: false };
  }
}

export function AccessibilityMenu() {
  const [preferences, setPreferences] = useState(readPreferences);
  const { fontIndex, highContrast } = preferences;
  const fontSize = fontSizes[fontIndex];

  useEffect(() => {
    const root = document.documentElement;
    root.toggleAttribute("data-muv-scaled-font", fontIndex !== defaultFontIndex);
    root.style.setProperty("--muv-font-size", `${fontSize}%`);
    root.toggleAttribute("data-muv-high-contrast", highContrast);

    try {
      localStorage.setItem(storageKey, JSON.stringify({ fontIndex, highContrast }));
    } catch {
      // Preferences still apply until the page is reloaded.
    }
  }, [fontIndex, fontSize, highContrast]);

  function changeFont(index: number) {
    setPreferences((current) => ({ ...current, fontIndex: index }));
  }

  return (
    <div className="muv-accessibility">
      <button
        className="muv-accessibility-trigger"
        type="button"
        popoverTarget={menuId}
      >
        <FaUniversalAccess aria-hidden="true" />
        Acessibilidade
      </button>

      <section
        id={menuId}
        className="muv-accessibility-panel"
        popover="auto"
        aria-labelledby="muv-accessibility-title"
      >
        <h2 id="muv-accessibility-title">Acessibilidade</h2>
        <p role="status">
          Tamanho da fonte: {new Intl.NumberFormat("pt-BR").format(fontSize)}%
        </p>
        <div className="muv-accessibility-actions">
          <button
            type="button"
            aria-disabled={fontIndex === fontSizes.length - 1}
            onClick={() => {
              if (fontIndex < fontSizes.length - 1) changeFont(fontIndex + 1);
            }}
          >
            <span className="muv-accessibility-symbol" aria-hidden="true">A+</span>
            Aumentar fonte
          </button>
          <button
            type="button"
            aria-disabled={fontIndex === 0}
            onClick={() => {
              if (fontIndex > 0) changeFont(fontIndex - 1);
            }}
          >
            <span className="muv-accessibility-symbol" aria-hidden="true">A−</span>
            Diminuir fonte
          </button>
          <button type="button" onClick={() => changeFont(defaultFontIndex)}>
            <span className="muv-accessibility-symbol" aria-hidden="true">A</span>
            Tamanho padrão
          </button>
          <button
            type="button"
            aria-pressed={highContrast}
            onClick={() => setPreferences((current) => ({
              ...current,
              highContrast: !current.highContrast,
            }))}
          >
            <LuContrast className="muv-accessibility-symbol" aria-hidden="true" />
            Alto contraste
          </button>
          <button type="button" popoverTarget={menuId} popoverTargetAction="hide">
            <LuX className="muv-accessibility-symbol" aria-hidden="true" />
            Fechar
          </button>
        </div>
      </section>
    </div>
  );
}
