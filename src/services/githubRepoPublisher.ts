import { HOSPITAL_LOGO_PATH } from '../components/HospitalLogo';
import { projectSourceLoaders } from './sourceManifest';
import sourceManifestRaw from './sourceManifest.ts?raw';

export interface PublishToGitHubParams {
  token: string;
  repoInput: string;
  branch?: string;
  commitMessage?: string;
  configureForPages: boolean;
  includeWorkflow: boolean;
  onProgress?: (message: string) => void;
}

export interface PublishToGitHubResult {
  owner: string;
  repo: string;
  branch: string;
  commitSha: string;
  commitUrl: string;
  repoUrl: string;
  pagesUrl: string;
  fileCount: number;
  workflowSkippedDueToScope: boolean;
  pagesWorkflowConfigured: boolean;
}

interface TreeFileEntry {
  path: string;
  mode: '100644';
  type: 'blob';
  content: string;
}

export function parseRepoSlug(
  input: string
): { owner: string; repo: string } | null {
  let cleaned = String(input || '')
    .replace(/[\s\u200B-\u200D\uFEFF]/g, '')
    .trim();
  if (!cleaned) return null;

  cleaned = cleaned
    .replace(/^https?:\/\/(www\.)?github\.com\//i, '')
    .replace(/^github\.com\//i, '')
    .replace(/\.git$/i, '')
    .replace(/^\/+|\/+$/g, '');

  const parts = cleaned.split('/').filter(Boolean);
  if (parts.length < 2) return null;

  const owner = parts[0];
  const repo = parts[1];
  if (!/^[a-zA-Z0-9_.-]+$/.test(owner) || !/^[a-zA-Z0-9_.-]+$/.test(repo)) {
    return null;
  }
  return { owner, repo };
}

function patchViteConfigForPages(rawConfig: string, repoName: string): string {
  const basePath = repoName.toLowerCase().endsWith('.github.io')
    ? '/'
    : `/${repoName}/`;

  let next = rawConfig.replace(/__dirname/g, 'import.meta.dirname');

  if (/base\s*:/m.test(next)) {
    next = next.replace(/base\s*:\s*['"`][^'"`]*['"`]/, `base: '${basePath}'`);
  } else {
    next = next.replace(/return\s*\{/, `return {\n    base: '${basePath}',`);
  }

  return next;
}

function cleanPackageJsonForStaticDeploy(rawPkg: string, repoName: string): string {
  try {
    const pkg = JSON.parse(rawPkg);
    pkg.name = repoName.toLowerCase().replace(/[^a-z0-9-_]/g, '-') || 'hospital-complaints';

    const unusedDeps = ['@google/genai', 'express', 'dotenv', 'motion'];
    if (pkg.dependencies && typeof pkg.dependencies === 'object') {
      for (const dep of unusedDeps) {
        delete pkg.dependencies[dep];
      }
    }

    const unusedDevDeps = ['@types/express', 'tsx', 'esbuild', 'autoprefixer'];
    if (pkg.devDependencies && typeof pkg.devDependencies === 'object') {
      for (const dep of unusedDevDeps) {
        delete pkg.devDependencies[dep];
      }
    }

    if (pkg.scripts && typeof pkg.scripts === 'object') {
      pkg.scripts.dev = 'vite';
      pkg.scripts.clean = 'rm -rf dist';
    }

    return `${JSON.stringify(pkg, null, 2)}\n`;
  } catch {
    return rawPkg;
  }
}

function buildGitHubPagesWorkflow(branch: string): string {
  return `name: Deploy to GitHub Pages

on:
  push:
    branches: ["${branch}"]
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: "pages"
  cancel-in-progress: false

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout
        uses: actions/checkout@v7
      - name: Setup Node
        uses: actions/setup-node@v7
        with:
          node-version: 24
      - name: Install dependencies
        run: npm install --no-audit --no-fund
      - name: Build
        run: npm run build
      - name: Setup Pages
        uses: actions/configure-pages@v6
      - name: Upload artifact
        uses: actions/upload-pages-artifact@v5
        with:
          path: './dist'

  deploy:
    environment:
      name: github-pages
      url: \${{ steps.deployment.outputs.page_url }}
    runs-on: ubuntu-latest
    needs: build
    steps:
      - name: Deploy to GitHub Pages
        id: deployment
        uses: actions/deploy-pages@v5
`;
}

const DEFAULT_GITIGNORE = `node_modules/
dist/
.env
.env.local
.DS_Store
`;

async function githubFetch(
  url: string,
  token: string,
  options: RequestInit = {}
): Promise<Response> {
  return fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
}

async function readErrorMessage(res: Response): Promise<string> {
  try {
    const data = await res.json();
    if (data && typeof data.message === 'string') {
      return data.message;
    }
  } catch {
    // ignore JSON parse failure
  }
  return `HTTP ${res.status}`;
}

export async function publishProjectToGitHub(
  params: PublishToGitHubParams
): Promise<PublishToGitHubResult> {
  const {
    token,
    repoInput,
    commitMessage,
    configureForPages,
    includeWorkflow,
    onProgress,
  } = params;

  const cleanToken = String(token || '')
    .replace(/[\s\u200B-\u200D\uFEFF]/g, '')
    .trim();
  if (!cleanToken) {
    throw new Error('لطفاً توکن گیت‌هاب (با دسترسی repo) را وارد کنید.');
  }

  const parsed = parseRepoSlug(repoInput);
  if (!parsed) {
    throw new Error(
      'فرمت ریپازیتوری معتبر نیست. مثال صحیح: baraary/scm'
    );
  }

  const { owner, repo } = parsed;
  const apiBase = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;

  // 1. Check repository existence & permissions
  onProgress?.('بررسی اتصال به ریپازیتوری گیت‌هاب...');
  const repoRes = await githubFetch(apiBase, cleanToken);
  if (repoRes.status === 401) {
    throw new Error('توکن گیت‌هاب نامعتبر یا منقضی شده است.');
  }
  if (repoRes.status === 404) {
    throw new Error(
      `ریپازیتوری ${owner}/${repo} پیدا نشد یا توکن شما دسترسی repo به آن ندارد.`
    );
  }
  if (repoRes.status === 403) {
    throw new Error(
      'دسترسی رد شد. مطمئن شوید توکن شما دسترسی repo (یا Contents: Read & write) را دارد.'
    );
  }
  if (!repoRes.ok) {
    const msg = await readErrorMessage(repoRes);
    throw new Error(`خطا در بررسی ریپازیتوری: ${msg}`);
  }

  const repoInfo = await repoRes.json();
  if (repoInfo.permissions && repoInfo.permissions.push === false) {
    throw new Error(
      'توکن واردشده فقط دسترسی خواندن دارد. برای انتقال کد، توکن باید مجوز نوشتن (repo) داشته باشد.'
    );
  }

  const targetBranch =
    (params.branch || '').trim() || repoInfo.default_branch || 'main';
  if (!/^[a-zA-Z0-9_./-]+$/.test(targetBranch)) {
    throw new Error('نام شاخه (Branch) معتبر نیست.');
  }

  // 2. Gather all source files + SVG logo
  onProgress?.('در حال جمع‌آوری فایل‌های پروژه...');
  const entryMap = new Map<string, TreeFileEntry>();
  const loaderEntries = Object.entries(projectSourceLoaders);

  for (const [rawPath, loader] of loaderEntries) {
    const normalizedPath = rawPath.replace(/^\/+/, '');
    let content = await loader();

    if (normalizedPath === 'vite.config.ts' && configureForPages) {
      content = patchViteConfigForPages(content, repo);
    } else if (normalizedPath === 'package.json') {
      content = cleanPackageJsonForStaticDeploy(content, repo);
    }

    entryMap.set(normalizedPath, {
      path: normalizedPath,
      mode: '100644',
      type: 'blob',
      content,
    });
  }

  // Explicitly add sourceManifest.ts since Vite excludes a glob caller from its own glob
  entryMap.set('src/services/sourceManifest.ts', {
    path: 'src/services/sourceManifest.ts',
    mode: '100644',
    type: 'blob',
    content: sourceManifestRaw,
  });

  // Fetch hospital SVG logo from public assets
  try {
    const logoRes = await fetch(HOSPITAL_LOGO_PATH);
    if (logoRes.ok) {
      const svgContent = await logoRes.text();
      entryMap.set('public/assets/aistudio/Layer-1__1__64c7d528.svg', {
        path: 'public/assets/aistudio/Layer-1__1__64c7d528.svg',
        mode: '100644',
        type: 'blob',
        content: svgContent,
      });
    }
  } catch {
    // Non-fatal if logo fetch fails
  }

  entryMap.set('.gitignore', {
    path: '.gitignore',
    mode: '100644',
    type: 'blob',
    content: DEFAULT_GITIGNORE,
  });

  // Push self-cleaning public/sw.js so browsers that installed the legacy PWA SW clear stale caches
  entryMap.set('public/sw.js', {
    path: 'public/sw.js',
    mode: '100644',
    type: 'blob',
    content: `self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.map((key) => caches.delete(key))))
      .then(() => self.registration.unregister())
      .then(() => self.clients.matchAll({ type: 'window' }))
      .then((clients) => {
        clients.forEach((client) => {
          if ('navigate' in client) {
            client.navigate(client.url);
          }
        });
      })
      .catch(() => {})
  );
});
`,
  });

  const entries = Array.from(entryMap.values());

  // 2.5. Switch GitHub Pages build_type to "workflow" (GitHub Actions) before pushing
  // so GitHub stops serving raw index.html via legacy Jekyll branch deployment
  let pagesWorkflowConfigured = false;
  if (configureForPages && includeWorkflow) {
    try {
      onProgress?.('تنظیم خودکار GitHub Pages روی حالت GitHub Actions...');
      const putPagesRes = await githubFetch(`${apiBase}/pages`, cleanToken, {
        method: 'PUT',
        body: JSON.stringify({ build_type: 'workflow' }),
      });
      if (putPagesRes.ok || putPagesRes.status === 204) {
        pagesWorkflowConfigured = true;
      } else if (putPagesRes.status === 404) {
        const postPagesRes = await githubFetch(`${apiBase}/pages`, cleanToken, {
          method: 'POST',
          body: JSON.stringify({ build_type: 'workflow' }),
        });
        if (postPagesRes.ok || postPagesRes.status === 201) {
          pagesWorkflowConfigured = true;
        }
      }
    } catch {
      // Non-fatal: user can still switch Settings -> Pages -> Source to GitHub Actions
    }
  }

  // 3. Get current branch ref (or initialize empty repo if needed)
  onProgress?.(`دریافت وضعیت شاخه ${targetBranch}...`);
  let refRes = await githubFetch(
    `${apiBase}/git/ref/heads/${encodeURIComponent(targetBranch)}`,
    cleanToken
  );

  if (refRes.status === 409 || refRes.status === 404) {
    // Empty repository or branch not created yet: seed with README via Contents API
    onProgress?.('ریپازیتوری خالی است؛ در حال مقداردهی اولیه شاخه...');
    const readmeBase64 = btoa(
      unescape(
        encodeURIComponent(
          `# ${repo}\n\nسامانه ثبت و پیگیری شکایات و خطاهای بیمارستان\n`
        )
      )
    );
    const initRes = await githubFetch(
      `${apiBase}/contents/README.md`,
      cleanToken,
      {
        method: 'PUT',
        body: JSON.stringify({
          message: 'Initialize repository',
          content: readmeBase64,
          branch: targetBranch,
        }),
      }
    );
    if (!initRes.ok) {
      const msg = await readErrorMessage(initRes);
      throw new Error(
        `شاخه ${targetBranch} یافت نشد و ایجاد اولیه ناموفق بود: ${msg}`
      );
    }
    refRes = await githubFetch(
      `${apiBase}/git/ref/heads/${encodeURIComponent(targetBranch)}`,
      cleanToken
    );
  }

  if (!refRes.ok) {
    const msg = await readErrorMessage(refRes);
    throw new Error(`خطا در خواندن شاخه ${targetBranch}: ${msg}`);
  }

  const refData = await refRes.json();
  const parentCommitSha: string = refData.object.sha;

  const commitRes = await githubFetch(
    `${apiBase}/git/commits/${parentCommitSha}`,
    cleanToken
  );
  if (!commitRes.ok) {
    const msg = await readErrorMessage(commitRes);
    throw new Error(`خطا در خواندن کامیت پایه: ${msg}`);
  }
  const commitData = await commitRes.json();
  const baseTreeSha: string = commitData.tree.sha;

  const pushTreeAndCommit = async (filesToPush: TreeFileEntry[]) => {
    onProgress?.(`ارسال ${filesToPush.length} فایل به گیت‌هاب...`);
    const treeRes = await githubFetch(`${apiBase}/git/trees`, cleanToken, {
      method: 'POST',
      body: JSON.stringify({
        base_tree: baseTreeSha,
        tree: filesToPush,
      }),
    });
    if (!treeRes.ok) {
      const msg = await readErrorMessage(treeRes);
      const err = new Error(msg) as Error & { status?: number };
      err.status = treeRes.status;
      throw err;
    }
    const treeData = await treeRes.json();

    onProgress?.('ثبت کامیت جدید روی ریپازیتوری...');
    const newCommitRes = await githubFetch(
      `${apiBase}/git/commits`,
      cleanToken,
      {
        method: 'POST',
        body: JSON.stringify({
          message:
            (commitMessage || '').trim() ||
            'به‌روزرسانی سامانه ثبت و پیگیری شکایات بیمارستان',
          tree: treeData.sha,
          parents: [parentCommitSha],
        }),
      }
    );
    if (!newCommitRes.ok) {
      const msg = await readErrorMessage(newCommitRes);
      const err = new Error(msg) as Error & { status?: number };
      err.status = newCommitRes.status;
      throw err;
    }
    const newCommitData = await newCommitRes.json();

    onProgress?.(`به‌روزرسانی شاخه ${targetBranch}...`);
    const updateRefRes = await githubFetch(
      `${apiBase}/git/refs/heads/${encodeURIComponent(targetBranch)}`,
      cleanToken,
      {
        method: 'PATCH',
        body: JSON.stringify({
          sha: newCommitData.sha,
          force: false,
        }),
      }
    );
    if (!updateRefRes.ok) {
      const msg = await readErrorMessage(updateRefRes);
      const err = new Error(msg) as Error & { status?: number };
      err.status = updateRefRes.status;
      throw err;
    }

    return newCommitData.sha as string;
  };

  let workflowSkippedDueToScope = false;
  let finalCommitSha: string;
  let finalFileCount = entries.length;

  const filesWithWorkflow = includeWorkflow
    ? [
        ...entries,
        {
          path: '.github/workflows/deploy.yml',
          mode: '100644' as const,
          type: 'blob' as const,
          content: buildGitHubPagesWorkflow(targetBranch),
        },
      ]
    : entries;

  try {
    finalFileCount = filesWithWorkflow.length;
    finalCommitSha = await pushTreeAndCommit(filesWithWorkflow);
  } catch (err) {
    const rawMsg = err instanceof Error ? err.message : String(err);
    const isWorkflowScopeErr =
      includeWorkflow &&
      /workflow/i.test(rawMsg);

    if (isWorkflowScopeErr) {
      onProgress?.(
        'توکن دسترسی workflow ندارد؛ در حال ارسال کدها بدون فایل Workflow...'
      );
      workflowSkippedDueToScope = true;
      finalFileCount = entries.length;
      finalCommitSha = await pushTreeAndCommit(entries);
    } else if (/resource not accessible|403|not found/i.test(rawMsg)) {
      throw new Error(
        `خطای دسترسی گیت‌هاب: مطمئن شوید توکن شما مجوز repo دارد. (${rawMsg})`
      );
    } else {
      throw new Error(`انتقال کد به گیت‌هاب ناموفق بود: ${rawMsg}`);
    }
  }

  const pagesUrl = repo.toLowerCase().endsWith('.github.io')
    ? `https://${owner}.github.io/`
    : `https://${owner}.github.io/${repo}/`;

  return {
    owner,
    repo,
    branch: targetBranch,
    commitSha: finalCommitSha,
    commitUrl: `https://github.com/${owner}/${repo}/commit/${finalCommitSha}`,
    repoUrl: `https://github.com/${owner}/${repo}`,
    pagesUrl,
    fileCount: finalFileCount,
    workflowSkippedDueToScope,
    pagesWorkflowConfigured,
  };
}
