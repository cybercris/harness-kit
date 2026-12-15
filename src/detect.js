import fs from 'node:fs';
import path from 'node:path';

const exists = (cwd, f) => fs.existsSync(path.join(cwd, f));

function detectPackageManager(cwd) {
  if (exists(cwd, 'pnpm-lock.yaml')) return 'pnpm';
  if (exists(cwd, 'yarn.lock')) return 'yarn';
  if (exists(cwd, 'bun.lockb') || exists(cwd, 'bun.lock')) return 'bun';
  return 'npm';
}

/** Looks at the project and returns the commands the agent must run before saying "done". */
export function detectStack(cwd) {
  if (exists(cwd, 'package.json')) {
    let pkg = {};
    try {
      pkg = JSON.parse(fs.readFileSync(path.join(cwd, 'package.json'), 'utf8'));
    } catch {
      /* invalid package.json: fall back to defaults */
    }
    const pm = detectPackageManager(cwd);
    // "bun build" and "bun test" are Bun's own tools, not the package scripts.
    const run = (s) => (pm === 'npm' || pm === 'bun' ? `${pm} run ${s}` : `${pm} ${s}`);
    const scripts = pkg.scripts || {};
    const deps = { ...pkg.dependencies, ...pkg.devDependencies };
    const stack = ['Node.js'];
    if (deps.typescript) stack.push('TypeScript');
    if (deps.react) stack.push('React');
    if (deps.next) stack.push('Next.js');
    if (deps.vue) stack.push('Vue');
    if (deps['@angular/core']) stack.push('Angular');
    return {
      stack: stack.join(' + '),
      // "npm init" writes a test script that always fails: that is no test command.
      test: scripts.test && !scripts.test.includes('no test specified') ? (pm === 'bun' ? run('test') : `${pm} test`) : null,
      lint: scripts.lint ? run('lint') : null,
      typecheck: scripts.typecheck ? run('typecheck') : deps.typescript ? 'npx tsc --noEmit' : null,
      build: scripts.build ? run('build') : null,
    };
  }
  if (exists(cwd, 'pyproject.toml') || exists(cwd, 'requirements.txt')) {
    return { stack: 'Python', test: 'pytest', lint: 'ruff check .', typecheck: null, build: null };
  }
  if (exists(cwd, 'go.mod')) {
    return { stack: 'Go', test: 'go test ./...', lint: 'go vet ./...', typecheck: null, build: 'go build ./...' };
  }
  if (exists(cwd, 'Cargo.toml')) {
    return { stack: 'Rust', test: 'cargo test', lint: 'cargo clippy', typecheck: null, build: 'cargo build' };
  }
  if (exists(cwd, 'pom.xml')) {
    return { stack: 'Java (Maven)', test: 'mvn test', lint: null, typecheck: null, build: 'mvn -q package' };
  }
  if (exists(cwd, 'build.gradle') || exists(cwd, 'build.gradle.kts')) {
    return { stack: 'Java/Kotlin (Gradle)', test: './gradlew test', lint: null, typecheck: null, build: './gradlew build' };
  }
  if (fs.readdirSync(cwd).some((f) => f.endsWith('.csproj') || f.endsWith('.sln'))) {
    return { stack: 'C# (.NET)', test: 'dotnet test', lint: null, typecheck: null, build: 'dotnet build' };
  }
  return { stack: null, test: null, lint: null, typecheck: null, build: null };
}
