import { Injectable } from '@nestjs/common';
import { createBlindIndex, encryptData } from 'src/utils/encryption';
import { AuthProvider } from 'src/core/enum/auth-provider.enum';
import { User, UserDocument } from './schema/user.schema';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import Redis from 'ioredis';
import { InjectRedis } from '@nestjs-modules/ioredis';

@Injectable()
export class UserService {
  constructor(
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    @InjectRedis() private readonly redis: Redis,
  ) {}

  async findByGoogleId(googleId: string) {
    return this.userModel.findOne({ googleIdHash: createBlindIndex(googleId) }).select('+role +authProvider');
  }

  async createGoogleUser(googleAccount: { googleId: string; email: string; name?: string; picture?: string }) {
    const username = googleAccount.name || googleAccount.email.split('@')[0];
    const encrypted = encryptData({
      username,
      email: googleAccount.email.toLowerCase(),
      role: 'user',
      authProvider: AuthProvider.GOOGLE,
      ...(googleAccount.picture ? { avatar: googleAccount.picture } : {}),
    });

    return this.userModel.create({
      ...encrypted,
      emailHash: createBlindIndex(googleAccount.email),
      usernameHash: createBlindIndex(`${username}:${googleAccount.googleId}`),
      googleIdHash: createBlindIndex(googleAccount.googleId),
    });
  }
  async findOne(id: string) {
    const user = await this.userModel.findById(id);
    return user;
  }

  async removeRefreshToken(id: string) {
    return this.userModel.findByIdAndUpdate(id, {
      $unset: { refreshToken: '' },
    });
  }
}
