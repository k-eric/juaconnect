import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';

import type { Request } from 'express';

import { CreateTariffDto } from './dto/create-tariff.dto';
import { JwtAuthGuard } from '../auth/jwt-auth/jwt-auth.guard';
import { TariffsService } from './tariffs.service';
import { Patch } from '@nestjs/common';
import { UpdateTariffDto } from './dto/update-tariff.dto';

@Controller('tariffs')
export class TariffsController {
  constructor(private readonly tariffsService: TariffsService) {}

  @UseGuards(JwtAuthGuard)
  @Post('hubs/:hubId')
  create(
    @Req() req: Request & {
      user: { id: string };
    },
    @Param('hubId', ParseUUIDPipe) hubId: string,
    @Body() dto: CreateTariffDto,
  ) {
    return this.tariffsService.create(req.user.id, hubId, dto);
  }

  @Get('hubs/:hubId')
  findAll(@Param('hubId', ParseUUIDPipe) hubId: string) {
    return this.tariffsService.findAll(hubId);
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.tariffsService.findOne(id);
  }

  @UseGuards(JwtAuthGuard)
  @Patch(':id')
  update(
    @Req() req: Request & {
      user: { id: string };
    },
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateTariffDto,
  ) {
    return this.tariffsService.update(req.user.id, id, dto);
  }
}