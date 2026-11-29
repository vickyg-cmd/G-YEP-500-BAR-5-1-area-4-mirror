import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { AppRoutes } from '../AppRoutes.tsx';
import type { Catalogue } from '../catalogue/catalogue.ts';
import { english } from '../translations/english.ts';

const texts = english.builderPage;
const fakeFetch = vi.fn<typeof fetch>();

const CATALOGUE: Catalogue = {
  version: 1,
  services: [
    {
      id: 'timer',
      name: 'Timer',
      description: 'A timer',
      actions: [
        {
          id: 'timer.every_minutes',
          description: 'Every N minutes',
          parameters: [
            { name: 'minutes', description: 'Minutes between runs', required: true },
          ],
          publishes: ['fired_at', 'weekday'],
        },
      ],
      reactions: [],
    },
    {
      id: 'todoist',
      name: 'Todoist',
      description: 'A to-do list',
      actions: [],
      reactions: [
        {
          id: 'todoist.create_task',
          description: 'Create a task',
          parameters: [
            { name: 'content', description: 'Text of the task', required: true },
          ],
          publishes: ['task_id'],
        },
      ],
    },
  ],
};

beforeEach(() => {
  fakeFetch.mockReset();
  vi.stubGlobal('fetch', fakeFetch);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function answerWith(status: number, body: unknown) {
  fakeFetch.mockResolvedValueOnce(
    new Response(JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' },
    }),
  );
}

function sentBodyOfCall(callIndex: number): unknown {
  const request = fakeFetch.mock.calls[callIndex]![1]!;
  return JSON.parse(request.body as string);
}

async function openBuilder(catalogue: Catalogue = CATALOGUE) {
  answerWith(200, catalogue);
  render(
    <MemoryRouter initialEntries={['/workflows/new']}>
      <AppRoutes />
    </MemoryRouter>,
  );
  await screen.findByLabelText(texts.name);
  return userEvent.setup();
}

function group(name: string) {
  return within(screen.getByRole('group', { name }));
}

function section(title: string) {
  return within(screen.getByRole('heading', { name: title }).closest('section')!);
}

async function fillReaction(
  user: ReturnType<typeof userEvent.setup>,
  legend: string,
  content: string,
) {
  await user.selectOptions(
    group(legend).getByLabelText(texts.nodeType),
    'todoist.create_task',
  );
  await user.click(group(legend).getByLabelText('content'));
  await user.paste(content);
}

describe('the workflow builder', () => {
  it('offers the Actions and REActions of about.json', async () => {
    const weatherCatalogue: Catalogue = {
      version: 1,
      services: [
        {
          id: 'weather',
          name: 'Weather',
          description: 'The weather',
          actions: [
            {
              id: 'weather.rain_coming',
              description: 'Rain is coming',
              parameters: [],
              publishes: [],
            },
          ],
          reactions: [],
        },
      ],
    };

    await openBuilder(weatherCatalogue);

    const triggerType = group(texts.trigger).getByLabelText(texts.nodeType);
    expect(
      within(triggerType).getByRole('option', { name: 'Weather: Rain is coming' }),
    ).toBeInTheDocument();
  });

  it('builds and saves the MVP workflow: a trigger, a condition and its REActions', async () => {
    const user = await openBuilder();

    await user.type(screen.getByLabelText(texts.name), 'Plan my week');
    await user.selectOptions(
      group(texts.trigger).getByLabelText(texts.nodeType),
      'timer.every_minutes',
    );
    await user.type(group(texts.trigger).getByLabelText('minutes'), '5');
    await user.click(section(texts.steps).getByRole('button', { name: texts.addReaction }));
    await fillReaction(user, 'REAction 1 (reaction_1)', 'Fired on {{ trigger.weekday }}');
    await user.click(screen.getByLabelText(texts.addCondition));
    await user.selectOptions(screen.getByLabelText(texts.conditionValue), 'trigger.weekday');
    await user.type(screen.getByLabelText(texts.conditionText), 'Monday');
    await user.click(section(texts.thenReactions).getByRole('button', { name: texts.addReaction }));
    await fillReaction(user, 'REAction 1 (reaction_2)', 'Plan the week');
    await user.click(section(texts.elseReactions).getByRole('button', { name: texts.addReaction }));
    await fillReaction(user, 'REAction 1 (reaction_3)', 'Plan the day');
    answerWith(201, { id: 'workflow-1' });
    await user.click(screen.getByRole('button', { name: texts.save }));

    const task = (id: string, content: string) => ({
      id,
      type: 'todoist.create_task',
      params: { content },
    });
    expect(sentBodyOfCall(1)).toEqual({
      name: 'Plan my week',
      definition: {
        trigger: { id: 'trigger', type: 'timer.every_minutes', params: { minutes: '5' } },
        steps: [task('reaction_1', 'Fired on {{ trigger.weekday }}')],
        condition: {
          left: 'trigger.weekday',
          operator: 'equals',
          right: 'Monday',
          then: [task('reaction_2', 'Plan the week')],
          else: [task('reaction_3', 'Plan the day')],
        },
      },
    });
    expect(
      await screen.findByRole('heading', { name: english.workflowsPage.title }),
    ).toBeInTheDocument();
  });

  it('shows the values each REAction can use and what it offers to later steps', async () => {
    const user = await openBuilder();

    await user.selectOptions(
      group(texts.trigger).getByLabelText(texts.nodeType),
      'timer.every_minutes',
    );
    await user.click(screen.getByRole('button', { name: texts.addReaction }));
    await user.selectOptions(
      group('REAction 1 (reaction_1)').getByLabelText(texts.nodeType),
      'todoist.create_task',
    );

    const reaction = group('REAction 1 (reaction_1)');
    expect(reaction.getByText('{{ trigger.weekday }}')).toBeInTheDocument();
    expect(reaction.getByText('{{ reaction_1.task_id }}')).toBeInTheDocument();
  });

  it('shows an error of the server next to its field', async () => {
    const user = await openBuilder();
    await user.selectOptions(
      group(texts.trigger).getByLabelText(texts.nodeType),
      'timer.every_minutes',
    );
    answerWith(400, {
      statusCode: 400,
      message: 'Invalid workflow',
      errors: [
        {
          path: 'definition.trigger.params.minutes',
          message: 'required parameter is empty',
        },
      ],
    });

    await user.click(screen.getByRole('button', { name: texts.save }));

    const minutes = await group(texts.trigger).findByLabelText('minutes');
    expect(minutes).toHaveAttribute('aria-invalid', 'true');
    expect(minutes).toHaveAccessibleDescription(
      'Minutes between runs required parameter is empty',
    );
    expect(screen.getByRole('alert')).toHaveTextContent(texts.notSaved);
  });

  it('says so when the list of services cannot be loaded', async () => {
    fakeFetch.mockRejectedValueOnce(new TypeError('Failed to fetch'));

    render(
      <MemoryRouter initialEntries={['/workflows/new']}>
        <AppRoutes />
      </MemoryRouter>,
    );

    expect(await screen.findByRole('alert')).toHaveTextContent(texts.loadFailed);
  });
});
