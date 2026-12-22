import { toMillimetres, type LengthUnit } from '@woodcraft/business-rules';
import type { MeasurementCategory, UserRole, AppointmentStatus, AppointmentType } from '@woodcraft/shared-types';
import type { AppointmentValues, DesignValues, MaterialRequestValues, MeasurementItemValues } from '@woodcraft/shared-validation';
import type { WoodcraftClient } from './client';
import { AppError, check, unwrap } from './errors';

/** Converts form input (any unit) to the database's millimetre columns. */
export function measurementItemToRow(v: MeasurementItemValues) {
  const unit = v.unit as LengthUnit;
  return {
    room: v.room,
    item_name: v.item_name,
    category: v.category as MeasurementCategory,
    input_unit: unit,
    width_mm: toMillimetres(v.width, unit),
    height_mm: toMillimetres(v.height, unit),
    depth_mm: v.depth == null ? null : toMillimetres(v.depth, unit),
    thickness_mm: v.thickness == null ? null : toMillimetres(v.thickness, unit),
    quantity: v.quantity,
    notes: v.notes,
  };
}

export function measurementsService(db: WoodcraftClient) {
  return {
    async byProject(projectId: string) {
      return (
        unwrap(
          await db
            .from('measurements')
            .select('*, items:measurement_items(*), author:profiles!measurements_created_by_fkey(full_name)')
            .eq('project_id', projectId)
            .order('taken_on', { ascending: false })
            .order('created_at', { referencedTable: 'measurement_items' }),
        ) ?? []
      );
    },

    /** Idempotent on clientOpId so offline replays never duplicate a measurement. */
    async create(projectId: string, input: { title: string; taken_on: string; notes?: string | null; clientOpId?: string }) {
      if (input.clientOpId) {
        const existing = unwrap(await db.from('measurements').select('*').eq('client_op_id', input.clientOpId).maybeSingle());
        if (existing) return existing;
      }
      return unwrap(
        await db
          .from('measurements')
          .insert({ project_id: projectId, title: input.title, taken_on: input.taken_on, notes: input.notes ?? null, client_op_id: input.clientOpId })
          .select('*')
          .single(),
      );
    },

    async addItem(measurementId: string, v: MeasurementItemValues, clientOpId?: string) {
      if (clientOpId) {
        const existing = unwrap(await db.from('measurement_items').select('*').eq('client_op_id', clientOpId).maybeSingle());
        if (existing) return existing;
      }
      return unwrap(
        await db
          .from('measurement_items')
          .insert({ ...measurementItemToRow(v), measurement_id: measurementId, client_op_id: clientOpId })
          .select('*')
          .single(),
      );
    },

    /** Optimistic concurrency: refuses to overwrite a row changed since `expectedUpdatedAt`. */
    async updateItem(id: string, v: MeasurementItemValues, expectedUpdatedAt?: string) {
      let q = db.from('measurement_items').update(measurementItemToRow(v)).eq('id', id);
      if (expectedUpdatedAt) q = q.eq('updated_at', expectedUpdatedAt);
      const rows = unwrap(await q.select('*')) ?? [];
      if (rows.length === 0) {
        throw new AppError('CONFLICT', 'Measurement was changed on another device');
      }
      return rows[0]!;
    },

    async deleteItem(id: string) {
      unwrap(await db.from('measurement_items').delete().eq('id', id));
    },

    async remove(id: string) {
      unwrap(await db.from('measurements').delete().eq('id', id));
    },
  };
}

export function staffService(db: WoodcraftClient) {
  return {
    /** Profiles in the business (owner sees all; others see the team). */
    async team() {
      return unwrap(await db.from('profiles').select('*').in('role', ['OWNER', 'STAFF']).order('full_name')) ?? [];
    },
    async allUsers() {
      return unwrap(await db.from('profiles').select('*').order('role').order('full_name')) ?? [];
    },
    async workers() {
      return unwrap(await db.from('workers').select('*').is('deleted_at', null).order('full_name')) ?? [];
    },
    async setRole(profileId: string, role: UserRole) {
      unwrap(await db.rpc('set_user_role', { p_profile_id: profileId, p_role: role }));
    },
    async setActive(profileId: string, active: boolean) {
      unwrap(await db.rpc('set_user_active', { p_profile_id: profileId, p_active: active }));
    },
    async myAssignments() {
      return (
        unwrap(
          await db
            .from('worker_assignments')
            .select('id, project:projects(id, title, project_number, status, progress_percent, site_address, customer:customers(full_name, phone))')
            .is('unassigned_at', null),
        ) ?? []
      );
    },
  };
}

export function appointmentsService(db: WoodcraftClient) {
  return {
    async range(fromIso: string, toIso: string) {
      return (
        unwrap(
          await db
            .from('appointments')
            .select('*, customer:customers(id, full_name, phone), assignee:profiles!appointments_assigned_to_fkey(id, full_name)')
            .gte('starts_at', fromIso)
            .lt('starts_at', toIso)
            .order('starts_at'),
        ) ?? []
      );
    },
    async upcoming(limit = 5) {
      return (
        unwrap(
          await db
            .from('appointments')
            .select('*, customer:customers(id, full_name, phone)')
            .gte('starts_at', new Date().toISOString())
            .in('status', ['SCHEDULED', 'CONFIRMED'])
            .order('starts_at')
            .limit(limit),
        ) ?? []
      );
    },
    async create(v: AppointmentValues) {
      return unwrap(
        await db
          .from('appointments')
          .insert({
            ...v,
            appointment_type: v.appointment_type as AppointmentType,
            status: v.status as AppointmentStatus,
            starts_at: new Date(v.starts_at).toISOString(),
            ends_at: v.ends_at ? new Date(v.ends_at).toISOString() : null,
          })
          .select('*')
          .single(),
      );
    },
    async setStatus(id: string, status: AppointmentStatus) {
      return unwrap(await db.from('appointments').update({ status }).eq('id', id).select('*').single());
    },
    async reschedule(id: string, startsAt: string, endsAt?: string | null) {
      return unwrap(
        await db
          .from('appointments')
          .update({ starts_at: new Date(startsAt).toISOString(), ends_at: endsAt ? new Date(endsAt).toISOString() : null, status: 'SCHEDULED' })
          .eq('id', id)
          .select('*')
          .single(),
      );
    },
  };
}

export function notificationsService(db: WoodcraftClient) {
  return {
    async list(limit = 50) {
      return unwrap(await db.from('notifications').select('*').order('created_at', { ascending: false }).limit(limit)) ?? [];
    },
    async unreadCount() {
      const { count, error } = await db.from('notifications').select('id', { count: 'exact', head: true }).is('read_at', null);
      check(error);
      return count ?? 0;
    },
    async markRead(id: string) {
      unwrap(await db.from('notifications').update({ read_at: new Date().toISOString() }).eq('id', id));
    },
    async markAllRead() {
      unwrap(await db.rpc('mark_all_notifications_read'));
    },
    async registerPushToken(token: string, platform: 'ios' | 'android' | 'web', deviceName?: string) {
      unwrap(await db.rpc('register_push_token', { p_token: token, p_platform: platform, p_device_name: deviceName }));
    },
    /** Subscribes to new notifications for the signed-in user. Returns an unsubscribe function. */
    subscribe(userId: string, onInsert: () => void) {
      const channel = db
        .channel(`notifications:${userId}:${globalThis.crypto.randomUUID()}`) // unique: a channel can't be re-subscribed while the old one is closing
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications', filter: `recipient_id=eq.${userId}` }, onInsert)
        .subscribe();
      return () => {
        void db.removeChannel(channel);
      };
    },
  };
}

export function designsService(db: WoodcraftClient) {
  return {
    async categories() {
      return unwrap(await db.from('design_categories').select('*').order('sort_order')) ?? [];
    },
    async list(categoryId?: string) {
      let q = db.from('designs').select('*, category:design_categories(id, slug, name_en, name_ta)').is('deleted_at', null).eq('is_published', true).order('created_at', { ascending: false });
      if (categoryId) q = q.eq('category_id', categoryId);
      return unwrap(await q) ?? [];
    },
    async favourites() {
      return unwrap(await db.from('favourites').select('design_id')) ?? [];
    },
    async toggleFavourite(designId: string, on: boolean) {
      if (on) unwrap(await db.from('favourites').insert({ design_id: designId }));
      else unwrap(await db.from('favourites').delete().eq('design_id', designId));
    },
    publicUrl(path: string) {
      return db.storage.from('designs').getPublicUrl(path).data.publicUrl;
    },

    // ---- Owner gallery management (RLS: owner of the business only) ----
    /** Every design including hidden ones (owner view). */
    async listAll() {
      return (
        unwrap(
          await db
            .from('designs')
            .select('*, category:design_categories(id, slug, name_en, name_ta)')
            .is('deleted_at', null)
            .order('created_at', { ascending: false }),
        ) ?? []
      );
    },
    async create(v: DesignValues) {
      return unwrap(await db.from('designs').insert({ ...v, is_demo: false }).select('*').single());
    },
    async update(id: string, v: Partial<DesignValues>) {
      return unwrap(await db.from('designs').update(v).eq('id', id).select('*').single());
    },
    /** Soft delete; the images are removed from storage. */
    async remove(id: string, imagePaths: string[]) {
      unwrap(await db.from('designs').update({ deleted_at: new Date().toISOString(), is_published: false }).eq('id', id));
      if (imagePaths.length) {
        const { error } = await db.storage.from('designs').remove(imagePaths);
        check(error);
      }
    },
    /** Uploads one image to the public designs bucket under <business_id>/… and returns its path. */
    async uploadImage(businessId: string, body: Blob | ArrayBuffer | Uint8Array, fileName: string, mimeType: string) {
      const ext = mimeType === 'image/png' ? 'png' : mimeType === 'image/webp' ? 'webp' : 'jpg';
      const base = fileName.replace(/\.[^.]+$/, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'design';
      const path = `${businessId}/${globalThis.crypto.randomUUID()}-${base}.${ext}`;
      const { error } = await db.storage.from('designs').upload(path, body, { contentType: mimeType, upsert: false });
      check(error);
      return path;
    },
    async removeImages(paths: string[]) {
      if (paths.length) {
        const { error } = await db.storage.from('designs').remove(paths);
        check(error);
      }
    },
  };
}

export function businessService(db: WoodcraftClient) {
  return {
    async get() {
      return unwrap(await db.from('businesses').select('id, name, tagline, phone, whatsapp, email, address_line, city, state, postal_code, logo_path').limit(1).maybeSingle());
    },
    async settings() {
      return unwrap(await db.from('business_settings').select('*').maybeSingle());
    },
  };
}

export function materialRequestsService(db: WoodcraftClient) {
  return {
    async list(projectId?: string) {
      let q = db
        .from('material_requests')
        .select('*, project:projects(id, title, project_number), requester:profiles!material_requests_requested_by_fkey(full_name)')
        .order('created_at', { ascending: false })
        .limit(100);
      if (projectId) q = q.eq('project_id', projectId);
      return unwrap(await q) ?? [];
    },
    /** Idempotent on clientOpId (safe to replay from the offline queue). */
    async create(v: MaterialRequestValues, clientOpId?: string) {
      if (clientOpId) {
        const existing = unwrap(await db.from('material_requests').select('*').eq('client_op_id', clientOpId).maybeSingle());
        if (existing) return existing;
      }
      return unwrap(await db.from('material_requests').insert({ ...v, client_op_id: clientOpId }).select('*').single());
    },
    async respond(id: string, status: 'APPROVED' | 'REJECTED' | 'FULFILLED', note?: string | null) {
      return unwrap(await db.from('material_requests').update({ status, response_note: note ?? null }).eq('id', id).select('*').single());
    },
  };
}
