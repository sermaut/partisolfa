import { useLanguage } from '@/contexts/LanguageContext';
import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Music2, Mail, Lock, Eye, EyeOff, User, Gift, CheckCircle, XCircle, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

export default function Register() {
  const { t } = useLanguage();
  const [searchParams] = useSearchParams();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [referralCode, setReferralCode] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  
  // Referral code validation states
  const [isValidatingCode, setIsValidatingCode] = useState(false);
  const [isCodeValid, setIsCodeValid] = useState<boolean | null>(null);
  const [codeValidationMessage, setCodeValidationMessage] = useState('');
  const [validatedReferrerId, setValidatedReferrerId] = useState<string | null>(null);
  
  const { signUp } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  // Check for referral code in URL
  useEffect(() => {
    const refCode = searchParams.get('ref');
    if (refCode) {
      setReferralCode(refCode.toUpperCase());
    }
  }, [searchParams]);

  // Real-time referral code validation with debounce
  const validateReferralCode = useCallback(async (code: string) => {
    if (!code.trim()) {
      setIsCodeValid(null);
      setCodeValidationMessage('');
      setValidatedReferrerId(null);
      return;
    }

    // Validate when code has at least 6 characters
    if (code.length < 6) {
      setIsCodeValid(null);
      setCodeValidationMessage('O código deve ter pelo menos 6 caracteres');
      setValidatedReferrerId(null);
      return;
    }

    setIsValidatingCode(true);
    try {
      const { data: referrerProfile, error } = await supabase
        .from('profiles')
        .select('user_id, full_name')
        .eq('referral_code', code.trim().toUpperCase())
        .maybeSingle();

      if (error) {
        setIsCodeValid(false);
        setCodeValidationMessage('Erro ao validar código');
        setValidatedReferrerId(null);
      } else if (referrerProfile) {
        setIsCodeValid(true);
        setCodeValidationMessage(`Convidado por ${referrerProfile.full_name}`);
        setValidatedReferrerId(referrerProfile.user_id);
      } else {
        setIsCodeValid(false);
        setCodeValidationMessage('Código não encontrado');
        setValidatedReferrerId(null);
      }
    } catch (err) {
      setIsCodeValid(false);
      setCodeValidationMessage('Erro ao validar código');
      setValidatedReferrerId(null);
    } finally {
      setIsValidatingCode(false);
    }
  }, []);

  // Debounced validation effect
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      validateReferralCode(referralCode);
    }, 500);

    return () => clearTimeout(timeoutId);
  }, [referralCode, validateReferralCode]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validação de campos
    if (!fullName.trim()) {
      toast({
        title: 'Campo obrigatório',
        description: 'Por favor, insira o seu nome completo.',
        variant: 'destructive',
      });
      return;
    }

    if (!email.trim()) {
      toast({
        title: 'Campo obrigatório',
        description: 'Por favor, insira o seu e-mail.',
        variant: 'destructive',
      });
      return;
    }

    if (password !== confirmPassword) {
      toast({
        title: 'Erro',
        description: 'As palavras-passe não coincidem.',
        variant: 'destructive',
      });
      return;
    }

    if (password.length < 6) {
      toast({
        title: 'Erro',
        description: 'A palavra-passe deve ter pelo menos 6 caracteres.',
        variant: 'destructive',
      });
      return;
    }

    setIsLoading(true);

    try {
      // Use the already validated referrer ID only if valid
      const referrerUserId = isCodeValid === true ? validatedReferrerId : null;
      
      // If code was entered but validation failed, show warning but continue
      if (referralCode.trim() && isCodeValid === false) {
        toast({
          title: 'Código de convite não encontrado',
          description: 'O registo será efectuado sem código de convite.',
          variant: 'default',
        });
      }

      // Criar conta
      const { error } = await signUp(email, password, fullName);

      if (error) {
        let errorMessage = 'Ocorreu um erro. Por favor, tente novamente.';
        
        if (error.message?.includes('already registered') || error.message?.includes('already exists')) {
          errorMessage = 'Este e-mail já está registado. Tente fazer login ou use outro e-mail.';
        } else if (error.message?.includes('Invalid email')) {
          errorMessage = 'O formato do e-mail é inválido.';
        } else if (error.message?.includes('Password')) {
          errorMessage = 'A palavra-passe não cumpre os requisitos de segurança.';
        } else if (error.message) {
          errorMessage = error.message;
        }

        toast({
          title: 'Erro ao criar conta',
          description: errorMessage,
          variant: 'destructive',
        });
        setIsLoading(false);
        return;
      }

      // Aguardar um momento para garantir que o utilizador foi criado
      await new Promise(resolve => setTimeout(resolve, 1000));

      // If referral code was valid, update the new user's profile and create referral record
      if (referrerUserId) {
        const { data: { user: newUser } } = await supabase.auth.getUser();
        
        if (newUser) {
          // Update profile with referred_by
          const { error: updateError } = await supabase
            .from('profiles')
            .update({ referred_by: referrerUserId })
            .eq('user_id', newUser.id);

          if (updateError) {
            console.error('Erro ao atualizar perfil com referral:', updateError);
          }

          // Create referral record
          const { error: referralError } = await supabase.from('referrals').insert({
            referrer_id: referrerUserId,
            referred_id: newUser.id,
          });

          if (referralError) {
            console.error('Erro ao criar registo de referral:', referralError);
          }
        }
      }

      toast({
        title: 'Conta criada com sucesso!',
        description: 'Bem-vindo à PARTISOLFA. Recebeu 1.5 créditos de bónus!',
      });
      navigate('/dashboard');
    } catch (error) {
      console.error('Erro inesperado no registo:', error);
      toast({
        title: 'Erro inesperado',
        description: 'Ocorreu um erro inesperado. Por favor, tente novamente mais tarde.',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="min-h-dvh flex">
      {/* Left Side - Decorative */}
      <div className="hidden lg:flex w-1/2 bg-card items-center justify-center relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-radial from-primary/10 via-transparent to-transparent" />
        
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="text-center z-10 p-8"
        >
          <div className="music-wave mx-auto mb-8">
            <span style={{ height: '12px' }}></span>
            <span style={{ height: '18px' }}></span>
            <span style={{ height: '8px' }}></span>
            <span style={{ height: '15px' }}></span>
            <span style={{ height: '10px' }}></span>
          </div>
          
          <h2 className="font-display text-4xl font-bold mb-4">
            {t("Junte-se à")} <span className="text-gradient-gold">PARTISOLFA</span>
          </h2>
          <p className="text-muted-foreground max-w-sm mx-auto mb-8">
            {t("Crie a sua conta e comece a transformar as suas ideias musicais em obras-primas profissionais.")}
          </p>

          <div className="glass-card rounded-xl p-6 max-w-xs mx-auto">
            <h3 className="font-semibold text-primary mb-2">{t("🎁 Bónus de Boas-vindas")}</h3>
            <p className="text-sm text-muted-foreground">
              {t("Ao criar a sua conta, recebe automaticamente")} <span className="text-primary font-semibold">{t("1.5 créditos")}</span> {t("para experimentar os nossos serviços!")}
            </p>
          </div>
        </motion.div>

        {/* Floating Music Notes */}
        <motion.div 
          animate={{ y: [0, -20, 0] }}
          transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
          className="absolute top-[20%] right-[20%] text-primary/20 text-6xl font-display"
        >
          ♪
        </motion.div>
        <motion.div 
          animate={{ y: [0, 20, 0] }}
          transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
          className="absolute bottom-[30%] left-[20%] text-primary/15 text-8xl font-display"
        >
          ♫
        </motion.div>
      </div>

      {/* Right Side - Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8">
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5 }}
          className="w-full max-w-md"
        >
          <Link to="/" className="flex items-center gap-2 mb-8">
            <div className="w-10 h-10 rounded-xl bg-gradient-gold flex items-center justify-center">
              <Music2 className="w-5 h-5 text-primary-foreground" />
            </div>
            <span className="font-display text-xl font-bold text-gradient-gold">
              PARTISOLFA
            </span>
          </Link>

          <h1 className="font-display text-3xl font-bold mb-2">{t("Criar Conta")}</h1>
          <p className="text-muted-foreground mb-8">
            {t("Preencha os dados abaixo para começar.")}
          </p>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="fullName">{t("Nome Completo")}</Label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                <Input
                  id="fullName"
                  type="text"
                  placeholder={t("O seu nome")}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="pl-10 bg-secondary border-border"
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">{t("E-mail")}</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                <Input
                  id="email"
                  type="email"
                  placeholder={t("seu@email.com")}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-10 bg-secondary border-border"
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">{t("Palavra-passe")}</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder={t("Mínimo 6 caracteres")}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-10 pr-10 bg-secondary border-border"
                  required
                  minLength={6}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded-md"
                  aria-label={showPassword ? 'Ocultar palavra-passe' : 'Mostrar palavra-passe'}
                  aria-pressed={showPassword}
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirmPassword">{t("Confirmar Palavra-passe")}</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                <Input
                  id="confirmPassword"
                  type={showPassword ? 'text' : 'password'}
                  placeholder={t("Repetir palavra-passe")}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="pl-10 bg-secondary border-border"
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="referralCode">
                {t("Código de Convite")} <span className="text-muted-foreground">{t("(opcional)")}</span>
              </Label>
              <div className="relative">
                <Gift className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                <Input
                  id="referralCode"
                  type="text"
                  placeholder="Ex: ABC12345"
                  value={referralCode}
                  onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
                  className={`pl-10 pr-10 bg-secondary border-border uppercase ${
                    isCodeValid === true ? 'border-green-500' : 
                    isCodeValid === false ? 'border-red-500' : ''
                  }`}
                  maxLength={8}
                />
                {/* Validation status indicator */}
                <div className="absolute right-3 top-1/2 -translate-y-1/2">
                  {isValidatingCode && (
                    <Loader2 className="w-5 h-5 text-muted-foreground animate-spin" />
                  )}
                  {!isValidatingCode && isCodeValid === true && (
                    <CheckCircle className="w-5 h-5 text-green-500" />
                  )}
                  {!isValidatingCode && isCodeValid === false && (
                    <XCircle className="w-5 h-5 text-red-500" />
                  )}
                </div>
              </div>
              {/* Validation message */}
              {codeValidationMessage && (
                <p className={`text-xs ${isCodeValid ? 'text-green-500' : 'text-red-500'}`}>
                  {codeValidationMessage}
                </p>
              )}
              {!codeValidationMessage && (
                <p className="text-xs text-muted-foreground">
                  {t("Se foi convidado por alguém, insira o código de convite.")}
                </p>
              )}
            </div>

            <p className="text-xs text-muted-foreground">
              {t("Ao criar conta, concorda com os nossos")}{' '}
              <Link to="/termos" className="text-primary underline underline-offset-2">
                {t("Termos de Uso")}
              </Link>{' '}
              e{' '}
              <Link to="/privacidade" className="text-primary underline underline-offset-2">
                {t("Política de Privacidade")}
              </Link>.
            </p>

            <Button
              type="submit"
              variant="premium"
              className="w-full"
              size="lg"
              disabled={isLoading}
            >
              {isLoading ? 'A criar conta...' : 'Criar Conta'}
            </Button>
          </form>

          <p className="text-center mt-6 text-muted-foreground">
            {t("Já tem uma conta?")}{' '}
            <Link to="/login" className="text-primary underline underline-offset-2 font-medium">
              {t("Entrar")}
            </Link>
          </p>
        </motion.div>
      </div>
    </main>
  );
}
