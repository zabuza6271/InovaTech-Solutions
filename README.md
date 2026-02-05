InovaTech — Sistema de Achados e Perdidos (Final)
================================================

Isso é um protótipo completo com backend e frontend integrados.

Como rodar:
1) Instale dependências na raiz e nas pastas backend e frontend:
   npm install
   cd backend && npm install
   cd ../frontend && npm install

2) Configure SMTP (opcional, para envio real):
   Edite backend/.env e preencha SMTP_PASS com a senha de app do Gmail (recomendado).
   Exemplo backend/.env:
     SMTP_HOST=smtp.gmail.com
     SMTP_PORT=587
     SMTP_USER=prototipoteste395@gmail.com
     SMTP_PASS=SUASENHA_DE_APP
     SMTP_FROM=prototipoteste395@gmail.com

3) Iniciar tudo:
   Na raiz do projeto: npm run start:all
   Isso iniciará backend (porta 4000) e frontend (5173).

Credenciais de demonstração:
  Admin: CPF 00000000000
  Funcionário demo: CPF 11111111111
  Visitante demo: CPF 22222222222

Notas de segurança:
- Não use este protótipo em produção sem revisar autenticação, validações e armazenamento de arquivos.
