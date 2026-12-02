# Folio — Leitor de Links

PWA pessoal para salvar links, organizar com tags e ler artigos em uma visualização limpa. O Firestore guarda somente metadados; o artigo é extraído sob demanda pelo Cloudflare Worker e não é persistido.

## Desenvolvimento local

1. Instale Node.js 24.12+ e execute `npm install`.
2. Crie um projeto Firebase e um app Web. Em Authentication, habilite **Email/senha** e **Google**; crie o banco Firestore.
3. Copie `.env.example` para `.env.local` e preencha as variáveis `VITE_FIREBASE_*` com a configuração do app Web.
4. Crie sua conta pelo app e copie seu UID no Firebase Console → Authentication → Users. Substitua `SUBSTITUA_PELO_UID_DO_PROPRIETARIO` em `firestore.rules` e publique as regras no Firebase Console.
5. Em `worker/wrangler.toml`, substitua `FIREBASE_PROJECT_ID` pelo ID do projeto Firebase, `ALLOWED_USER_UID` pelo UID proprietário e adicione a origem local em `ALLOWED_ORIGINS` (por padrão, `http://localhost:5173`).
6. Em terminais separados, execute `npm run worker:dev` e `npm run dev`. O Worker local usa `http://localhost:8787`, já configurado em `.env.example`.

O app começa na tela de configuração quando as variáveis Firebase estão ausentes. Não coloque credenciais privadas em variáveis `VITE_*`; a configuração Web do Firebase é pública e protegida pelas regras do Firestore.

## Configuração e publicação

- **Firebase:** habilite os provedores de login, crie o Firestore e publique `firestore.rules` depois de substituir o UID proprietário. Somente essa conta pode acessar a biblioteca.
- **Worker:** configure `FIREBASE_PROJECT_ID`, `ALLOWED_USER_UID` e `ALLOWED_ORIGINS` em `worker/wrangler.toml`; substitua `https://seu-dominio.pages.dev` pela origem final do app. Publique com `npm run worker:deploy`.
- **Pages:** configure Node.js 24.12, as variáveis `VITE_FIREBASE_*` e `VITE_WORKER_URL` no ambiente de build do Cloudflare Pages. Use `npm run build` como comando de build e `dist` como diretório de saída. `public/_redirects` fornece o fallback da SPA.
- Para desenvolvimento, ajuste `VITE_WORKER_URL` em `.env.local` se a porta local do Wrangler for diferente.

## O que está implementado

- Login e cadastro por email/senha ou Google.
- Biblioteca sincronizada no Firestore com busca, filtros por status/tag, favoritos e arquivamento.
- Salvamento de links com busca de título sob demanda pelo Worker e edição manual.
- Extração com Readability no Worker, limite de 10 segundos e 5 MB, validação de protocolo/porta, bloqueio de endereços locais/literais privados, validação de cada redirecionamento e saída estritamente pública no Cloudflare.
- Modo leitura com HTML sanitizado no navegador, temas papel/sépia/escuro, ajuste de fonte, ação para marcar como lido e link para abrir o original.
- Exportação JSON e Markdown dos metadados salvos.
- PWA instalável que pré-armazena somente o App Shell; rotas `/extract` e `/metadata` usam rede e `no-store`.

A extração pode falhar em sites que bloqueiam o Worker ou não expõem um corpo legível. Nesses casos, o leitor oferece o link original. A extensão de navegador está fora deste MVP.
