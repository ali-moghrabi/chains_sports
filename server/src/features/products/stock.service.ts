import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model, Types } from 'mongoose';
import { Product } from './schemas/product.schema.js';

export type StockLine = { product: Types.ObjectId; size: string | null; color: string | null; quantity: number };

/** Moves pieces between the shelf and orders. */
@Injectable()
export class StockService {
  constructor(@InjectModel(Product.name) private readonly products: Model<Product>) {}

  /**
   * Takes everything or nothing. Checking and lowering one variant is a single database step, so
   * two orders can never both get the last piece. Gives how many came off the counted stock per
   * line (0 when it isn't counted), or the index of the line that there isn't enough of.
   */
  async take(lines: StockLine[]): Promise<{ taken: number[] } | { short: number }> {
    const taken: number[] = [];
    for (const [i, { product, size, color, quantity }] of lines.entries()) {
      const { modifiedCount } = await this.products.updateOne(
        { _id: product, variants: { $elemMatch: { size, color, stock: { $gte: quantity } } } },
        { $inc: { 'variants.$.stock': -quantity } },
      );
      if (!modifiedCount && !(await this.isUncounted(lines[i]))) {
        await this.giveBack(lines.slice(0, i), taken);
        return { short: i };
      }
      taken.push(modifiedCount ? quantity : 0);
    }
    return { taken };
  }

  /** A product or variant that was deleted meanwhile, or is no longer counted, is skipped. */
  async giveBack(lines: StockLine[], taken: number[]): Promise<void> {
    const back = lines.flatMap(({ product, size, color }, i) =>
      taken[i]
        ? [
            {
              updateOne: {
                filter: { _id: product, variants: { $elemMatch: { size, color, stock: { $type: 'number' as const } } } },
                update: { $inc: { 'variants.$.stock': taken[i] } },
              },
            },
          ]
        : [],
    );
    if (back.length) await this.products.bulkWrite(back);
  }

  private async isUncounted({ product, size, color }: StockLine): Promise<boolean> {
    return !!(await this.products.exists({ _id: product, variants: { $elemMatch: { size, color, stock: null } } }));
  }
}
