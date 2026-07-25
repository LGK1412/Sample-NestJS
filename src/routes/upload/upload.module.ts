import { Module } from '@nestjs/common';
import { UploadService } from './upload.service';
import { UploadController } from './upload.controller';
import { MongooseModule } from '@nestjs/mongoose';
import { CoverFrame, CoverFrameSchema } from './schema/cover-frame.schema';
import { CloudinaryModule } from '../../core/cloudinary/cloudinary.module';

@Module({
  imports: [MongooseModule.forFeature([{ name: CoverFrame.name, schema: CoverFrameSchema }]), CloudinaryModule],
  providers: [UploadService],
  controllers: [UploadController],
  exports: [UploadService, MongooseModule.forFeature([{ name: CoverFrame.name, schema: CoverFrameSchema }])],
})
export class UploadModule { }
