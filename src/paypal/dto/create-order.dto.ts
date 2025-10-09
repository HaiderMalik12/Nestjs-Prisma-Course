import { IsNotEmpty, IsNumber, IsString } from 'class-validator';

export class CreateOrderDTO {
  @IsNotEmpty()
  @IsNumber()
  amount: number;

  @IsString()
  currency: string;
}
