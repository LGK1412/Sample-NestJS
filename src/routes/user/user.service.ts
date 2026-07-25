import { BadRequestException, Injectable } from '@nestjs/common';
import { CreateUserDto } from './dto/create-user.dto';
import { hashPassword } from 'src/utils/password';
import { createBlindIndex, encryptData } from 'src/utils/encryption';
import { AuthProvider } from 'src/core/enum/auth-provider.enum';
import { User, UserDocument } from './schema/user.schema';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import Redis from 'ioredis';
import { InjectRedis } from '@nestjs-modules/ioredis';
import { DuplicateKeyError } from 'src/core/interfaces/duplicate-key-error.interface';

@Injectable()
export class UserService {
  constructor(
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    @InjectRedis() private readonly redis: Redis,
  ) {}

  async create(createUserDto: CreateUserDto) {
    try {
      const hashedPassword = await hashPassword(createUserDto.password);

      const encrypted = encryptData({
        username: createUserDto.username,
        email: createUserDto.email.toLowerCase(),
        role: 'user',
        authProvider: AuthProvider.LOCAL,
      });
      const newUser = new this.userModel({
        ...encrypted,
        password: hashedPassword,
        emailHash: createBlindIndex(createUserDto.email),
        usernameHash: createBlindIndex(createUserDto.username),
      });

      await newUser.save();

      return newUser;
    } catch (error: unknown) {
      const duplicateKeyError = error as DuplicateKeyError;

      if (duplicateKeyError.code === 11000) {
        const keyPattern = Object.keys(duplicateKeyError.keyPattern ?? {})[0];
        if (keyPattern === 'username') {
          throw new BadRequestException('Tên người dùng đã tồn tại');
        } else if (keyPattern === 'email') {
          throw new BadRequestException('Email đã tồn tại');
        }
        throw new BadRequestException('Email hoặc tên người dùng đã tồn tại');
      }

      throw error;
    }
  }

  findAll() {
    return `This action returns all user`;
  }

  async findOne(id: string) {
    const user = await this.userModel.findById(id);
    return user;
  }

  update(id: number) {
    return `This action updates a #${id} user`;
  }

  remove(id: number) {
    return `This action removes a #${id} user`;
  }
}
