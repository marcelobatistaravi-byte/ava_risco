# Formulário de Avaliação de Risco — Violência Doméstica

Versão migrada da Manus para **Vercel** + **jsonbin.io**, com envio automático
do relatório por e-mail via **Resend**.

⚠️ **Atenção — dados extremamente sensíveis.** Este formulário registra
respostas de pessoas em situação de risco de violência doméstica. Trate a
configuração abaixo com o máximo de cuidado — em especial as chaves de API,
que nunca devem ser expostas no navegador nem commitadas no GitHub.

**Importante sobre o conteúdo do formulário:** as 25 perguntas foram
reproduzidas exatamente como enviadas nos prints do sistema original (mesmo
texto, mesmas opções, mesmos blocos). Este sistema **não calcula nenhuma
pontuação ou classificação automática de risco** — ele apenas reúne as
respostas num PDF para um profissional avaliar, exatamente como no sistema
original.

---

## 1. Criar os bins no jsonbin.io

Crie 2 bins com conteúdo inicial `[{"seed": true}]` (veja por quê no bloco
"Limitações do jsonbin.io" do outro README, se precisar relembrar):

- `administradores` → copie o Bin ID
- `formularios` → copie o Bin ID

## 2. Criar conta no Resend (envio de e-mail)

1. Crie uma conta gratuita em https://resend.com
2. Vá em **API Keys** e crie uma chave — copie o valor.
3. **Sobre o remetente**: por padrão, o Resend permite enviar e-mails de teste
   usando `onboarding@resend.dev`, mas nesse modo **só entrega para o e-mail
   da sua própria conta Resend**. Para enviar de verdade para o e-mail da
   delegacia/equipe responsável, você precisa **verificar um domínio** (ex:
   `sinop.mt.gov.br`) na aba **Domains** do Resend — é gratuito, mas exige
   acesso ao DNS do domínio. Enquanto isso não estiver feito, teste com o seu
   próprio e-mail de cadastro no Resend.

## 3. Subir para o GitHub e importar na Vercel

Mesmo processo do primeiro projeto: repositório novo → importar na Vercel →
configurar as variáveis de ambiente antes do deploy:

| Nome | Valor |
|---|---|
| `JSONBIN_MASTER_KEY` | sua chave do jsonbin.io |
| `JSONBIN_USERS_BIN_ID` | ID do bin `administradores` |
| `JSONBIN_RECORDS_BIN_ID` | ID do bin `formularios` |
| `RESEND_API_KEY` | sua chave do Resend |
| `RESEND_FROM_EMAIL` | `onboarding@resend.dev` (ou seu domínio verificado) |
| `DESTINATION_EMAIL` | e-mail que deve receber os formulários preenchidos |

## 4. Criar o primeiro administrador

```bash
curl -X POST https://SEU-PROJETO.vercel.app/api/users \
  -H "Content-Type: application/json" \
  -d '{"nome":"SEU NOME COMPLETO","senha":"uma-senha-forte"}'
```

Depois, acesse `/#/admin-login` no site para entrar no painel.

---

## Como funciona

- **Formulário** (`/` ou `/#/formulario`): página pública, sem login. Quem
  preenche não precisa se identificar além do nome da vítima.
- Ao enviar, o navegador gera o PDF, calcula um hash SHA-256 do dispositivo
  (características do navegador, sem dado pessoal) e envia tudo para o
  servidor.
- O servidor calcula o hash SHA-256 do PDF recebido, salva o registro no
  jsonbin e envia o PDF por e-mail para `DESTINATION_EMAIL`.
- **Painel administrativo** (`/#/admin-login`): lista os formulários
  recebidos, permite ver as respostas e reenviar o e-mail se necessário.

## Limitações desta versão

- O PDF **não é armazenado** no jsonbin (só as respostas e os hashes) —
  isso evita estourar o limite de tamanho do bin rapidamente. O botão
  "Reenviar e-mail" no painel **regenera** o PDF a partir dos dados salvos;
  ele tem o mesmo conteúdo, mas o hash do documento será diferente do
  original (o hash original fica registrado só para conferência do primeiro
  envio).
- Sem cálculo automático de risco — mantém o mesmo comportamento do sistema
  original (reunir respostas para avaliação profissional).
- Login do painel sem 2FA, mesmo nível de segurança básica do outro sistema.
