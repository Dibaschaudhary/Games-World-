import { DeleteObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { env } from './env';

export const s3Client = new S3Client({
  region: env.S3_REGION,
  endpoint: env.S3_ENDPOINT || undefined,
  forcePathStyle: env.S3_FORCE_PATH_STYLE,
  credentials:
    env.S3_ACCESS_KEY_ID && env.S3_SECRET_ACCESS_KEY
      ? {
          accessKeyId: env.S3_ACCESS_KEY_ID,
          secretAccessKey: env.S3_SECRET_ACCESS_KEY,
        }
      : undefined,
});

export interface UploadObjectParams {
  key: string;
  body: Buffer;
  contentType: string;
  cacheControl?: string;
}

export async function uploadObject(params: UploadObjectParams): Promise<{ storageKey: string; publicUrl: string }> {
  const cleanKey = params.key.replace(/^\/+/, '');
  await s3Client.send(
    new PutObjectCommand({
      Bucket: env.S3_BUCKET,
      Key: cleanKey,
      Body: params.body,
      ContentType: params.contentType,
      CacheControl: params.cacheControl ?? 'public, max-age=31536000, immutable',
    }),
  );

  return {
    storageKey: cleanKey,
    publicUrl: `${env.cdnBaseUrl}/${cleanKey}`,
  };
}

export async function deleteObject(storageKey: string): Promise<void> {
  const cleanKey = storageKey.replace(/^\/+/, '');
  await s3Client.send(
    new DeleteObjectCommand({
      Bucket: env.S3_BUCKET,
      Key: cleanKey,
    }),
  );
}
