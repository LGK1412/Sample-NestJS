import { BadRequestException, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { CloudinaryService } from 'src/core/cloudinary/cloudinary.service';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import 'multer';

@Injectable()
export class UploadService {
  constructor(private readonly cloudinaryService: CloudinaryService) {}

  // Hàm upload
  async uploadImage(file: Express.Multer.File, userId: string) {
    const folder = this.getUserFolder(userId);

    if (!file) {
      throw new BadRequestException('Image is required');
    }

    if (!file.mimetype.startsWith('image/')) {
      throw new BadRequestException('Only image files are allowed');
    }

    try {
      const webpBuffer = await sharp(file.buffer)
        .rotate()
        .resize({
          width: 4096,
          height: 4096,
          fit: 'inside',
          withoutEnlargement: true,
        })
        .webp({
          quality: 80,
        })
        .toBuffer();

      const result = await this.cloudinaryService.uploadImage(webpBuffer, folder);

      return {
        success: true,
        image: {
          url: result.secure_url,
          publicId: result.public_id,
          width: result.width,
          height: result.height,
          format: result.format,
          bytes: result.bytes,
        },
      };
    } catch {
      throw new BadRequestException('Invalid image or upload failed');
    }
  }

  // Hàm delete
  async deleteImage(publicId: string, userId: string) {
    const folder = this.getUserFolder(userId);

    if (!publicId?.trim()) {
      throw new BadRequestException('publicId is required');
    }

    if (!publicId.startsWith(`${folder}/`) || publicId.includes('..')) {
      throw new ForbiddenException('You can only delete your own images');
    }

    await this.cloudinaryService.deleteFile(publicId);

    return { success: true };
  }

  // Hàm lấy user folder
  private getUserFolder(userId: string): string {
    if (!userId) {
      throw new UnauthorizedException('Invalid access token');
    }

    const ownerKey = createHash('sha256').update(userId).digest('hex');
    return `images/users/${ownerKey}`;
  }
}
