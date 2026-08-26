# Titaskib Next

Versão em **Next.js** do [Titaskib](https://github.com/sienekib20/titaskib) (PHP + SQLite),
pensada para correr na **Vercel sem base de dados nenhuma**.

## Como guarda os dados

Tudo — utilizadores, tarefas, histórico e os ficheiros de evidência — vive no
**IndexedDB do browser** de quem usa a aplicação. Não há servidor de base de dados,
não há Postgres, não há KV: a Vercel serve apenas ficheiros estáticos e uma função
para enviar o convite por email.

**O que isto implica, sem rodeios:**

| | |
|---|---|
| ✅ | Deploy imediato, custo zero, funciona offline depois de carregar |
| ✅ | Nenhum dado sai do computador do utilizador |
| ⚠️ | Os dados são **por browser**: outro computador (ou outro perfil do Chrome) começa vazio |
| ⚠️ | Limpar os dados do site apaga tudo — use **Perfil → Exportar cópia** |

Para várias pessoas partilharem o mesmo quadro é preciso uma base de dados real.
O ponto de troca está isolado em `src/lib/db.ts`: trocando essas funções por chamadas
a uma API (Postgres, Turso, Supabase…) o resto da aplicação não muda.

## Arranque

```bash
npm install
npm run dev      # http://localhost:3000
```

Primeiro acesso: **admin / admin123** — é pedida logo uma palavra-passe nova.

## Deploy na Vercel

```bash
vercel --prod
```

Variáveis de ambiente (opcionais, só para os convites por email):

| Variável | Descrição |
|---|---|
| `BREVO_API_KEY` | **Via recomendada.** Chave da [Brevo](https://app.brevo.com/settings/keys/api); com o remetente verificado entrega a qualquer destinatário, sem DNS nem domínio próprio |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASS` | Alternativa. Envia por SMTP normal (Gmail, Brevo, Zoho, o servidor da empresa) e entrega a **qualquer** destinatário, sem precisar de domínio próprio. Porta 465 = TLS directo; 587 = STARTTLS |
| `RESEND_API_KEY` | Alternativa. Sem domínio verificado, a Resend só entrega no email do titular da conta |
| `MAIL_FROM` | Remetente (ex.: `Titaskib <tarefas@exemplo.ao>`) |
| `APP_URL` | Opcional — fixa o endereço usado no link do convite |

Sem nenhuma das vias configurada, a aplicação mostra um aviso com um botão que copia
o link do convite e a palavra-passe temporária, para entregar à mão.

## Funcionalidades

- **Autenticação local** com PBKDF2-SHA256 (Web Crypto) e troca obrigatória de
  palavra-passe no primeiro acesso.
- **Quatro perfis de acesso**:

  | Perfil | Vê | Edita | Avalia | Exporta | Administra |
  |---|---|---|---|---|---|
  | Administrador | tudo | tudo | ✅ | ✅ | utilizadores, métricas, importação |
  | Chefe de Departamento | equipa | só as suas | ✅ | ❌ | — |
  | Tester | equipa | só as suas | ✅ | ❌ | — |
  | Colaborador | só as suas | só as suas | ❌ | ❌ | — |
- **Uma vista, duas visões**: Quadro Kanban e Tabela, com filtros (pesquisa, mês,
  colaborador, estado, avaliação, intervalos de prazo e de registo, só atrasadas)
  e paginação com linhas por página.
- **Data de início + prazo** por tarefa, com validação de coerência.
- **Descrição em mini-editor** (negrito, itálico, sublinhado, listas, ligações),
  com HTML sanitizado por allowlist antes de ser guardado.
- **Evidências** em link, texto ou ficheiro (imagens, PDF, documentos até 20 MB),
  guardadas como Blob no IndexedDB, com miniatura e remoção.
- **Histórico** de alterações de estado e edições por tarefa.
- **Avaliação (nota 0–20 + parecer)** por administrador, chefe de departamento ou tester,
  registada no histórico com o nome e o perfil de quem avaliou.
- **Relatórios XLSX e CSV** gerados no browser (escritor OOXML+ZIP próprio, sem dependências).
- **Importação CSV** e **cópia de segurança JSON** completa (inclui os ficheiros).
- **Convites por email** via Resend, com link que abre a app já no ecrã de aceitação.

## Estrutura

```
src/lib/      db (IndexedDB) · crypto · store (contexto React) · xlsx · zip · csv · sanitize
src/components/  LoginScreen · FirstPassword · AppShell · TasksView · TaskPanel · …
src/app/api/invite  única rota de servidor: encaminha o convite para a Resend
```
