# harness-kit

**Seu agente mantém o que vocês combinaram, de uma sessão para a outra.**

O `harness-kit` prepara os arquivos em volta do seu agente de IA: um `AGENTS.md` curto com seus comandos e regras reais, um `PROGRESS.md` de passagem de turno, skills e prompts opcionais e um `check` que pega configuração quebrada. Zero dependências. Funciona com Claude Code, Antigravity, Codex, Cursor, Copilot e qualquer ferramenta que leia `AGENTS.md`.

**O que medimos** (um projeto sintético, 3 sessões seguidas, testes escondidos; amostra pequena, leia como indício): sem o kit, o agente fez a tarefa combinada no fim da sessão 1 em 0 de 6 execuções do Claude e seguiu a regra do CHANGELOG em 1 de 6. Só com `AGENTS.md`, os dois foram 6 de 6. No Antigravity o padrão foi igual (0/3 contra 3/3). A correção do código foi idêntica em todos os grupos. As skills não acrescentaram nada mensurável: o Claude leu uma em seis execuções. O valor está no arquivo de regras e na passagem de turno, não na quantidade de skills. Codex, Cursor e DeepSeek não foram testados.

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
.gemini/skills/<nome>/SKILL.md as mesmas skills para o Gemini CLI (legado)
.agents/skills/<nome>/SKILL.md as mesmas skills para o Antigravity
```

## As 5 peças

1. **Guia fixo:** `AGENTS.md` curto.
2. **Contexto certo:** só o que importa, carregado na hora.
3. **Definição de pronto:** testes, lint e typecheck antes de dizer "terminei" (`verify-before-done`).
4. **Ciclo:** planejar, executar, verificar e corrigir, com limite de tentativas (`plan-first`, `debug-systematically`).
5. **Memória fora do chat:** `PROGRESS.md` e a skill `progress-log`.

## Skills e prompts

São 42 skills em 11 categorias e 32 prompts. `npx @cybercris/harness-kit list` mostra tudo. O `init` instala as quatro principais; com `add` você escolhe skills soltas ou uma categoria inteira:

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
| `git` | `commit-and-pr`, `resolve-merge-conflict`, `git-recovery`, `release-notes` |
| `architecture` | `write-adr`, `api-design`, `database-migration`, `sql-review`, `observability` |
| `frontend` | `react-ts-conventions`, `accessibility-audit`, `frontend-performance`, `css-layout-debug` |
| `backend` | `node-backend-conventions`, `python-conventions` |
| `devops` | `ci-pipeline`, `dockerfile-hardening` |
| `ai` | `prompt-engineering`, `llm-evals`, `mcp-server` |
| `docs` | `always-make-beautiful-readme` |
| `product` | `market-truth-check` |

Prompts: `new-feature`, `split-task`, `api-endpoint`, `db-migration`, `write-adr`, `explain-codebase`, `fix-bug`, `flaky-test`, `performance`, `refactor`, `remove-dead-code`, `tighten-types`, `upgrade-deps`, `write-tests`, `review`, `security-audit`, `accessibility-audit`, `dependency-audit`, `pr-description`, `release-notes`, `write-readme`, `add-observability`, `incident-postmortem`, `mcp-tool`, `llm-eval-set`, `rule-from-mistake`, `session-handoff`, `stress-test-plan`, `decision-matrix`, `interview-me`, `learn-topic`, `tighten-text`.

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

Nenhuma regra de empresa, nenhum segredo, nenhuma telemetria, nenhuma chamada de rede.

## Contribuindo

Veja o [CONTRIBUTING.md](CONTRIBUTING.md). Uma skill que resolveu um erro que o seu agente repetia é o melhor pull request.

## Autor

Feito por [Cristiano Soares](https://www.linkedin.com/in/cybercris/). Se ajudou, uma estrela ajuda outros devs a encontrar.

## Licença

MIT

## Novo na 0.4.2

- `check` avisa quando `CLAUDE.md` ou `GEMINI.md` têm 5 ou mais linhas próprias ao lado do `@AGENTS.md`: Codex, Cursor e Antigravity não leem esses arquivos.
- `init --tools antigravity` instala as skills em `.agents/skills`, a única pasta que o Antigravity lê.
- `check --run` roda os comandos Test, Lint e Typecheck do `AGENTS.md` (sem shell, limite de 2 minutos) e diz se passou, se a suíte está vermelha ou se não deu para iniciar. Comandos com `&&`, `;` ou pipe são pulados; no Windows, `pnpm`, `yarn`, `mvn` e `gradle` também.
