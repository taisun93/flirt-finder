import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { NestExpressApplication } from '@nestjs/platform-express';
import { join } from 'path';
import { existsSync } from 'fs';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  app.enableCors();

  // Serve static frontend when present (after full monorepo build)
  const publicPath = join(__dirname, 'public');
  if (existsSync(publicPath)) {
    app.useStaticAssets(publicPath);
    app.getHttpAdapter().get('*', (_req: any, res: any) => {
      res.sendFile(join(publicPath, 'index.html'));
    });
  }

  await app.listen(process.env.PORT ?? 10000);
}
bootstrap();
