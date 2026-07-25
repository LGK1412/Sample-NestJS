import { BadRequestException, Injectable } from '@nestjs/common';
import { UploadApiResponse } from 'cloudinary';
import { v2 as cloudinary } from 'cloudinary';
import { CloudinaryDestroyResult } from 'src/core/interfaces/cloudinary-destroy-result.interface';

const toError = (reason: unknown): Error => {
  if (reason instanceof Error) {
    return reason;
  }

  return new Error(typeof reason === 'string' ? reason : JSON.stringify(reason ?? 'Unknown error'));
};

@Injectable()
export class CloudinaryService {
  async uploadImage(file: Buffer): Promise<UploadApiResponse> {
    return new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder: 'cover_frame',
        },
        (error, result) => {
          if (error) {
            reject(toError(error));
            return;
          }
          if (result) {
            resolve(result);
          } else {
            reject(new Error('Upload failed without error'));
          }
        },
      );

      uploadStream.end(file);
    });
  }

  async deleteFile(publicId: string): Promise<CloudinaryDestroyResult> {
    return new Promise((resolve, reject) => {
      void cloudinary.uploader.destroy(publicId, (error, result) => {
        if (error) {
          return reject(toError(error));
        }

        const destroyResult = result as CloudinaryDestroyResult;

        if (destroyResult.result === 'not found') {
          return reject(new BadRequestException('Không tìm thấy file với public_id đã cung cấp.'));
        }

        resolve(destroyResult);
      });
    });
  }
}
