import dnsPromises from 'node:dns/promises';
import mongoose from 'mongoose';

const PUBLIC_DNS_SERVERS = ['1.1.1.1', '8.8.8.8'];

export async function connectDB(uri) {
  if (!uri || uri.includes('USERNAME:PASSWORD') || uri.includes('xxxxx')) {
    throw new Error('MONGO_URI is not set. Open server/.env and paste your MongoDB Atlas connection string.');
  }

  // Use "threatscanner" as the database name when the URL does not name one.
  const hasDbName = /^mongodb(\+srv)?:\/\/[^/]+\/[^/?]+/.test(uri);
  const options = {
    serverSelectionTimeoutMS: 10000,
    ...(hasDbName ? {} : { dbName: 'threatscanner' }),
  };

  try {
    await mongoose.connect(uri, options);
  } catch (err) {
    // Some internet providers block the DNS lookup used by mongodb+srv URLs.
    if (!/querySrv|queryTxt/.test(err.message)) throw err;
    console.log('DNS lookup failed, retrying with public DNS servers...');
    dnsPromises.setServers(PUBLIC_DNS_SERVERS);
    await mongoose.connect(uri, options);
  }
}