import { bootstrap } from "./app.bootstrap";

bootstrap().catch((error) => {
  console.error(error);
  process.exit(1);
});
