# ADR 0006 — Workflow builder: one form, with the steps as a list

Issue #73. Date: 29/11/2026. Owner: kamal999A. Status: **proposed**, to accept by the team. Follows [ADR 0001](0001-frontend.md), which left "the form of the builder" to a later record, and [ADR 0004](0004-workflow-model.md) for the workflow model.

## Context

The builder is the part of the web client where a user assembles a workflow. The subject leaves its form free ("a canvas, a list of steps, a form-based wizard") but asks us to justify it, and sets what it must do:

- the nodes and the mapping of data between them are edited from the web client only;
- the Actions and REActions come from the server (`about.json`), never from a list in the client;
- the web client meets **WCAG AA**, so the whole builder must work with a keyboard and a screen reader;
- it must be usable in two languages, on the whole main flow up to the creation of an AREA.

The workflow it builds is small and fixed in shape (ADR 0004): one trigger, a chain of REActions, then at most one condition with two branches that never merge.

## Options

| | A. Canvas | **B. One form, steps as a list** | C. Wizard |
|---|---|---|---|
| Idea | boxes and arrows the user drags and links, with a library such as React Flow | one page: the trigger, the list of REActions, an optional condition with its two lists | one screen per part: trigger, then REActions, then condition, then a summary |
| Fits our shape | it can draw anything, so it must refuse what our model forbids: a second condition, a merge, a cycle | the page only shows what the model allows, so a wrong shape cannot be built | yes |
| Keyboard and screen reader | dragging and linking need a separate keyboard way for each gesture, which we would have to build and audit | native fields, selects and buttons, each with a label: what browsers and screen readers handle best | native fields too |
| Seeing `{{ node.key }}` values | in a side panel of the selected box | under each REAction: the values it can use, and what it gives to later steps | only on the current screen: the user goes back to see what an earlier step gives |
| New dependency | yes, and its accessibility is not ours to fix | none | none |

## Decision

**B. One form, with the steps as a list.**

1. **It cannot build a workflow our model refuses.** There is one place for the trigger, one list of REActions, and one checkbox for the condition. The server still checks everything when the workflow is saved, and its errors are shown next to their field.
2. **WCAG AA has a known path.** Every control is a native `input`, `select` or `button` with a `label`. Each REAction is a `fieldset` with a `legend` that names it, and the server's errors are tied to their field with `aria-describedby`. The builder test builds and saves the whole MVP workflow by finding each control by its label, as a screen reader user would.
3. **The data between nodes stays visible.** Each REAction lists the `{{ node.key }}` values it can use (the trigger, the steps before it, and in a branch the steps before the condition) and the values it offers to the next ones.

We do not take a canvas for this project: our workflows are a short chain with at most one fork, so drawing them adds dragging and linking that the user does not need, and that we would have to make accessible ourselves. We do not take a wizard for this project: the user would leave the screen where an earlier step's values are shown to use them in a later step.

## Consequences

- The builder code is in `web/src/builder/`: `workflow-draft.ts` holds the form's data and the pure functions (the request sent to the server, the values each node can use), and one component per part of the form.
- Ids are given by the builder: `trigger`, then `reaction_1`, `reaction_2`... An id is never reused after a REAction is removed, so a `{{ reaction_2.task_id }}` written earlier never points to another node.
- Each field's `id` is the path the server uses in its errors, for example `definition.steps[0].params.content`, so an error finds its field without a second list of names.
- **Cost we accept: a long page.** A workflow with ten REActions is a long form to scroll. Our use cases have four to six. If longer ones appear, each REAction can be folded.
- **Values are added with one click.** Each value listed under a REAction is a button that adds `{{ node.key }}` to the field the user was filling in. Typing it by hand still works.

## Update, 30/11/2026: the same form, shown as a wizard

We keep decision B (one draft, native fields, the server's error paths as field ids) and show it in four screens: the trigger, the REActions, the condition, then a review of the whole workflow before saving.

- **Why we changed.** A whole workflow on one page was a long scroll, and the user had no overview before saving. The reason we gave against a wizard no longer holds: every REAction now lists the values of all the earlier steps as buttons that add the value to the field, so the user never has to go back to an earlier screen to see them.
- **What stays the same.** The draft, the request sent to the server, the ids of the fields and every field's label and `aria-describedby`. Moving between screens changes what is shown, never the data.
- **Navigation.** The list of steps at the top is a list of buttons, so any step can be opened at any time, and the current one has `aria-current="step"`. Next and Back move one step, and Enter in a field goes to the next step instead of saving. When a screen opens, its title receives the focus, so a screen reader reads where the user is.
- **Errors of the server.** When a save is refused, the builder opens the earliest step that has an error (`wizard-steps.ts` maps each error path to its step), marks that step in the list, and shows each error next to its field as before.
- **Cost we accept.** The builder tests go through the steps with Next, as a user does.
