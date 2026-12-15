# harness-kit

**Mesmo modelo, resultado bem diferente. A diferença está no harness.**

O `harness-kit` dá ao seu agente de IA o que fica em volta do modelo e decide se ele entrega código que funciona: um arquivo de regras curto, skills reutilizáveis, prompts prontos e um script que confere a configuração. Zero dependências. Funciona com Claude Code, Gemini CLI, Codex e qualquer ferramenta que leia `AGENTS.md`.

> Agente = modelo + harness. O modelo é o Claude, GPT, Gemini ou DeepSeek. O harness é tudo em volta: instruções, contexto, ferramentas, regras, memória e a checagem do resultado.

```bash
cd seu-projeto
npx @cybercris/harness-kit init
npx @cybercris/harness-kit check
```

Precisa de Node 18+. Publicado no npm como [`@cybercris/harness-kit`](https://www.npmjs.com/package/@cybercris/harness-kit).

Ele lê o `package.json` (ou `pyproject.toml`, `go.mod`, `Cargo.toml`, Maven, Gradle, .NET) e preenche os comandos reais de teste, lint e build.

## O que você recebe

```
AGENTS.md                      regras + comandos + definição de pronto
CLAUDE.md, GEMINI.md           uma linha cada: @AGENTS.md
PROGRESS.md                    log para a próxima sessão continuar de onde parou
.claude/skills/<nome>/SKILL.md skills para o Claude Code
.gemini/skills/<nome>/SKILL.md as mesmas skills para o Gemini CLI
```

## As 5 peças

1. **Guia fixo:** `AGENTS.md` curto.
2. **Contexto certo:** só o que importa, carregado na hora.
3. **Definição de pronto:** testes, lint e typecheck antes de dizer "terminei" (`verify-before-done`).
4. **Ciclo:** planejar, executar, verificar e corrigir, com limite de tentativas (`plan-first`, `debug-systematically`).
5. **Memória fora do chat:** `PROGRESS.md` e a skill `progress-log`.

## Skills e prompts

São 43 skills em 11 categorias e 32 prompts. `npx @cybercris/harness-kit list` mostra tudo. O `init` instala as quatro principais; com `add` você escolhe skills soltas ou uma categoria inteira:

```bash
npx @cybercris/harness-kit add security-check write-tests   # skills soltas
npx @cybercris/harness-kit add frontend security            # categorias inteiras
npx @cybercris/harness-kit init --skills all                # tudo
npx @cybercris/harness-kit prompt fix-bug
```

| Categoria | Skills |
|---|---|
| `workflow` | `plan-first`, `verify-before-done`, `rule-from-mistake`, `progress-log`, `task-breakdown`, `context-budget`, `docs-sync` |
| `quality` | `debug-systematically`, `write-tests`, `characterization-tests`, `flaky-test-hunter`, `e2e-tests`, `safe-refactor`, `code-review`, `performance-profile`, `error-handling` |
| `security` | `security-check`, `secrets-hygiene`, `dependency-audit`, `llm-app-guardrails` |
| `git` | `commit-and-pr`, `resolve-merge-conflict`, `git-recovery`, `release-notes`, `protect-main` |
| `architecture` | `write-adr`, `api-design`, `database-migration`, `sql-review`, `observability` |
| `frontend` | `react-ts-conventions`, `accessibility-audit`, `frontend-performance`, `css-layout-debug` |
| `backend` | `node-backend-conventions`, `python-conventions` |
| `devops` | `ci-pipeline`, `dockerfile-hardening` |
| `ai` | `prompt-engineering`, `llm-evals`, `mcp-server` |
| `docs` | `always-make-beautiful-readme` |
| `product` | `market-truth-check` |

Prompts: `new-feature`, `split-task`, `api-endpoint`, `db-migration`, `write-adr`, `explain-codebase`, `fix-bug`, `flaky-test`, `performance`, `refactor`, `remove-dead-code`, `tighten-types`, `upgrade-deps`, `write-tests`, `review`, `security-audit`, `accessibility-audit`, `dependency-audit`, `pr-description`, `release-notes`, `write-readme`, `add-observability`, `incident-postmortem`, `mcp-tool`, `llm-eval-set`, `rule-from-mistake`, `session-handoff`, `stress-test-plan`, `decision-matrix`, `interview-me`, `learn-topic`, `tighten-text`.

## Perfis de projeto

O `init --profile` também gera a automação do GitHub e os quality gates. Cada perfil inclui o anterior.

```bash
npx @cybercris/harness-kit init --profile node-ts --coverage 75
```

| Perfil | Adiciona |
|---|---|
| `base` | CodeQL na linguagem detectada (ou nos próprios workflows), Dependabot para GitHub Actions e para o seu ecossistema, templates de PR e issue, linhas de segredos no `.gitignore`. |
| `node-ts` | Typecheck, lint, build e testes em Ubuntu e Windows com Node 22 e 24, guardião de dependências (npm: lockfile e `npm audit`) e, com `--coverage`, um gate de cobertura de linhas sem dependências. |
| `web-app` | Guardião de segurança (segredos, `.env` versionado, container como root, `eval`, `shell: true`), checklist de autenticação e SSRF, Dockerfile não-root para servidor Node simples. |
| `llm-app` | `lib/llm-guard.mjs` (tags para texto não confiável, timeout no fetch, log de custo) e checklist de guardrails. |

- Arquivos que já existem são mantidos. O `.gitignore` só ganha linhas.
- O `init` mostra os nomes dos jobs a exigir, que são estáveis: `Quality gate` e `CodeQL Analyze (<linguagem>)`. Exija-os com `protect --checks` depois que rodarem uma vez.
- O `check` avisa quando falta uma peça do perfil.
- Perfis Node precisam de `package.json`. CodeQL em repo privado exige GitHub Advanced Security.
- Chave pública por desenho: liste o arquivo no `.guardianignore`.

## Proteger a main

Um repo novo começa com a `main` desprotegida. Este comando aplica dois rulesets para quem desenvolve sozinho: `Protect main history` (sem apagar a branch nem force push, para todos, inclusive o admin) e `Protect main (solo dev)` (PR com 0 aprovações, que o admin pode pular). Eles evitam acidentes; quem tem token de admin ainda pode removê-los.

```bash
npx @cybercris/harness-kit protect --dry-run        # só mostra o ruleset
npx @cybercris/harness-kit protect                  # aplica no repo do origin
npx @cybercris/harness-kit protect owner/repo --checks "test,build"
```

Precisa do [GitHub CLI](https://cli.github.com) logado como admin do repo. Status checks só entram quando você passa os nomes exatos dos jobs; rodar de novo sem `--checks` mantém os que já existem. Em repo privado no plano grátis o GitHub não permite rulesets. O `init` oferece esse passo quando o `origin` está no GitHub, com "não" como padrão.

## Como o harness melhora

1. O agente erra.
2. Você roda a skill `rule-from-mistake`.
3. Uma linha nova entra no `AGENTS.md`.
4. O erro não volta.

Mantenha o `AGENTS.md` com menos de 100 linhas. Quando crescer, mova um assunto para uma skill.

## Complementos recomendados

Fora do kit, só linkados de propósito.

- [i-have-adhd](https://github.com/ayghri/i-have-adhd), de Ayoub G. (MIT): um estilo de resposta pessoal, com a ação primeiro e passos numerados. Ele trata de como você lê, não de regra de projeto, então não vem no kit. Instale só para você: `claude plugin marketplace add ayghri/i-have-adhd` e depois `claude plugin install i-have-adhd@i-have-adhd`.

## Skills externas

[docs/external-skills.md](docs/external-skills.md) lista skills de terceiros que auditamos: licença, commit fixado e se adicionam hooks ou telemetria. Elas são referenciadas, não copiadas para o kit.

## Não incluído de propósito

Nenhuma regra de empresa, nenhum segredo, nenhuma telemetria. As únicas chamadas de rede vão para o GitHub pelo seu próprio `gh`: o `protect` e o aviso de ruleset do `check` quando o `origin` está no github.com.

## Contribuindo

Veja o [CONTRIBUTING.md](CONTRIBUTING.md). Uma skill que resolveu um erro que o seu agente repetia é o melhor pull request.

## Autor

Feito por [Cristiano Soares](https://www.linkedin.com/in/cybercris/). Se ajudou, uma estrela ajuda outros devs a encontrar.

## Licença

MIT
