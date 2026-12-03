import { IsUUID } from 'class-validator';

export class SaveHubDto {
  @IsUUID()
  hubId: string;
}