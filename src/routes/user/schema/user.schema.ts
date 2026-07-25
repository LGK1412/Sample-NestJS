import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type UserDocument = HydratedDocument<User>;

@Schema({
  timestamps: true,
})
export class User {
  @Prop({
    required: true,
  })
  username: string;

  @Prop({
    required: true,
  })
  email: string;

  @Prop({
    select: false,
  })
  password?: string;

  @Prop({
    select: false,
    required: true,
  })
  role: string;

  @Prop({ required: true, select: false })
  authProvider: string;

  @Prop({ select: false })
  avatar?: string;

  @Prop({ required: true, unique: true, select: false })
  emailHash: string;

  @Prop({ required: true, unique: true, select: false })
  usernameHash: string;

  @Prop({ unique: true, sparse: true, select: false })
  googleIdHash?: string;
}

export const UserSchema = SchemaFactory.createForClass(User);
