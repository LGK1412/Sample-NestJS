import { Controller, Delete, Get, Param, Post, Req, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { JwtAuthGuard } from 'src/core/guards/jwt-auth.guard';
import { UploadService } from './upload.service';
import type { Request } from 'express';
import { IJwtPayload } from 'src/core/interfaces/JwtPayload.inteface';
import 'multer';

@Controller('upload')
export class UploadController {
  constructor(private readonly uploadService: UploadService) { }

  @Post()
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(FileInterceptor('image'))
  async uploadImage(@UploadedFile() file: Express.Multer.File, @Req() req: Request) {
    const result = await this.uploadService.uploadImage(file, (req?.user as IJwtPayload)?.sub);

    return {
      success: true,
      url: result.url,
    };
  }

  @Get('cover-frames')
  @UseGuards(JwtAuthGuard)
  async getCoverFrames(@Req() req: Request) {
    return this.uploadService.getCoverFrames((req?.user as IJwtPayload)?.sub);
  }

  @Delete('remove-cover-frame/:id')
  @UseGuards(JwtAuthGuard)
  removeCoverFrame(@Param('id') id: string) {
    return this.uploadService.removeCoverFrame(id);
  }
}
