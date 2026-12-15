import instance from "@/hooks/initializers/useAxiosDefaults";
import env from "@/config/env";

type UpdateRolePayload = {
    name: string;
    description: string;
    permission_group_slugs: string[];
};
type Invite = {
    email: string
    name: string
}
type RoleEmailPayload = {
    email: string;
}
type InviteSupes = {
    email: string,
    name: string,
    transfer_action: string,
    new_role_id?: string,
}
type TransferSupes = {
    email: string
    transfer_action: string
    new_role_id?: string
}

export const fetchPermission = () =>
    instance.get(env.api.superadminPermissionsGroups);

export const fetchRoles = (url?: string) =>
    instance.get(url || env.api.superadminRoles);

export const updateRoles = (
    roleId: string,
    payload: UpdateRolePayload
) =>
    instance.patch(`${env.api.superadmin}roles/${roleId}/`, payload);

export const addRRoles = (
    payload: UpdateRolePayload
) =>
    instance.post(`${env.api.superadmin}roles/`, payload);

export const deleteRoles = (roleToDelete: string) => instance.delete(`${env.api.superadmin}roles/${roleToDelete}/`);
export const inviteMembers = (id: string, payload: Invite) => instance.post(`${env.api.superadmin}roles/${id}/invite/`, payload);
export const revokeInvites = (id: string, email: string | RoleEmailPayload) => {
    const payload = typeof email === "string" ? { email } : email;
    return instance.post(`${env.api.superadmin}roles/${id}/cancel-invite/`, payload);
};
export const assignUserToRole = (roleId: string, payload: RoleEmailPayload) => instance.post(`${env.api.superadmin}roles/${roleId}/assign/`, payload);
/** Remove from staff: the account is switched off (no sign-in, in no staff list);
 *  their past work stays and their open chats and tickets go back to the queue.
 *  A new invite brings them back. Super admins only. */
export const removeFromStaff = (email: string) =>
    instance.post<{ message: string; chats_returned: number; tickets_returned: number }>(`${env.api.adminStaffRemove}`, { email });
export const removeUsersFromRole = (roleId: string, payload: RoleEmailPayload) => instance.post(`${env.api.superadmin}roles/${roleId}/remove/`, payload);
export const inviteSupes = (payload: InviteSupes) => instance.post(
    `${env.api.superadmin}superadmins/invite/`,
    payload
);
export const transferSupes = (payload: TransferSupes) => instance.post(`${env.api.superadmin}superadmins/transfer/`, payload);
