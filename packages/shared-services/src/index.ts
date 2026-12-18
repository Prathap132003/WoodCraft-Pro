import type { WoodcraftClient } from './client';
import { authService } from './auth';
import { customersService, enquiriesService } from './crm';
import { projectsService } from './projects';
import { dashboardService, invoicesService, quotationsService } from './finance';
import {
  appointmentsService,
  businessService,
  designsService,
  materialRequestsService,
  measurementsService,
  notificationsService,
  staffService,
} from './operations';
import { filesService } from './files';

export { createWoodcraftClient, type WoodcraftClient } from './client';
export { AppError, check, toAppError, unwrap, unwrapOne, type AppErrorCode } from './errors';
export { queryKeys } from './query-keys';
export type { ListParams, Page } from './helpers';
export { measurementItemToRow } from './operations';

/** One object exposing every service, bound to a client. */
export function createServices(db: WoodcraftClient) {
  return {
    auth: authService(db),
    business: businessService(db),
    customers: customersService(db),
    enquiries: enquiriesService(db),
    projects: projectsService(db),
    dashboard: dashboardService(db),
    quotations: quotationsService(db),
    invoices: invoicesService(db),
    measurements: measurementsService(db),
    staff: staffService(db),
    appointments: appointmentsService(db),
    notifications: notificationsService(db),
    designs: designsService(db),
    files: filesService(db),
    materialRequests: materialRequestsService(db),
  };
}

export type Services = ReturnType<typeof createServices>;
