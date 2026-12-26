import { useTheme } from "../theme/ThemeContext";

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();

  return (
    <button
      className="topbar-button"
      type="button"
      aria-label={theme === "light" ? "Koyu temaya geç" : "Açık temaya geç"}
      title={theme === "light" ? "Koyu tema" : "Açık tema"}
      onClick={toggleTheme}
    >
      {theme === "light" ? "☾" : "☀"}
    </button>
  );
}
