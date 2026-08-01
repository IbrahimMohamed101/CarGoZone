process.env.NODE_ENV = 'test';
process.env.HOST ??= '127.0.0.1';
process.env.PORT ??= '3000';
process.env.LOG_LEVEL ??= 'silent';
process.env.DATABASE_URL ??=
  'postgresql://cargo_zone:cargo_zone_password@localhost:5432/cargo_zone';
