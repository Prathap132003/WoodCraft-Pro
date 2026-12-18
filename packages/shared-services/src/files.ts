import { safeFileName, randomId } from '@woodcraft/shared-utils';
import type { WoodcraftClient } from './client';
import { toAppError, unwrap } from './errors';

type Body = Blob | ArrayBuffer | Uint8Array;

export interface UploadMeta {
  fileName: string;
  mimeType: string;
  sizeBytes?: number;
}

/**
 * Storage paths are `<business_id>/<project_or_enquiry_id>/<uuid>-<name>`;
 * storage RLS policies authorise on the first two segments.
 */
export function filesService(db: WoodcraftClient) {
  async function upload(bucket: string, path: string, body: Body, mimeType: string) {
    const { error } = await db.storage.from(bucket).upload(path, body, { contentType: mimeType, upsert: false });
    if (error) throw toAppError(error);
    return path;
  }

  return {
    buildPath(businessId: string, parentId: string, fileName: string, sub?: string) {
      return [businessId, parentId, sub, `${randomId()}-${safeFileName(fileName)}`].filter(Boolean).join('/');
    },

    async uploadProjectFile(
      businessId: string,
      projectId: string,
      body: Body,
      meta: UploadMeta & { kind?: 'PHOTO' | 'DOCUMENT' | 'VOICE_NOTE' | 'DRAWING'; stage?: 'REFERENCE' | 'PROGRESS' | 'COMPLETION'; caption?: string | null; isCustomerVisible?: boolean; clientOpId?: string },
    ) {
      if (meta.clientOpId) {
        const existing = unwrap(await db.from('project_files').select('*').eq('client_op_id', meta.clientOpId).maybeSingle());
        if (existing) return existing;
      }
      const path = this.buildPath(businessId, projectId, meta.fileName);
      await upload('project-files', path, body, meta.mimeType);
      try {
        return unwrap(
          await db
            .from('project_files')
            .insert({
              project_id: projectId,
              storage_path: path,
              file_name: meta.fileName,
              mime_type: meta.mimeType,
              size_bytes: meta.sizeBytes ?? null,
              kind: meta.kind ?? 'PHOTO',
              stage: meta.stage ?? 'PROGRESS',
              caption: meta.caption ?? null,
              is_customer_visible: meta.isCustomerVisible ?? true,
              client_op_id: meta.clientOpId,
            })
            .select('*')
            .single(),
        );
      } catch (e) {
        await db.storage.from('project-files').remove([path]);
        throw e;
      }
    },

    async uploadEnquiryFile(businessId: string, enquiryId: string, body: Body, meta: UploadMeta) {
      const path = this.buildPath(businessId, enquiryId, meta.fileName);
      await upload('enquiry-files', path, body, meta.mimeType);
      return unwrap(
        await db
          .from('enquiry_files')
          .insert({ enquiry_id: enquiryId, storage_path: path, file_name: meta.fileName, mime_type: meta.mimeType, size_bytes: meta.sizeBytes ?? null })
          .select('*')
          .single(),
      );
    },

    /** Short-lived signed URLs for private buckets. */
    async signedUrls(bucket: 'project-files' | 'enquiry-files' | 'receipts', paths: string[], expiresIn = 3600) {
      const result: Record<string, string> = {};
      if (paths.length === 0) return result;
      const { data, error } = await db.storage.from(bucket).createSignedUrls(paths, expiresIn);
      if (error) throw toAppError(error);
      for (const d of data ?? []) if (d.path && d.signedUrl) result[d.path] = d.signedUrl;
      return result;
    },

    async removeProjectFile(id: string) {
      unwrap(await db.from('project_files').update({ deleted_at: new Date().toISOString() }).eq('id', id));
    },
  };
}
