import { TypeOrmModule } from '@nestjs/typeorm';
import { readRequiredEnvironmentVariable } from '../environment/read-required-environment-variable.js';

export const DatabaseModule = TypeOrmModule.forRootAsync({
  useFactory: () => ({
    type: 'postgres',
    host: readRequiredEnvironmentVariable('DB_HOST'),
    port: +readRequiredEnvironmentVariable('DB_PORT'),
    username: readRequiredEnvironmentVariable('DB_USER'),
    password: readRequiredEnvironmentVariable('DB_PASSWORD'),
    database: readRequiredEnvironmentVariable('DB_NAME'),
    synchronize: false,
    migrationsRun: true,
    migrations: ['dist/migrations/*.js'],
    entities: [],
  }),
});
