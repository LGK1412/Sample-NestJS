import { BadRequestException, Injectable } from '@nestjs/common';
import { CloudinaryService } from 'src/core/cloudinary/cloudinary.service';
import { CoverFrame, CoverFrameDocument } from './schema/cover-frame.schema';
import { Model, Types } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';
import sharp from 'sharp';
import 'multer';

const getErrorMessage = (error: unknown, fallback: string): string =>
  error instanceof Error ? error.message : fallback;

@Injectable()
export class UploadService {
  constructor(
    private readonly cloudinaryService: CloudinaryService,
    @InjectModel(CoverFrame.name)
    private readonly coverFrameModel: Model<CoverFrameDocument>,
  ) {}

  async uploadImage(file: Express.Multer.File, user_id: string) {
    const count = await this.coverFrameModel.countDocuments({
      user_id: new Types.ObjectId(user_id),
    });

    if (count >= 5) {
      throw new BadRequestException('You can only upload 5 cover frames');
    }
    if (!file) {
      throw new BadRequestException('File is required');
    }

    if (!file.mimetype.startsWith('image/')) {
      throw new BadRequestException('Invalid image');
    }

    try {
      const webpBuffer = await sharp(file.buffer)
        .webp({
          quality: 80,
        })
        .toBuffer();

      const uploadResult = await this.cloudinaryService.uploadImage(webpBuffer);

      const coverFrame = await this.coverFrameModel.create({
        user_id: new Types.ObjectId(user_id),
        url: uploadResult.secure_url,
        public_id: uploadResult.public_id,
      });

      return {
        success: true,
        url: coverFrame.url,
      };
    } catch (error: unknown) {
      throw new BadRequestException(getErrorMessage(error, 'Upload failed'));
    }
  }

  async removeCoverFrame(id: string) {
    try {
      const coverFrame = await this.coverFrameModel.findById(id).select('+public_id');
      if (!coverFrame) {
        throw new BadRequestException('Cover frame not found');
      }

      await this.cloudinaryService.deleteFile(coverFrame.public_id);
      await coverFrame.deleteOne();

      return {
        success: true,
      };
    } catch (error: unknown) {
      throw new BadRequestException(getErrorMessage(error, 'Remove failed'));
    }
  }

  async getCoverFrames(user_id: string) {
    const frames = await this.coverFrameModel
      .find({ user_id: new Types.ObjectId(user_id) })
      .sort({ createdAt: -1 })
      .lean();

    return frames;
  }
}
