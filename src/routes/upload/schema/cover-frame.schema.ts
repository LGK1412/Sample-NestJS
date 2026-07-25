import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type CoverFrameDocument = HydratedDocument<CoverFrame>;

@Schema({
  timestamps: true,
})
export class CoverFrame {
  @Prop({
    required: true,
    type: Types.ObjectId,
    ref: 'User',
  })
  user_id: Types.ObjectId;

  @Prop({
    required: true,
    unique: true,
    trim: true,
  })
  url: string;

  @Prop({
    required: true,
    select: false,
  })
  public_id: string;
}

export const CoverFrameSchema = SchemaFactory.createForClass(CoverFrame);
