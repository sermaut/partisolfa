import { Button } from "@/components/ui/button";
import { useLanguage } from "@/contexts/LanguageContext";

export function LanguageSwitcher() {
  const { language, setLanguage } = useLanguage();

  return (
    <div
      className="flex w-fit items-center justify-center gap-2 rounded-lg border border-sidebar-foreground/20 bg-sidebar-accent/60 p-1.5"
      role="group"
      aria-label="Idioma / Langue"
    >
      <Button
        type="button"
        size="sm"
        variant={language === "pt" ? "secondary" : "ghost"}
        aria-pressed={language === "pt"}
        onClick={() => setLanguage("pt")}
        className="h-9 gap-2 px-3 text-sm font-semibold"
      >
        <span aria-hidden="true">🇵🇹</span>
        <span>Português</span>
      </Button>
      <Button
        type="button"
        size="sm"
        variant={language === "fr" ? "secondary" : "ghost"}
        aria-pressed={language === "fr"}
        onClick={() => setLanguage("fr")}
        className="h-9 gap-2 px-3 text-sm font-semibold"
      >
        <span aria-hidden="true">🇫🇷</span>
        <span>Français</span>
      </Button>
    </div>
  );
}
