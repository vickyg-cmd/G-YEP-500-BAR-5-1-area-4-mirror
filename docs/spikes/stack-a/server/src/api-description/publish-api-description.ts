import { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

export function publishApiDescription(application: INestApplication) {
  const description = new DocumentBuilder()
    .setTitle('AREA stack A spike')
    .setVersion('0.1')
    .build();
  const document = SwaggerModule.createDocument(application, description);
  SwaggerModule.setup('docs', application, document);
}
