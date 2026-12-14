import type { NodeContext, Occurrence, Service } from '../node-type.js';

const GITHUB_API = 'https://api.github.com';
const TIMEOUT_MS = 10_000;

async function githubFetch<T>(
  method: string,
  path: string,
  context: NodeContext,
  body?: unknown,
): Promise<T> {
  if (!context.getToken) {
    throw new Error('GitHub is not connected');
  }
  const token = await context.getToken('github');
  const hasBody = body !== undefined;
  let response: Response;
  try {
    response = await fetch(`${GITHUB_API}${path}`, {
      method,
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
        ...(hasBody ? { 'Content-Type': 'application/json' } : {}),
      },
      body: hasBody ? JSON.stringify(body) : undefined,
    });
  } catch (error) {
    throw new Error(
      error instanceof Error && error.name === 'TimeoutError'
        ? `GitHub did not answer within ${TIMEOUT_MS / 1000} seconds`
        : 'GitHub cannot be reached',
    );
  }
  if (!response.ok) {
    const answer = await response.json().catch(() => undefined) as { message?: string } | undefined;
    const detail = typeof answer?.message === 'string' ? answer.message : '';
    if (response.status === 401) throw new Error('GitHub refused the access: connect it again');
    if (response.status === 404) throw new Error('GitHub: repository or issue not found');
    if (response.status === 422) throw new Error(`GitHub rejected the request: ${detail || response.statusText}`);
    throw new Error(`GitHub answered ${response.status}`);
  }
  return response.json() as Promise<T>;
}

interface GitHubIssue {
  number: number;
  title: string;
  html_url: string;
  labels: { name: string }[];
  user: { login: string };
  repository?: { full_name: string };
  repository_url: string;
}

interface GitHubSearchResult {
  items: GitHubIssue[];
}

function repoFromUrl(repositoryUrl: string): string {
  return repositoryUrl.replace(`${GITHUB_API}/repos/`, '');
}

function labelsText(labels: { name: string }[]): string {
  return labels.map((l) => l.name).join(',');
}

function isRepoFormat(repo: string): boolean {
  return /^[^/\s]+\/[^/\s]+$/.test(repo.trim());
}

const REPO_RULE = 'must be in owner/repo format, such as octocat/hello-world';

export const githubService: Service = {
  id: 'github',
  name: 'GitHub',
  description: 'React to GitHub events and act on issues and pull requests.',
  nodeTypes: [
    {
      id: 'github.issue_assigned',
      kind: 'trigger',
      description: 'An issue is assigned to you',
      parameters: {},
      publishes: ['repo', 'number', 'title', 'url', 'labels', 'author'],
      validateParameters: () => [],
      execute: async (_params, context) => {
        const issues = await githubFetch<GitHubIssue[]>(
          'GET',
          '/issues?filter=assigned&state=open&per_page=50',
          context,
        );
        return issues.map((issue): Occurrence => {
          const repo = issue.repository?.full_name ?? repoFromUrl(issue.repository_url);
          return {
            id: `github:issue_assigned:${repo}:${issue.number}`,
            values: {
              repo,
              number: String(issue.number),
              title: issue.title,
              url: issue.html_url,
              labels: labelsText(issue.labels),
              author: issue.user.login,
            },
          };
        });
      },
    },
    {
      id: 'github.review_requested',
      kind: 'trigger',
      description: 'A pull request review is requested from you',
      parameters: {},
      publishes: ['repo', 'number', 'title', 'url', 'author'],
      validateParameters: () => [],
      execute: async (_params, context) => {
        const result = await githubFetch<GitHubSearchResult>(
          'GET',
          '/search/issues?q=is%3Apr+review-requested%3A%40me+state%3Aopen&per_page=50',
          context,
        );
        return result.items.map((pr): Occurrence => {
          const repo = pr.repository?.full_name ?? repoFromUrl(pr.repository_url);
          return {
            id: `github:review_requested:${repo}:${pr.number}`,
            values: {
              repo,
              number: String(pr.number),
              title: pr.title,
              url: pr.html_url,
              author: pr.user.login,
            },
          };
        });
      },
    },
    {
      id: 'github.comment_issue',
      kind: 'reaction',
      description: 'Post a comment on a GitHub issue or pull request',
      parameters: {
        repo: { description: 'Repository, written owner/repo', required: true },
        number: { description: 'Issue or pull request number', required: true },
        body: { description: 'Text of the comment', required: true },
      },
      publishes: ['comment_url'],
      validateParameters: ({ repo, number }) => {
        const problems = [];
        if (repo !== undefined && !/^[^/]+\/[^/]+$/.test(repo)) {
          problems.push({ parameter: 'repo', message: 'must be written owner/repo' });
        }
        if (number !== undefined && !/^\d+$/.test(number)) {
          problems.push({ parameter: 'number', message: 'must be a whole number' });
        }
        return problems;
      },
      execute: async ({ repo, number, body }, context) => {
        if (!isRepoFormat(repo!)) throw new Error(`repo ${REPO_RULE}`);
        const comment = await githubFetch<{ html_url: string }>(
          'POST',
          `/repos/${repo}/issues/${number}/comments`,
          context,
          { body },
        );
        return { comment_url: comment.html_url };
      },
    },
    {
      id: 'github.create_issue',
      kind: 'reaction',
      description: 'Create a new issue in a GitHub repository',
      parameters: {
        repo: { description: 'Repository, written owner/repo', required: true },
        title: { description: 'Title of the issue', required: true },
        body: { description: 'Body of the issue', required: false },
      },
      publishes: ['number', 'url'],
      validateParameters: ({ repo }) => {
        if (repo !== undefined && !/^[^/]+\/[^/]+$/.test(repo)) {
          return [{ parameter: 'repo', message: 'must be written owner/repo' }];
        }
        return [];
      },
      execute: async ({ repo, title, body }, context) => {
        const issue = await githubFetch<{ number: number; html_url: string }>(
          'POST',
          `/repos/${repo}/issues`,
          context,
          { title, ...(body ? { body } : {}) },
        );
        return { number: String(issue.number), url: issue.html_url };
      },
    },
  ],
};
