import { Injectable } from '@nestjs/common';
import { CoverFrame } from '../upload/schema/cover-frame.schema';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';

@Injectable()
export class AdminService {
  constructor(
    @InjectModel(CoverFrame.name)
    private readonly coverFrameModel: Model<CoverFrame>,
  ) {}

  async getCoverFrame(page: number = 1) {
    const limit = 12;
    const skip = (page - 1) * limit;

    const [data, totalItems] = await Promise.all([
      this.coverFrameModel.find().populate('user_id', 'email').sort({ createdAt: -1 }).skip(skip).limit(limit).exec(),
      this.coverFrameModel.countDocuments().exec(),
    ]);

    const totalPages = Math.ceil(totalItems / limit);

    return {
      meta: {
        current_page: page,
        limit: limit,
        total_pages: totalPages,
        total_items: totalItems,
      },
      results: data,
    };
  }
}
