import { useLanguage } from '@/contexts/LanguageContext';
import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  CreditCard, 
  Upload, 
  X, 
  Building2, 
  Copy, 
  Check,
  Calculator,
  FileImage,
  Phone
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Layout } from '@/components/layout/Layout';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';

const BANK_DETAILS = {
  bank: 'BAI – Banco Angolano de Investimentos',
  iban: '0040 0000 63929866101 68',
};

const KZ_PER_CREDIT = 50;

type PaymentMethod = 'bai' | 'express' | 'unitel_money';

const PAYMENT_OPTIONS: Array<{
  value: PaymentMethod;
  label: string;
  details: string;
  copyValue: string;
  recommended?: boolean;
}> = [
  {
    value: 'express',
    label: 'Multicaixa Express',
    details: '927 800 658',
    copyValue: '927800658',
    recommended: true,
  },
  {
    value: 'unitel_money',
    label: 'Unitel Money',
    details: '927 800 658',
    copyValue: '927800658',
    recommended: true,
  },
  {
    value: 'bai',
    label: 'Transferência bancária · BAI',
    details: `${BANK_DETAILS.bank} · IBAN ${BANK_DETAILS.iban}`,
    copyValue: BANK_DETAILS.iban.replace(/\s/g, ''),
  },
];

function PaymentMethodLogo({ method }: { method: PaymentMethod }) {
  if (method === 'express') {
    return (
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10" aria-hidden="true">
        <svg viewBox="0 0 32 32" className="h-8 w-8">
          <path className="fill-primary" d="M4 13.5c2.6-4.4 6.4-6.5 11.6-6.5h4.8V4l7.2 6.8-7.2 6.7v-3.1h-4.8c-3.1 0-5.3 1.2-7 3.7L4 13.5Z" />
          <path className="fill-success" d="M28 18.5c-2.6 4.4-6.4 6.5-11.6 6.5h-4.8v3l-7.2-6.8 7.2-6.7v3.1h4.8c3.1 0 5.3-1.2 7-3.7l4.6 4.6Z" />
        </svg>
      </div>
    );
  }

  if (method === 'unitel_money') {
    return (
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-warning/15 text-warning" aria-hidden="true">
        <svg viewBox="0 0 32 32" className="h-8 w-8" fill="none">
          <path d="M7 6v11a9 9 0 0 0 18 0V6" className="stroke-current" strokeWidth="4" strokeLinecap="round" />
          <circle cx="23.5" cy="23.5" r="5.5" className="fill-primary" />
          <path d="M23.5 20.5v6M25.2 21.8c-.4-.5-1-.8-1.8-.8-1 0-1.7.5-1.7 1.2 0 2 3.5.7 3.5 2.6 0 .7-.7 1.2-1.8 1.2-.8 0-1.5-.3-2-.9" className="stroke-primary-foreground" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
      </div>
    );
  }

  return (
    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary" aria-hidden="true">
      <svg viewBox="0 0 32 32" className="h-8 w-8" fill="none">
        <path d="M5 12 16 6l11 6H5Z" className="fill-warning" />
        <path d="M7 14h18M8 25h16M6 28h20M10 15v9m6-9v9m6-9v9" className="stroke-primary" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    </div>
  );
}

export default function Deposito() {
  const { t } = useLanguage();
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [amount, setAmount] = useState('');
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [proofPreview, setProofPreview] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod | ''>('');
  const [copiedPayment, setCopiedPayment] = useState<PaymentMethod | null>(null);

  const calculatedCredits = amount ? parseFloat(amount) / KZ_PER_CREDIT : 0;

  const copyPaymentDetails = async (option: (typeof PAYMENT_OPTIONS)[number]) => {
    try {
      await navigator.clipboard.writeText(option.copyValue);
      setCopiedPayment(option.value);
      toast({ title: 'Dados copiados!', description: `${t(option.label)}: ${option.value === 'bai' ? `${t(BANK_DETAILS.bank)} · IBAN ${BANK_DETAILS.iban}` : option.details}` });
      setTimeout(() => setCopiedPayment(null), 2000);
    } catch {
      toast({ title: 'Não foi possível copiar', description: t('Selecione e copie os dados do método escolhido.'), variant: 'destructive' });
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'application/pdf'];
    if (!validTypes.includes(file.type)) {
      toast({
        title: 'Tipo de ficheiro inválido',
        description: 'Por favor, envie uma imagem (JPG, PNG) ou PDF.',
        variant: 'destructive',
      });
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      toast({
        title: 'Ficheiro demasiado grande',
        description: 'O ficheiro não pode exceder 10MB.',
        variant: 'destructive',
      });
      return;
    }

    setProofFile(file);
    if (file.type.startsWith('image/')) {
      setProofPreview(URL.createObjectURL(file));
    } else {
      setProofPreview(null);
    }
  };

  const removeFile = () => {
    if (proofPreview) {
      URL.revokeObjectURL(proofPreview);
    }
    setProofFile(null);
    setProofPreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!amount || !proofFile || !paymentMethod) {
      toast({
        title: 'Campos obrigatórios',
        description: 'Escolha o método de pagamento, informe o valor e anexe o comprovativo.',
        variant: 'destructive',
      });
      return;
    }

    const amountValue = parseFloat(amount);
    if (isNaN(amountValue) || amountValue < KZ_PER_CREDIT || amountValue % KZ_PER_CREDIT !== 0) {
      toast({
        title: 'Valor inválido',
        description: `O valor deve ser um múltiplo de ${KZ_PER_CREDIT} Kz (1 crédito).`,
        variant: 'destructive',
      });
      return;
    }

    setIsSubmitting(true);

    try {
      // Upload proof file
      const fileExt = proofFile.name.split('.').pop();
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
      const filePath = `${user!.id}/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('deposit-proofs')
        .upload(filePath, proofFile);

      if (uploadError) throw uploadError;

      // Create deposit record
      const { error: depositError } = await supabase.from('deposits').insert({
        user_id: user!.id,
        amount_kz: amountValue,
        credits_amount: calculatedCredits,
        payment_method: paymentMethod,
        proof_file_path: filePath,
        proof_file_name: proofFile.name,
      });

      if (depositError) throw depositError;

      toast({
        title: 'Depósito submetido!',
        description: 'O seu pedido de depósito foi enviado. Será processado em breve.',
      });

      navigate('/dashboard');
    } catch (error) {
      console.error('Error submitting deposit:', error);
      toast({
        title: 'Erro',
        description: 'Não foi possível enviar o depósito. Por favor, tente novamente.',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!user) {
    navigate('/login');
    return null;
  }

  return (
    <Layout showFooter={false}>
      <div className="container mx-auto px-4 py-8 max-w-2xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <h1 className="font-display text-3xl md:text-4xl font-bold mb-2">
            {t("Depositar")} <span className="text-gradient-gold">{t("Créditos")}</span>
          </h1>
          <p className="text-muted-foreground mb-8">
            {t("Transfira o valor e anexe o comprovativo para adicionar créditos à sua conta.")}
          </p>

          {/* Current Balance */}
          <div className="glass-card rounded-xl p-6 mb-8">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">{t("Saldo actual")}</p>
                <p className="text-3xl font-display font-bold text-primary">
                  {profile?.credits?.toFixed(1)} <span className="text-lg font-normal text-muted-foreground">{t("créditos")}</span>
                </p>
              </div>
              <div className="w-14 h-14 rounded-xl bg-primary/20 flex items-center justify-center">
                <CreditCard className="w-7 h-7 text-primary" />
              </div>
            </div>
          </div>

          {/* Payment Methods */}
          <div className="glass-card mb-8 rounded-xl p-6">
            <div className="mb-4 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/20">
                <Building2 className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="font-semibold">{t("Método de pagamento")}</p>
                <p className="text-sm text-muted-foreground">{t("Escolha uma opção e anexe sempre o comprovativo.")}</p>
              </div>
            </div>
            <RadioGroup
              value={paymentMethod}
              onValueChange={(value) => {
                if (value === 'bai' || value === 'express' || value === 'unitel_money') setPaymentMethod(value);
              }}
              className="space-y-3"
            >
              {PAYMENT_OPTIONS.map((option) => (
                <div
                  key={option.value}
                  onClick={() => setPaymentMethod(option.value)}
                  className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors hover:border-primary/50 focus-within:ring-2 focus-within:ring-ring ${paymentMethod === option.value ? 'border-primary bg-primary/5' : 'border-border bg-card'}`}
                >
                  <RadioGroupItem value={option.value} id={`payment-${option.value}`} className="mt-1" />
                  <PaymentMethodLogo method={option.value} />
                  <Label htmlFor={`payment-${option.value}`} className="min-w-0 flex-1 cursor-pointer">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold">{t(option.label)}</span>
                      {option.recommended && <span className="rounded-full bg-success/15 px-2 py-0.5 text-xs font-semibold text-success">{t("Recomendado")}</span>}
                    </span>
                    <span className="mt-1 flex items-start gap-2 break-words text-sm text-muted-foreground">
                      {option.value !== 'bai' && <Phone className="mt-0.5 h-4 w-4 shrink-0" />}
                      {option.value === 'bai' ? `${t(BANK_DETAILS.bank)} · IBAN ${BANK_DETAILS.iban}` : option.details}
                    </span>
                  </Label>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 shrink-0"
                    onClick={(event) => {
                      event.stopPropagation();
                      void copyPaymentDetails(option);
                    }}
                    aria-label={`${t("Copiar dados de")} ${t(option.label)}`}
                  >
                    {copiedPayment === option.value ? <Check className="h-4 w-4 text-success" /> : <Copy className="h-4 w-4" />}
                  </Button>
                </div>
              ))}
            </RadioGroup>
          </div>

          {/* Conversion Rate */}
          <div className="glass-card rounded-xl p-4 mb-8 bg-primary/5 border-primary/30">
            <div className="flex items-center gap-3">
              <Calculator className="w-5 h-5 text-primary" />
              <p className="text-sm">
                <span className="font-semibold text-primary">{KZ_PER_CREDIT} Kz = 1 crédito</span>
                {' '}• {t('Arranjo: 2 créditos por voz; Transcrição: 1 crédito por voz')}
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Amount */}
            <div className="space-y-2">
              <Label htmlFor="amount">{t("Valor Transferido (Kz) *")}</Label>
              <div className="relative">
                <Input
                  id="amount"
                  type="number"
                  placeholder="Ex: 1500"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="bg-secondary border-border pr-16"
                  min={KZ_PER_CREDIT}
                  step="1"
                  required
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                  Kz
                </span>
              </div>
              {amount && parseFloat(amount) >= KZ_PER_CREDIT && (
                <p className="text-sm text-success">
                  {t("Você receberá")} <span className="font-semibold">{calculatedCredits.toFixed(1)} {t("créditos")}</span>
                </p>
              )}
            </div>

            {/* Proof Upload */}
            <div className="space-y-2">
              <Label>{t("Comprovativo de Transferência *")}</Label>
              <p className="text-sm text-muted-foreground">
                {t("Anexe uma imagem ou PDF do comprovativo bancário.")}
              </p>

              {!proofFile ? (
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="glass-card rounded-xl p-8 border-dashed border-2 border-border hover:border-primary/50 transition-colors cursor-pointer text-center"
                >
                  <FileImage className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <p className="font-medium">{t("Clique para selecionar")}</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    {t("JPG, PNG ou PDF (máximo 10MB)")}
                  </p>
                </div>
              ) : (
                <div className="glass-card rounded-xl p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      {proofPreview ? (
                        <img
                          src={proofPreview}
                          alt={t("Comprovativo")}
                          className="w-16 h-16 rounded-lg object-cover"
                        />
                      ) : (
                        <div className="w-16 h-16 rounded-lg bg-secondary flex items-center justify-center">
                          <FileImage className="w-8 h-8 text-primary" />
                        </div>
                      )}
                      <div>
                        <p className="font-medium truncate max-w-[200px]">
                          {proofFile.name}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {(proofFile.size / 1024 / 1024).toFixed(2)} MB
                        </p>
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={removeFile}
                      className="text-muted-foreground hover:text-destructive"
                    >
                      <X className="w-5 h-5" />
                    </Button>
                  </div>
                </div>
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/jpg,image/png,application/pdf"
                onChange={handleFileSelect}
                className="hidden"
              />
            </div>

            {/* Submit Button */}
            <Button
              type="submit"
              variant="premium"
              size="lg"
              className="w-full"
              disabled={isSubmitting || !amount || !proofFile}
            >
              {isSubmitting ? t('A enviar...') : t('Submeter Depósito')}
            </Button>

            <p className="text-xs text-center text-muted-foreground">
              {t("O seu depósito será processado e os créditos serão adicionados à sua conta após verificação.")}
            </p>
          </form>
        </motion.div>
      </div>
    </Layout>
  );
}
