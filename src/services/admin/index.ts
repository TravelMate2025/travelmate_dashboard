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
/** A staff account as the delete check sees it: can_delete only when nothing is on
 *  record (no chats, tickets, bookings, Staff Activity steps or time worked). */
export type StaffAccount = {
    email: string;
    name: string;
    date_joined: string | null;
    last_login: string | null;
    can_delete: boolean;
    work: string[];
    /** Set for people already removed from staff. */
    removed_at?: string | null;
};
/** Delete a staff account that was never used for work. Super admins only;
 *  refused (400) if anything is on record. */
export const deleteStaff = (email: string) =>
    instance.post<{ message: string }>(`${env.api.adminStaffDelete}`, { email });
/** Active staff accounts with no role (they show on no role page), and people
 *  already removed from staff. */
export const fetchStaffWithoutRole = () =>
    instance.get<{ results: StaffAccount[]; removed?: StaffAccount[] }>(`${env.api.adminStaffNoRole}`);
/** For each email, whether the account can be deleted. */
export const checkStaff = (emails: string[]) => {
    const params = new URLSearchParams();
    emails.forEach((e) => params.append("email", e));
    return instance.get<{ results: Record<string, StaffAccount> }>(`${env.api.adminStaffCheck}?${params.toString()}`);
};
export const removeUsersFromRole = (roleId: string, payload: RoleEmailPayload) => instance.post(`${env.api.superadmin}roles/${roleId}/remove/`, payload);
export const inviteSupes = (payload: InviteSupes) => instance.post(
    `${env.api.superadmin}superadmins/invite/`,
    payload
);
export const transferSupes = (payload: TransferSupes) => instance.post(`${env.api.superadmin}superadmins/transfer/`, payload);
