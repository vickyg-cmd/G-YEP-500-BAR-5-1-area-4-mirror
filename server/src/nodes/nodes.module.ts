import { Module } from '@nestjs/common';
import { NodeRegistry } from './node-registry.js';
import type { Service } from './node-type.js';
import { registeredServices } from './registered-services.js';

export const REGISTERED_SERVICES = Symbol('RegisteredServices');

@Module({
  providers: [
    { provide: REGISTERED_SERVICES, useValue: registeredServices },
    {
      provide: NodeRegistry,
      useFactory: (services: readonly Service[]) => new NodeRegistry(services),
      inject: [REGISTERED_SERVICES],
    },
  ],
  exports: [NodeRegistry],
})
export class NodesModule {}
