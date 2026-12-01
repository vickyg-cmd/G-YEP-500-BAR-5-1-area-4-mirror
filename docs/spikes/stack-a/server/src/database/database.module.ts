import { TypeOrmModule } from '@nestjs/typeorm';
import { Area } from '../areas/area.entity.js';
import { readRequiredEnvironmentVariable } from '../environment/read-required-environment-variable.js';

export const DatabaseModule = TypeOrmModule.forRootAsync({
  useFactory: () => ({
    type: 'postgres',
    url: readRequiredEnvironmentVariable('DATABASE_URL'),
    entities: [Area],
    // Spike only: builds the tables from the entities. A real project uses migrations.
    synchronize: true,
  }),
});
