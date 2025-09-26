import { execSync } from 'child_process';
import * as dotenv from 'dotenv';

dotenv.config({ path: '.env.test' });

beforeAll(() => {
  // Run database migrations before tests
  console.log('Running database migrations on test DB...');
  execSync('npx prisma migrate deploy', { stdio: 'inherit' });
});
