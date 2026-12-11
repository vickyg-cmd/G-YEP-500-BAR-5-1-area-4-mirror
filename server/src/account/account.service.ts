import { Inject, Injectable } from '@nestjs/common';
import type { PublicUser } from '../auth/auth.service.js';
import {
  SESSIONS_REPOSITORY,
  type SessionsRepository,
} from '../auth/sessions.repository.js';
import { OAuthTokenService } from '../oauth/oauth-token.service.js';
import {
  RUNS_REPOSITORY,
  type RunsRepository,
} from '../runs/runs.repository.js';
import {
  USERS_REPOSITORY,
  type UsersRepository,
} from '../users/users.repository.js';
import {
  WORKFLOWS_REPOSITORY,
  type WorkflowsRepository,
} from '../workflows/workflows.repository.js';

// The rights of a user over their data (SEC-GDPR, #133). What we hold, why and
// for how long: docs/data-inventory.md.
@Injectable()
export class AccountService {
  constructor(
    @Inject(USERS_REPOSITORY) private readonly users: UsersRepository,
    @Inject(SESSIONS_REPOSITORY) private readonly sessions: SessionsRepository,
    @Inject(WORKFLOWS_REPOSITORY)
    private readonly workflows: WorkflowsRepository,
    @Inject(RUNS_REPOSITORY) private readonly runs: RunsRepository,
    private readonly tokens: OAuthTokenService,
  ) {}

  /**
   * Everything we hold about a user, except what would let the reader of the
   * file act as them: password hash, session hashes and service tokens.
   */
  async exportData(user: PublicUser) {
    const [stored, workflows, connectedServices] = await Promise.all([
      this.users.findUserById(user.id),
      this.workflows.listWorkflowsOfOwner(user.id),
      this.tokens.listConnectedServices(user.id),
    ]);
    return {
      exportedAt: new Date(),
      account: {
        id: user.id,
        email: user.email,
        createdAt: stored?.createdAt,
      },
      connectedServices,
      workflows: await Promise.all(
        workflows.map(async ({ ownerId: _owner, ...workflow }) => ({
          ...workflow,
          runs: await this.runs.listRunsOfWorkflow(workflow.id),
        })),
      ),
    };
  }

  /**
   * Deletes the account. The workflows go first, so none starts while the
   * tokens are revoked, and the user goes last: if a step fails, the account
   * still exists and the user can try again.
   */
  async deleteAccount(userId: string): Promise<{ notRevoked: string[] }> {
    for (const { id } of await this.workflows.listWorkflowsOfOwner(userId)) {
      await this.runs.deleteRunsOfWorkflow(id);
    }
    await this.workflows.deleteWorkflowsOfOwner(userId);
    const notRevoked = await this.tokens.revokeAllTokens(userId);
    await this.sessions.deleteSessionsOfUser(userId);
    await this.users.deleteUser(userId);
    return { notRevoked };
  }
}
