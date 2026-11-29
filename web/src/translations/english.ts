export const english = {
  application: {
    name: 'AREA',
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
  workflowsPage: {
    title: 'Your workflows',
  },
  notFoundPage: {
    title: 'Page not found',
    linkToWorkflows: 'Go to your workflows',
  },
};

export type Texts = typeof english;
