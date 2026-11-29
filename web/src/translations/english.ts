export const english = {
  application: {
    name: 'AREA',
  },
  navigation: {
    label: 'Main menu',
    login: 'Log in',
    register: 'Create an account',
    workflows: 'Workflows',
  },
  loginPage: {
    title: 'Log in',
  },
  registerPage: {
    title: 'Create an account',
  },
  workflowsPage: {
    title: 'Your workflows',
    createWorkflow: 'Create a workflow',
  },
  builderPage: {
    title: 'Create a workflow',
    loading: 'Loading the services…',
    loadFailed: 'The list of services could not be loaded.',
    name: 'Name of the workflow',
    trigger: 'When this happens',
    steps: 'Then do this',
    reaction: (number: number) => `REAction ${number}`,
    addReaction: 'Add a REAction',
    removeReaction: (reactionName: string) => `Remove ${reactionName}`,
    nodeType: 'Type',
    chooseNodeType: 'Choose…',
    valuesYouCanUse: 'Values you can use here:',
    noValueYet: 'No value from an earlier step yet.',
    laterStepsCanUse: 'Later steps can use:',
    addCondition: 'Run some REActions only if a condition is true',
    condition: 'Only if',
    conditionValue: 'Value to test',
    chooseValue: 'Choose…',
    conditionOperator: 'Test',
    equals: 'is equal to',
    contains: 'contains',
    conditionText: 'Text',
    thenReactions: 'If it is true, do this',
    elseReactions: 'Otherwise, do this',
    save: 'Save the workflow',
    notSaved: 'The workflow was not saved:',
  },
  notFoundPage: {
    title: 'Page not found',
    linkToWorkflows: 'Go to your workflows',
  },
};

export type Texts = typeof english;
