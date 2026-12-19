import { readFile } from 'node:fs/promises';

const registry = 'https://registry.npmjs.org';
const libraries = ['api', 'auth', 'monitoring', 'ui'];
const stableVersion = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;

async function manifest(path) {
  return JSON.parse(await readFile(new URL(path, import.meta.url), 'utf8'));
}

function isOlder(version, latest) {
  const parts = version.split('.').map(BigInt);
  const latestParts = latest.split('.').map(BigInt);
  const difference = parts.findIndex((part, index) => part !== latestParts[index]);
  return difference !== -1 && parts[difference] < latestParts[difference];
}

const { version } = await manifest('../package.json');
if (typeof version !== 'string' || !stableVersion.test(version)) {
  throw new Error('The workspace release version must be a stable SemVer version.');
}

const packages = [];
for (const library of libraries) {
  const name = `@wernyx/${library}`;
  const source = await manifest(`../projects/${library}/package.json`);
  if (source.name !== name || source.version !== version) {
    throw new Error(`projects/${library}/package.json must declare ${name}@${version}.`);
  }

  const response = await fetch(`${registry}/${encodeURIComponent(name)}`, {
    headers: { Accept: 'application/vnd.npm.install-v1+json', 'Cache-Control': 'no-cache' },
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) {
    throw new Error(`Could not read ${name} from npm (HTTP ${response.status}).`);
  }
  const metadata = await response.json();
  if (Object.hasOwn(metadata.versions, version)) {
    continue;
  }

  const latest = metadata['dist-tags']?.latest;
  if (typeof latest !== 'string' || !stableVersion.test(latest) || !isOlder(latest, version)) {
    throw new Error(`Cannot publish ${name}@${version} over npm latest (${latest}).`);
  }
  packages.push(library);
}

console.log(`version=${version}`);
console.log(`packages=${packages.join(' ')}`);
