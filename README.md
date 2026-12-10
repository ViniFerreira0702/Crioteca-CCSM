# Crioteca · Laboratório de Biotecnologia (CCSM-IAC)

Mapa 3D das amostras, reagentes e soluções do Laboratório de Biotecnologia do Centro de Citricultura Sylvio Moreira (IAC).
Tem login com e-mail e senha, aprovação de cada pessoa e histórico de quem criou, moveu ou removeu cada coisa.

- Raiz do repositório: o app (`index.html`, `config.js`, ícones), publicado pelo GitHub Pages
- `supabase/schema.sql`: tabelas, regras de acesso e histórico
- `supabase/seed.sql`: a estrutura que já foi montada no protótipo (ambientes e freezers)
- `dev/`: fontes; `python3 dev/build.py` gera o `index.html`

## 1. Banco de dados (Supabase, plano grátis)

1. Crie uma conta em https://supabase.com e um projeto novo. Região: **South America (São Paulo)**.
2. Abra **SQL Editor**, cole todo o `supabase/schema.sql` e clique em **Run**. Depois faça o mesmo com `supabase/seed.sql`.
3. Confirmação de e-mail: deixe **Confirm email** ligado em **Authentication > Sign In / Providers > Email**.
   O envio padrão do Supabase só entrega para quem é da equipe do projeto, então configure um SMTP próprio em
   **Authentication > Emails > SMTP Settings** (ex.: Brevo grátis, ou um Gmail do lab com "senha de app").
   Sem isso, os e-mails de confirmação e de "esqueci minha senha" não chegam para o pessoal do lab.
4. Em **Authentication > URL Configuration**, coloque o endereço do app em **Site URL** e em **Redirect URLs**
   (ex.: `https://SEU-USUARIO.github.io/atlas-biotec/`).
5. Em **Project Settings > API** (ou no botão **Connect**), copie a **Project URL** e a **publishable key** (ou `anon public`).
   Cole as duas em `config.js`. Essa chave pode ficar pública: quem protege os dados são as regras do banco.

## 2. Primeiro administrador

A **primeira pessoa que se cadastrar** vira administradora e já entra aprovada. Então se cadastre você primeiro.
Depois, aprove os outros pelo app: menu do seu usuário > **Aprovar acessos** (o número vermelho mostra quantos estão esperando).

## 3. Publicar no GitHub Pages

1. Crie um repositório (ex.: `atlas-biotec`) com estes arquivos.
2. Em **Settings > Pages**, escolha **Deploy from a branch**, branch `main`, pasta `/ (root)`.
3. O endereço fica `https://SEU-USUARIO.github.io/atlas-biotec/`.

No plano grátis do GitHub, o Pages precisa de repositório público. Só o código fica público:
amostras, nomes e e-mails ficam no Supabase, e só quem você aprovou consegue ler ou mudar.

## Como funciona o controle

| Quem | Pode |
|---|---|
| Sem login | Ver só a tela de entrada |
| Logado, aguardando aprovação | Ver só a tela "Aguardando aprovação" |
| Aprovado | Ver e editar amostras, reagentes, freezers e ambientes; ver o histórico |
| Administrador | Tudo acima, mais aprovar, recusar, bloquear e tornar administrador |

O histórico (tabela `audit_log`) é gravado pelo próprio banco, então não dá para apagar nem falsificar pelo app.
Ele guarda quem fez, quando, o que era antes e o que ficou depois. No app, o botão com o relógio
mostra o histórico de cada amostra, reagente, caixa ou equipamento, e o menu do usuário tem a **Atividade recente** com filtro de remoções.

## Instalar como aplicativo

No celular (Chrome ou Safari): abra o endereço e use **Adicionar à tela inicial**.
No computador (Chrome ou Edge): ícone de instalar na barra de endereço.

## Mudar a lista de orientadores

Edite `orientadores` em `config.js`.
