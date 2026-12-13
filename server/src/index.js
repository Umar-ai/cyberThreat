import { config } from './config.js';
import { connectDB } from './db.js';
import { app } from './app.js';

try {
  await connectDB(config.mongoUri);
  console.log('Connected to MongoDB Atlas');
  app.listen(config.port, () => console.log(`Server running on http://localhost:${config.port}`));
} catch (err) {
  console.error(`\nCould not start: ${err.message}`);
  console.error('Check: 1) MONGO_URI in server/.env  2) Atlas > Network Access allows your IP  3) database user password\n');
  process.exit(1);
}
