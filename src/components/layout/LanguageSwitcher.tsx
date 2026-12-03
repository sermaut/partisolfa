import { Button } from "@/components/ui/button";
import { useLanguage } from "@/contexts/LanguageContext";

export function LanguageSwitcher() {
  const { language, setLanguage } = useLanguage();
  return (
    <div className="inline-flex items-center gap-1 rounded-lg border border-sidebar-foreground/20 bg-sidebar-accent/60 p-1" role="group" aria-label="Language / Idioma">
      <Button type="button" size="sm" variant={language === "pt" ? "secondary" : "ghost"} aria-pressed={language === "pt"} onClick={() => setLanguage("pt")} className="h-7 px-2 text-xs">PT</Button>
      <Button type="button" size="sm" variant={language === "fr" ? "secondary" : "ghost"} aria-pressed={language === "fr"} onClick={() => setLanguage("fr")} className="h-7 px-2 text-xs">FR</Button>
    </div>
  );
}