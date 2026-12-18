import { createAdminCrudHandlers } from '@/lib/admin-api';

export const { PATCH, DELETE } = createAdminCrudHandlers({
  table: 'contact_messages',
  allowedFields: ['status', 'admin_note'],
  allowCreate: false,
});
