const messages = {
  "social-cancelado": "Login cancelado.",
  "social-erro": "Não foi possível entrar agora. Tente de novo.",
  "social-sem-email": "Sua conta não tem um e-mail disponível. Entre com e-mail e senha.",
};

export function AvisoLoginSocial({ aviso }: { aviso?: string }) {
  const message = Object.entries(messages).find(([code]) => code === aviso)?.[1];
  if (!message) return null;

  return (
    <p role="alert" className="rounded-2xl border border-aviso bg-superficie/70 px-4 py-2 text-sm text-texto">
      {message}
    </p>
  );
}
