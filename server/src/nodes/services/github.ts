import type { Service } from '../node-type.js';
import { readRequiredEnvironmentVariable } from '../../environment/read-required-environment-variable.js';

const GITHUB_API = 'https://api.github.com';
const TIMEOUT_MS = 10_000;

// TODO(#123): replace with oauth2TokenService.getToken(userId, 'github') once OAuth2 is ready
function getToken(): string {
  return readRequiredEnvironmentVariable('GITHUB_TOKEN');
}

async function githubFetch<T>(
  method: string,
  path: string,
  body?: Record<string, unknown>,
): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(`${GITHUB_API}${path}`, {
      method,
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${getToken()}`,
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
        'Content-Type': 'application/json',
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!response.ok) {
      throw new Error(`GitHub answered ${response.status} ${response.statusText}`);
    }
    return response.json() as Promise<T>;
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error(`GitHub did not answer within ${TIMEOUT_MS / 1000} seconds`);
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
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
      execute: async (_params, _context) => {
        const issues = await githubFetch<GitHubIssue[]>(
          'GET',
          '/issues?filter=assigned&state=open&per_page=50',
        );
        return issues.map((issue) => {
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
      execute: async (_params, _context) => {
        const result = await githubFetch<GitHubSearchResult>(
          'GET',
          '/search/issues?q=is%3Apr+review-requested%3A%40me+state%3Aopen&per_page=50',
        );
        return result.items.map((pr) => {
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
      execute: async ({ repo, number, body }) => {
        const comment = await githubFetch<{ html_url: string }>(
          'POST',
          `/repos/${repo}/issues/${number}/comments`,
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
      execute: async ({ repo, title, body }) => {
        const issue = await githubFetch<{ number: number; html_url: string }>(
          'POST',
          `/repos/${repo}/issues`,
          { title, body: body ?? '' },
        );
        return { number: String(issue.number), url: issue.html_url };
      },
    },
  ],
};
