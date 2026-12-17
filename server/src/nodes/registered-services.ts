// The registration list. To add a service, write its file in services/ and add
// it here. To add a node type to a service, only its service file changes.
// The imports are written in the code: nothing is loaded at run time from a
// folder or from a third party.

import type { Service } from './node-type.js';
import { dropboxService } from './services/dropbox.js';
import { githubService } from './services/github.js';
import { notionService } from './services/notion.js';
import { timerService } from './services/timer.js';
import { todoistService } from './services/todoist.js';

export const registeredServices: readonly Service[] = [
  timerService,
  todoistService,
  githubService,
  dropboxService,
  notionService,
];
