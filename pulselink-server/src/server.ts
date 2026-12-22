import app from "./app";
import { env } from "./config";

const startServer = () => {
  app.listen(env.port, () => {
    console.log(`[PulseLink API] Running on http://localhost:${env.port} (${env.nodeEnv})`);
  });
};

startServer();
