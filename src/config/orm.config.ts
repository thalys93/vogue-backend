import { TypeOrmModuleOptions } from '@nestjs/typeorm';

export const config: TypeOrmModuleOptions = {
  type: 'postgres',
  username: process.env.DB_USERNAME || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
  port: parseInt(process.env.DB_PORT || '5432'),
  host: process.env.DB_HOST || 'localhost',
  database: process.env.DB_NAME || 'vogue_backend_dev',
  synchronize: true,
  entities: ['dist/**/*.entity{.ts,.js}'],
};
