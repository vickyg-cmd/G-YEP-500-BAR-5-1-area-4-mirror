import type { Service } from '../node-type.js';
import { readRequiredEnvironmentVariable } from '../../environment/read-required-environment-variable.js';

const GITHUB_API = 'https://api.github.com';
const TIMEOUT_MS = 10_000;

// TODO(#123): replace with oauth2TokenService.getToken(userId, 'github') once OAuth2 is ready
function getToken(): string {
  return readRequiredEnvironmentVariable('GITHUB_TOKEN');
}

async function githubFetch<T>(method: string, path: string): Promise<T> {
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
      },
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
  ],
};
