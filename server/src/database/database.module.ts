import { TypeOrmModule } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { hideQueryValues } from './hide-query-values.js';

export const DatabaseModule = TypeOrmModule.forRootAsync({
  useFactory: () => ({
    type: 'postgres',
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT ?? 5432),
    username: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    synchronize: false,
    entities: [],
  }),
  dataSourceFactory: (options) =>
    hideQueryValues(new DataSource(options!)).initialize(),
});
