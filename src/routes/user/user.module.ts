import { Module } from '@nestjs/common';
import { UserService } from './user.service';
import { UserController } from './user.controller';
import { User, UserSchema } from './schema/user.schema';
import { MongooseModule } from '@nestjs/mongoose';

const models = [{ name: User.name, schema: UserSchema }];

@Module({
  imports: [MongooseModule.forFeature(models)],
  controllers: [UserController],
  providers: [UserService],
  exports: [UserService, MongooseModule.forFeature(models)],
})
export class UserModule {}
