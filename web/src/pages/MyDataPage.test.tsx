import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { answerRoute, installFakeServer, renderApp, sentRequests, VALID_SESSION } from '../testing/render-app.tsx';
import { readStoredSession } from '../session/stored-session.ts';
import { english } from '../translations/english.ts';

installFakeServer();

const texts = english.myDataPage;
const deletions = () => sentRequests().filter((sent) => sent.method === 'DELETE');

function open() {
  renderApp('/my-data', { session: VALID_SESSION });
  return userEvent.setup();
}

/** Opens the confirmation and types the email. */
async function confirm(typed: string) {
  const user = open();
  await user.click(await screen.findByRole('button', { name: texts.deleteButton }));
  await user.type(await screen.findByLabelText(texts.typeEmail('ana@example.com')), typed);
  return user;
}

describe('the page of my data', () => {
  it('is reached from the account menu', async () => {
    renderApp('/workflows', { session: VALID_SESSION });
    const user = userEvent.setup();

    await user.click(await screen.findByRole('button', { name: english.navigation.account }));
    await user.click(screen.getByRole('link', { name: english.navigation.myData }));

    expect(await screen.findByRole('heading', { level: 1, name: texts.title })).toBeInTheDocument();
  });

  it('downloads the data as a JSON file', async () => {
    const data = { account: { email: 'ana@example.com' } };
    answerRoute('GET /auth/me/export', 200, data);
    let saved: Blob | undefined;
    vi.stubGlobal('URL', Object.assign(URL, {
      createObjectURL: (blob: Blob) => {
        saved = blob;
        return 'blob:x';
      },
      revokeObjectURL: () => undefined,
    }));
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
    const user = open();

    await user.click(await screen.findByRole('button', { name: texts.exportButton }));

    await waitFor(() => expect(click).toHaveBeenCalled());
    expect(JSON.parse(await saved!.text())).toEqual(data);
    click.mockRestore();
  });

  it('says when the download failed', async () => {
    answerRoute('GET /auth/me/export', 500, {});
    const user = open();

    await user.click(await screen.findByRole('button', { name: texts.exportButton }));

    expect(await screen.findByRole('alert')).toHaveTextContent(texts.exportFailed);
  });

  it('deletes nothing until the email is typed', async () => {
    const user = await confirm('ana@example');

    const button = screen.getByRole('button', { name: texts.confirmDelete });
    expect(button).toBeDisabled();
    await user.keyboard('{Enter}');

    expect(deletions()).toEqual([]);
  });

  it('deletes the account, forgets the session and says so', async () => {
    answerRoute('DELETE /auth/me', 200, { notRevoked: [] });
    const user = await confirm('Ana@example.com');

    await user.click(screen.getByRole('button', { name: texts.confirmDelete }));

    expect(
      await screen.findByRole('heading', { level: 1, name: english.accountDeletedPage.title }),
    ).toBeInTheDocument();
    expect(deletions()).toHaveLength(1);
    expect(readStoredSession()).toBeUndefined();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('names the services that did not confirm', async () => {
    answerRoute('DELETE /auth/me', 200, { notRevoked: ['github', 'notion'] });
    const user = await confirm('ana@example.com');

    await user.click(screen.getByRole('button', { name: texts.confirmDelete }));

    expect(await screen.findByRole('alert')).toHaveTextContent('github, notion');
  });

  it('keeps the session and says so when the deletion failed', async () => {
    answerRoute('DELETE /auth/me', 500, {});
    const user = await confirm('ana@example.com');

    await user.click(screen.getByRole('button', { name: texts.confirmDelete }));

    expect(await screen.findByRole('alert')).toHaveTextContent(texts.deleteFailed);
    expect(readStoredSession()).toBeDefined();
  });
});
