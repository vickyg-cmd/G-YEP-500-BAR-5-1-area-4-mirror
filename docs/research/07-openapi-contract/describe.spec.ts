import { writeFileSync } from 'node:fs';
import { createApplication } from '../src/create-application.js';
import { buildOpenApiDocument } from '../src/openapi/openapi.js';

it('writes the description', async () => {
  vi.stubEnv('WEB_CLIENT_ADDRESS', 'http://localhost:5173');
  const application = await createApplication();
  await application.init();
  writeFileSync(process.env.OUT!, JSON.stringify(buildOpenApiDocument(application)));
  await application.close();
});
