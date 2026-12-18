import type { MilestoneValues, ProjectValues, TaskValues } from '@woodcraft/shared-validation';
import type { ProjectStatus, ProjectType, TaskStatus } from '@woodcraft/shared-types';
import type { WoodcraftClient } from './client';
import { AppError, check, unwrap, unwrapOne } from './errors';
import { range, searchTerm, type ListParams } from './helpers';

const PROJECT_LIST_SELECT = '*, customer:customers(id, full_name, phone, customer_code)' as const;

export function projectsService(db: WoodcraftClient) {
  return {
    async list(params: ListParams & { customerId?: string } = {}) {
      const r = range(params);
      let q = db
        .from('projects')
        .select(PROJECT_LIST_SELECT, { count: 'exact' })
        .is('deleted_at', null)
        .order('updated_at', { ascending: false })
        .range(r.from, r.to);
      if (params.status === 'ACTIVE') q = q.not('status', 'in', '(ENQUIRY,COMPLETED,CANCELLED)');
      else if (params.status) q = q.eq('status', params.status as ProjectStatus);
      if (params.customerId) q = q.eq('customer_id', params.customerId);
      const s = searchTerm(params.search);
      if (s) q = q.or(`title.ilike.%${s}%,project_number.ilike.%${s}%,site_address.ilike.%${s}%`);
      const { data, error, count } = await q;
      check(error);
      return { rows: data ?? [], count: count ?? 0, page: r.page, pageSize: r.pageSize };
    },

    async options() {
      return (
        unwrap(
          await db
            .from('projects')
            .select('id, project_number, title, customer_id, status')
            .is('deleted_at', null)
            .order('created_at', { ascending: false })
            .limit(500),
        ) ?? []
      );
    },

    async get(id: string) {
      return unwrapOne(
        await db
          .from('projects')
          .select('*, customer:customers(id, full_name, phone, email, customer_code, address_line, city)')
          .eq('id', id)
          .maybeSingle(),
      );
    },

    async create(values: ProjectValues) {
      return unwrap(
        await db
          .from('projects')
          .insert({ ...values, project_type: values.project_type as ProjectType, status: values.status as ProjectStatus })
          .select('*')
          .single(),
      );
    },

    /** Owner edits of descriptive fields. Status/progress go through updateStatus. */
    async update(id: string, values: Partial<Omit<ProjectValues, 'status' | 'customer_id'>>) {
      const { project_type, ...rest } = values;
      return unwrap(
        await db
          .from('projects')
          .update({ ...rest, ...(project_type ? { project_type: project_type as ProjectType } : {}) })
          .eq('id', id)
          .select('*')
          .single(),
      );
    },

    /** Owner or assigned staff; the server validates the coordinates. */
    async setSiteLocation(id: string, lat: number, lng: number) {
      unwrap(await db.rpc('set_project_site_location', { p_project_id: id, p_lat: lat, p_lng: lng }));
    },

    async archive(id: string) {
      unwrap(await db.from('projects').update({ deleted_at: new Date().toISOString() }).eq('id', id));
    },

    /** Server-validated status/progress change; recorded as an attributed project update. */
    async updateStatus(
      id: string,
      input: { status?: ProjectStatus | null; progress?: number | null; message?: string | null; customerVisible?: boolean; clientOpId?: string },
    ) {
      return unwrap(
        await db.rpc('update_project_status', {
          p_project_id: id,
          p_status: input.status ?? undefined,
          p_progress: input.progress ?? undefined,
          p_message: input.message ?? undefined,
          p_customer_visible: input.customerVisible ?? true,
          p_client_op_id: input.clientOpId,
        }),
      );
    },

    async updates(projectId: string, limit = 50) {
      return (
        unwrap(
          await db
            .from('project_updates')
            .select('*, author:profiles(id, full_name, role)')
            .eq('project_id', projectId)
            .order('created_at', { ascending: false })
            .limit(limit),
        ) ?? []
      );
    },

    async latestUpdates(limit = 8) {
      return (
        unwrap(
          await db
            .from('project_updates')
            .select('*, author:profiles(id, full_name, role), project:projects(id, title, project_number)')
            .order('created_at', { ascending: false })
            .limit(limit),
        ) ?? []
      );
    },

    /** Idempotent on clientOpId: replaying the same note returns the existing row. */
    async addNote(projectId: string, message: string, isCustomerVisible: boolean, clientOpId?: string) {
      if (clientOpId) {
        const existing = unwrap(await db.from('project_updates').select('*').eq('client_op_id', clientOpId).maybeSingle());
        if (existing) return existing;
      }
      return unwrap(
        await db
          .from('project_updates')
          .insert({ project_id: projectId, message, is_customer_visible: isCustomerVisible, update_type: 'NOTE', client_op_id: clientOpId })
          .select('*')
          .single(),
      );
    },

    // Milestones ---------------------------------------------------------
    async milestones(projectId: string) {
      return unwrap(await db.from('project_milestones').select('*').eq('project_id', projectId).order('sort_order').order('created_at')) ?? [];
    },
    async addMilestone(projectId: string, values: MilestoneValues, sortOrder: number) {
      return unwrap(await db.from('project_milestones').insert({ ...values, project_id: projectId, sort_order: sortOrder }).select('*').single());
    },
    async setMilestoneStatus(id: string, status: 'PENDING' | 'IN_PROGRESS' | 'DONE') {
      return unwrap(await db.from('project_milestones').update({ status }).eq('id', id).select('*').single());
    },
    async deleteMilestone(id: string) {
      unwrap(await db.from('project_milestones').delete().eq('id', id));
    },

    // Tasks --------------------------------------------------------------
    async tasks(projectId: string) {
      return (
        unwrap(
          await db
            .from('project_tasks')
            .select('*, assignee:profiles!project_tasks_assigned_to_fkey(id, full_name)')
            .eq('project_id', projectId)
            .order('status')
            .order('due_date', { nullsFirst: false }),
        ) ?? []
      );
    },
    async myTasks() {
      const { data: u } = await db.auth.getUser();
      if (!u.user) return [];
      return (
        unwrap(
          await db
            .from('project_tasks')
            .select('*, project:projects(id, title, project_number)')
            .eq('assigned_to', u.user.id)
            .neq('status', 'DONE')
            .order('due_date', { nullsFirst: false }),
        ) ?? []
      );
    },
    async addTask(projectId: string, values: TaskValues) {
      return unwrap(
        await db
          .from('project_tasks')
          .insert({ ...values, project_id: projectId, status: values.status as TaskStatus })
          .select('*')
          .single(),
      );
    },
    /**
     * With expectedUpdatedAt the update only applies if nobody changed the
     * task since it was read (offline replays never overwrite newer data).
     */
    async setTaskStatus(id: string, status: TaskStatus, expectedUpdatedAt?: string) {
      let q = db.from('project_tasks').update({ status }).eq('id', id);
      if (expectedUpdatedAt) q = q.eq('updated_at', expectedUpdatedAt);
      const rows = unwrap(await q.select('*')) ?? [];
      if (rows.length === 0) throw new AppError('CONFLICT', 'Task was changed by someone else');
      return rows[0]!;
    },
    async deleteTask(id: string) {
      unwrap(await db.from('project_tasks').delete().eq('id', id));
    },

    // Staff assignment ---------------------------------------------------
    async assignedStaff(projectId: string) {
      return (
        unwrap(
          await db
            .from('worker_assignments')
            .select('id, role_on_project, assigned_at, worker:workers(id, full_name, phone, trade, profile_id)')
            .eq('project_id', projectId)
            .is('unassigned_at', null),
        ) ?? []
      );
    },
    async assignWorker(projectId: string, workerId: string, roleOnProject?: string) {
      return unwrap(
        await db.from('worker_assignments').insert({ project_id: projectId, worker_id: workerId, role_on_project: roleOnProject ?? null }).select('*').single(),
      );
    },
    async unassign(assignmentId: string) {
      unwrap(await db.from('worker_assignments').update({ unassigned_at: new Date().toISOString() }).eq('id', assignmentId));
    },

    // Files --------------------------------------------------------------
    async files(projectId: string) {
      return unwrap(await db.from('project_files').select('*').eq('project_id', projectId).is('deleted_at', null).order('created_at', { ascending: false })) ?? [];
    },
  };
}
