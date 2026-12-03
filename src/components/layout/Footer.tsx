import { Link } from 'react-router-dom';
import { Music2 } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';

export function Footer() {
  const currentYear = new Date().getFullYear();
  const { t } = useLanguage();

  return (
    <footer className="bg-card border-t border-border">
      <div className="container mx-auto px-4 py-12">
        <div className="site-footer-columns gap-8">
          {/* Brand */}
          <div className="site-footer-brand">
            <Link to="/" className="flex items-center gap-2 mb-4">
              <div className="w-10 h-10 rounded-xl bg-gradient-gold flex items-center justify-center">
                <Music2 className="w-5 h-5 text-primary-foreground" />
              </div>
              <span className="font-display text-xl font-bold text-gradient-gold">
                PARTISOLFA
              </span>
            </Link>
            <p className="text-muted-foreground max-w-md">
              {t('A sua plataforma de confiança para serviços musicais profissionais.', 'Votre plateforme de confiance pour des services musicaux professionnels.')} 
              {t("{t('Aperfeiçoamento de músicas, partituras e criação de arranjos com qualidade garantida.')}")}
            </p>
          </div>

          {/* Links */}
          <div>
            <h2 className="font-display text-lg font-semibold mb-4">{t('Links Rápidos', 'Liens rapides')}</h2>
            <nav className="flex flex-col gap-2" aria-label="Links rápidos">
              <Link to="/" className="text-muted-foreground hover:text-primary transition-colors">
                {t("Início")}
              </Link>
              <Link to="/servicos" className="text-muted-foreground hover:text-primary transition-colors">
                {t("Serviços")}
              </Link>
              <Link to="/registar" className="text-muted-foreground hover:text-primary transition-colors">
                {t("Criar Conta")}
              </Link>
              <Link to="/login" className="text-muted-foreground hover:text-primary transition-colors">
                {t("Entrar")}
              </Link>
            </nav>
          </div>

          {/* Legal */}
          <div>
            <h2 className="font-display text-lg font-semibold mb-4">{t('Informações', 'Informations')}</h2>
            <nav className="flex flex-col gap-2" aria-label="Informações legais">
              <Link to="/termos" className="text-muted-foreground hover:text-primary transition-colors">
                {t("Termos de Uso")}
              </Link>
              <Link to="/privacidade" className="text-muted-foreground hover:text-primary transition-colors">
                {t("Política de Privacidade")}
              </Link>
              <Link to="/aviso-legal" className="text-muted-foreground hover:text-primary transition-colors">
                {t("Aviso Legal")}
              </Link>
            </nav>
          </div>
        </div>

        <div className="border-t border-border mt-8 pt-8 flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-sm text-muted-foreground">
            © {currentYear} PARTISOLFA. {t('Todos os direitos reservados.', 'Tous droits réservés.')}
          </p>
          <p className="text-sm text-muted-foreground">
            {t('Feito com ♪ em Angola', 'Fait avec ♪ en Angola')}
          </p>
        </div>
      </div>
    </footer>
  );
}
