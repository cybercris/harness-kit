# harness-kit

**Mesmo modelo, resultado bem diferente. A diferença está no harness.**

O `harness-kit` dá ao seu agente de IA o que fica em volta do modelo e decide se ele entrega código que funciona: um arquivo de regras curto, skills reutilizáveis, prompts prontos e um script que confere a configuração. Zero dependências. Funciona com Claude Code, Gemini CLI, Codex e qualquer ferramenta que leia `AGENTS.md`.

> Agente = modelo + harness. O modelo é o Claude, GPT, Gemini ou DeepSeek. O harness é tudo em volta: instruções, contexto, ferramentas, regras, memória e a checagem do resultado.

```bash
cd seu-projeto
npx harness-kit init
npx harness-kit check
```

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

`npx harness-kit list` mostra tudo. Instale as quatro principais com `init` ou escolha mais com `add`:

```bash
npx harness-kit init --skills all
npx harness-kit add security-check write-tests
npx harness-kit prompt fix-bug
```

Skills: `plan-first`, `verify-before-done`, `rule-from-mistake`, `progress-log`, `debug-systematically`, `write-tests`, `safe-refactor`, `code-review`, `commit-and-pr`, `security-check`, `react-ts-conventions`.

## Como o harness melhora

1. O agente erra.
2. Você roda a skill `rule-from-mistake`.
3. Uma linha nova entra no `AGENTS.md`.
4. O erro não volta.

Mantenha o `AGENTS.md` com menos de 100 linhas. Quando crescer, mova um assunto para uma skill.

## Não incluído de propósito

Nenhuma regra de empresa, nenhum segredo, nenhuma telemetria, nenhuma chamada de rede.

## Contribuindo

Veja o [CONTRIBUTING.md](CONTRIBUTING.md). Uma skill que resolveu um erro que o seu agente repetia é o melhor pull request.

## Autor

Feito por [Cristiano Soares](https://www.linkedin.com/in/cybercris/). Se ajudou, uma estrela ajuda outros devs a encontrar.

## Licença

MIT
