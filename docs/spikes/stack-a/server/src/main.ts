import { createApplication } from './create-application.js';
import { readPortFromEnvironment } from './port/read-port-from-environment.js';

async function startServer() {
  const port = readPortFromEnvironment();
  const application = await createApplication();
  await application.listen(port);
}

await startServer();
