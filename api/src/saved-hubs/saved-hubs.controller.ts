import {
  Controller,
  Post,
  Get,
  Delete,
  Body,
  Req,
  Param,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import type { Request } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth/jwt-auth.guard';
import { SavedHubsService } from './saved-hubs.service';
import { SaveHubDto } from './dto/save-hub.dto';

interface AuthenticatedRequest extends Request {
  user: { id: string; email: string; role: string };
}

@Controller('saved-hubs')
@UseGuards(JwtAuthGuard)
export class SavedHubsController {
  constructor(private readonly savedHubsService: SavedHubsService) {}

  @Post()
  saveHub(
    @Req() req: AuthenticatedRequest,
    @Body() dto: SaveHubDto,
  ) {
    return this.savedHubsService.saveHub(req.user.id, dto);
  }

  @Get()
  findMySavedHubs(@Req() req: AuthenticatedRequest) {
    return this.savedHubsService.findMySavedHubs(req.user.id);
  }

  @Delete(':hubId')
  removeSavedHub(
    @Req() req: AuthenticatedRequest,
    @Param('hubId', ParseUUIDPipe) hubId: string,
  ) {
    return this.savedHubsService.removeSavedHub(req.user.id, hubId);
  }
}