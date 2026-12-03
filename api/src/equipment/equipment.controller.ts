
import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';

import type { Request } from 'express';

import { EquipmentService } from './equipment.service';
import { CreateEquipmentDto } from './dto/create-equipment.dto';
import { UpdateEquipmentDto } from './dto/update-equipment.dto';
import { JwtAuthGuard } from '../auth/jwt-auth/jwt-auth.guard';
import { UpdateBayCapacityDto } from './dto/update-bay-capacity.dto';

interface AuthenticatedRequest extends Request {
  user: {
    id: string;
    email: string;
    role: string;
  };
}

@Controller('equipment')
export class EquipmentController {
  constructor(private readonly equipmentService: EquipmentService) {}

  @UseGuards(JwtAuthGuard)
  @Post('hubs/:hubId')
  create(
    @Req() req: AuthenticatedRequest,
    @Param('hubId', ParseUUIDPipe) hubId: string,
    @Body() dto: CreateEquipmentDto,
  ) {
    return this.equipmentService.create(req.user.id, hubId, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Patch('bays/:bayId/capacity')
  updateBayCapacity(
    @Req() req: AuthenticatedRequest,
    @Param('bayId', ParseUUIDPipe) bayId: string,
    @Body() dto: UpdateBayCapacityDto,
  ) {
    return this.equipmentService.updateBayCapacity(req.user.id, bayId, dto);
  }

  @Get('hubs/:hubId')
  findAll(@Param('hubId', ParseUUIDPipe) hubId: string) {
    return this.equipmentService.findAll(hubId);
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.equipmentService.findOne(id);
  }

  @UseGuards(JwtAuthGuard)
  @Patch(':id')
  update(
    @Req() req: AuthenticatedRequest,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateEquipmentDto,
  ) {
    return this.equipmentService.update(req.user.id, id, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Delete(':id')
  remove(
    @Req() req: AuthenticatedRequest,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.equipmentService.remove(req.user.id, id);
  }
}
