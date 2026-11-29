export const english = {
  application: {
    name: 'AREA',
    /** How dates are written (Intl.DateTimeFormat). */
    locale: 'en-GB',
  },
  navigation: {
    label: 'Main menu',
    login: 'Log in',
    register: 'Create an account',
    workflows: 'Workflows',
    logout: 'Log out',
  },
  credentialsForm: {
    email: 'Email',
    password: 'Password',
    sending: 'Please wait…',
  },
  loginPage: {
    title: 'Log in',
    submit: 'Log in',
    wrongCredentials: 'The email or the password is wrong.',
    sessionEnded: 'Your session has ended. Please log in again.',
    noAccount: 'No account yet?',
    linkToRegister: 'Create an account',
  },
  registerPage: {
    title: 'Create an account',
    submit: 'Create my account',
    passwordHint:
      'At least 15 characters. Several words in a row are long and easy to remember.',
    haveAccount: 'Already have an account?',
    linkToLogin: 'Log in',
  },
  errors: {
    serverUnreachable:
      'The server cannot be reached. Check your connection and try again.',
    unexpected: 'Something went wrong. Please try again.',
  },
  workflows: {
    loading: 'Loading…',
    enabled: 'Enabled',
    disabled: 'Disabled',
    enable: 'Enable',
    disable: 'Disable',
    saveFailed: 'The change was not saved. Please try again.',
  },
  workflowsPage: {
    title: 'Your workflows',
    empty: 'You have no workflows yet.',
  },
  workflowPage: {
    title: 'Workflow',
    notFoundTitle: 'Workflow not found',
    notFound: 'This workflow does not exist, or it is not yours.',
    backToList: 'Back to your workflows',
    runsTitle: 'Runs',
    noRuns: 'This workflow has not run yet.',
    outcome: {
      running: 'Running',
      succeeded: 'Succeeded',
      failed: 'Failed',
    },
    received: 'Received',
    produced: 'Produced',
    key: 'Key',
    value: 'Value',
    nothing: 'Nothing',
    nodeError: 'Error',
    condition: 'Condition',
    conditionTrue: 'true, the "then" steps ran',
    conditionFalse: 'false, the "else" steps ran',
  },
  notFoundPage: {
    title: 'Page not found',
    linkToWorkflows: 'Go to your workflows',
  },
};

export type Texts = typeof english;
