import fs from 'node:fs';
import path from 'node:path';
import { stripBom } from './fsutil.js';

const exists = (cwd, f) => fs.existsSync(path.join(cwd, f));

const LOCKFILES = [
  ['pnpm-lock.yaml', 'pnpm'],
  ['yarn.lock', 'yarn'],
  ['bun.lockb', 'bun'],
  ['bun.lock', 'bun'],
  ['package-lock.json', 'npm'],
];

/** "packageManager" wins; then a lockfile here or in the workspace root above, never past the repository. */
function detectPackageManager(cwd, pkg) {
  const declared = /^(npm|pnpm|yarn|bun)@/.exec(typeof pkg.packageManager === 'string' ? pkg.packageManager : '')?.[1];
  if (declared) return declared;
  let dir = path.resolve(cwd);
  for (let up = 0; up < 5; up++) {
    // A lockfile above counts only in a workspace root or the repository root, not a stray leftover.
    const isRoot = up === 0 || exists(dir, '.git') || exists(dir, 'pnpm-workspace.yaml') || Boolean(readPackage(dir)?.workspaces);
    const found = isRoot && LOCKFILES.find(([file]) => exists(dir, file));
    if (found) return found[1];
    const parent = path.dirname(dir);
    if (exists(dir, '.git') || parent === dir) break;
    dir = parent;
  }
  return 'npm';
}

/** The parsed package.json, or null when it is not a JSON object. */
function readPackage(cwd) {
  try {
    const pkg = JSON.parse(stripBom(fs.readFileSync(path.join(cwd, 'package.json'), 'utf8')));
    return pkg && typeof pkg === 'object' && !Array.isArray(pkg) ? pkg : null;
  } catch {
    return null;
  }
}

const NONE = { stack: null, test: null, lint: null, typecheck: null, build: null };

function detectNode(cwd, pkg) {
  const pm = detectPackageManager(cwd, pkg);
  // "bun build" and "bun test" are Bun's own tools, not the package scripts.
  const run = (s) => (pm === 'npm' || pm === 'bun' ? `${pm} run ${s}` : `${pm} ${s}`);
  const script = (name) => (typeof pkg.scripts?.[name] === 'string' ? pkg.scripts[name] : '');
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
    test: script('test') && !script('test').includes('no test specified') ? (pm === 'bun' ? run('test') : `${pm} test`) : null,
    lint: script('lint') ? run('lint') : null,
    typecheck: script('typecheck') ? run('typecheck') : deps.typescript ? 'npx tsc --noEmit' : null,
    build: script('build') ? run('build') : null,
  };
}

/** Looks at the project and returns the commands the agent must run before saying "done". */
export function detectStack(cwd) {
  if (!exists(cwd, 'package.json')) return detectOther(cwd) ?? { ...NONE };
  const pkg = readPackage(cwd);
  if (!pkg) return { ...NONE, unreadable: true };
  const node = detectNode(cwd, pkg);
  // A package.json used only for tooling (husky, prettier) must not hide the real language.
  const bare = !node.test && !node.lint && !node.build && !node.typecheck;
  return (bare && detectOther(cwd)) || node;
}

function detectOther(cwd) {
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
  if (['build.gradle', 'build.gradle.kts', 'settings.gradle', 'settings.gradle.kts'].some((f) => exists(cwd, f))) {
    const gradle = exists(cwd, 'gradlew') ? './gradlew' : 'gradle';
    return { stack: 'Java/Kotlin (Gradle)', test: `${gradle} test`, lint: null, typecheck: null, build: `${gradle} build` };
  }
  if (fs.readdirSync(cwd).some((f) => f.endsWith('.csproj') || f.endsWith('.sln'))) {
    return { stack: 'C# (.NET)', test: 'dotnet test', lint: null, typecheck: null, build: 'dotnet build' };
  }
  return null;
}
