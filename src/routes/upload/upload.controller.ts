import {
  BadRequestException,
  Controller,
  Delete,
  Post,
  Query,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { JwtAuthGuard } from 'src/core/guards/jwt-auth.guard';
import { UploadService } from './upload.service';
import type { Request } from 'express';
import { IJwtPayload } from 'src/core/interfaces/JwtPayload.interface';
import 'multer';

@Controller('images')
@UseGuards(JwtAuthGuard)
export class UploadController {
  constructor(private readonly uploadService: UploadService) {}

  // Setup lưu tạm image vào bộ nhớ nếu có lỗi thì xoá
  @Post()
  @UseInterceptors(
    FileInterceptor('image', {
      limits: { fileSize: 10 * 1024 * 1024, files: 1 },
      fileFilter: (_request, file, callback) => {
        if (!file.mimetype.startsWith('image/')) {
          callback(new BadRequestException('Only image files are allowed'), false);
          return;
        }
        callback(null, true);
      },
    }),
  )
  // Upload lên cloudinary 
  async uploadImage(@UploadedFile() file: Express.Multer.File, @Req() req: Request) {
    return this.uploadService.uploadImage(file, (req.user as IJwtPayload).sub);
  }

  // Xoá ảnh trên cloudinary theo id
  @Delete()
  deleteImage(@Query('publicId') publicId: string, @Req() req: Request) {
    return this.uploadService.deleteImage(publicId, (req.user as IJwtPayload).sub);
  }
}
