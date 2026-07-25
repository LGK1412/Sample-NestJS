import { Module } from '@nestjs/common';
import { AdminService } from './admin.service';
import { AdminController } from './admin.controller';
import { UserModule } from '../user/user.module';
import { UploadModule } from '../upload/upload.module';

@Module({
  imports: [UserModule, UploadModule],
  controllers: [AdminController],
  providers: [AdminService],
})
export class AdminModule {}
