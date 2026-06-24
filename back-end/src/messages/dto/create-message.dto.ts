import { IsString, IsUUID, MaxLength } from 'class-validator';

export class CreateMessageDto {
  @IsUUID()
  topicId!: string;

  @IsString()
  @MaxLength(240)
  text!: string;
}
