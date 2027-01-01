import { IsInt, Max, Min, ValidateIf } from 'class-validator';

const RANGE = { message: 'Enter a rate between 1,000 and 10,000,000 LBP' };

export class SaveCurrencyDto {
  /** Lebanese pounds for one US dollar. null turns LBP off. */
  @ValidateIf((dto: SaveCurrencyDto) => dto.lbpRate !== null)
  @IsInt({ message: 'Enter the rate as a whole number' })
  @Min(1_000, RANGE)
  @Max(10_000_000, RANGE)
  lbpRate: number | null;
}
