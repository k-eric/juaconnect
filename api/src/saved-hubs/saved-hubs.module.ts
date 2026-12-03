import { Module } from '@nestjs/common';
import { SavedHubsController } from './saved-hubs.controller';
import { SavedHubsService } from './saved-hubs.service';

@Module({
  controllers: [SavedHubsController],
  providers: [SavedHubsService]
})
export class SavedHubsModule {}
