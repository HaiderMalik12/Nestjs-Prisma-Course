import { IsEmail, IsNotEmpty, IsString, MinLength } from 'class-validator';

export class CreateCheckoutDTO {
  @IsString()
  @IsNotEmpty()
  teamId: string;

  @IsNotEmpty()
  @IsString()
  priceId: string;

  @IsNotEmpty()
  @IsString()
  teamName: string;
}
