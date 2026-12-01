import { Plus, Trash2 } from 'lucide-react';
import type { FieldError } from '../api/api-error.ts';
import type { Catalogue, NodeTypeChoice } from '../catalogue/catalogue.ts';
import { useTexts } from '../translations/use-texts.ts';
import { NodeFields } from './NodeFields.tsx';
import {
  buildNodePath,
  createReaction,
  listKeysForReaction,
  readReactions,
  replaceReactions,
  type DraftNode,
  type ReactionList as ReactionListName,
  type WorkflowDraft,
} from './workflow-draft.ts';

interface ReactionListProps {
  title: string;
  list: ReactionListName;
  draft: WorkflowDraft;
  catalogue: Catalogue;
  choices: NodeTypeChoice[];
  fieldErrors: FieldError[];
  onChange: (draft: WorkflowDraft) => void;
}

export function ReactionList({
  title,
  list,
  draft,
  catalogue,
  choices,
  fieldErrors,
  onChange,
}: ReactionListProps) {
  const texts = useTexts();
  const reactions = readReactions(draft, list);

  function describeReaction(index: number, reaction: DraftNode): string {
    return `${texts.builderPage.reaction(index + 1)} (${reaction.id})`;
  }

  function saveReactions(changedReactions: DraftNode[]) {
    onChange(replaceReactions(draft, list, changedReactions));
  }

  function addReaction() {
    saveReactions([...reactions, createReaction(draft)]);
  }

  function changeReaction(index: number, changedReaction: DraftNode) {
    saveReactions(
      reactions.map((reaction, position) =>
        position === index ? changedReaction : reaction,
      ),
    );
  }

  function removeReaction(index: number) {
    saveReactions(reactions.filter((_reaction, position) => position !== index));
  }

  return (
    <section className="builder-section">
      <h3>{title}</h3>
      {reactions.map((reaction, index) => (
        <NodeFields
          key={reaction.id}
          legend={describeReaction(index, reaction)}
          node={reaction}
          nodePath={buildNodePath(list, index)}
          choices={choices}
          catalogue={catalogue}
          availableKeys={listKeysForReaction(draft, catalogue, list, index)}
          fieldErrors={fieldErrors}
          onChange={(changedReaction) => changeReaction(index, changedReaction)}
        >
          <button
            type="button"
            className="button button--danger button--small step-card__remove"
            aria-label={texts.builderPage.removeReaction(
              describeReaction(index, reaction),
            )}
            onClick={() => removeReaction(index)}
          >
            <Trash2 size={14} aria-hidden="true" />
            {texts.builderPage.remove}
          </button>
        </NodeFields>
      ))}
      <button type="button" className="button button--add" onClick={addReaction}>
        <Plus size={16} aria-hidden="true" />
        {texts.builderPage.addReaction}
      </button>
    </section>
  );
}
