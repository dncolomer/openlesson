"use client";

export interface OrgMemberRow {
  id: string;
  username: string | null;
  is_org_admin: boolean;
  created_at: string;
  plan: string;
  subscription_status: string;
  email: string | null;
}

export interface OrgMembersSectionProps {
  members: OrgMemberRow[];
  currentUserId: string | null;
  removingMember: string | null;
  changingRoleMember: string | null;
  planLabel: (plan: string) => string;
  onChangeMemberRole: (memberId: string, name: string, makeAdmin: boolean) => void;
  onRemoveMember: (memberId: string, name: string) => void;
  t: (key: string, params?: Record<string, string | number>) => string;
  classes: {
    cardClass: string;
    labelClass: string;
    dangerBtnClass: string;
    chipClass: string;
  };
}

export function OrgMembersSection({
  members,
  currentUserId,
  removingMember,
  changingRoleMember,
  planLabel,
  onChangeMemberRole,
  onRemoveMember,
  t,
  classes,
}: OrgMembersSectionProps) {
  const { cardClass, labelClass, dangerBtnClass, chipClass } = classes;
  return (
    <section className={`${cardClass} overflow-hidden`}>
      <div className="border-b border-neutral-800 px-5 py-4 sm:px-6">
        <p className={labelClass}>{t("organization.members")}</p>
        <h3 className="mt-1 text-sm font-medium text-white">
          People in this organization
        </h3>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[560px]">
          <thead>
            <tr className="border-b border-neutral-800">
              <th className="px-5 py-3 text-left font-mono text-[10px] uppercase tracking-[1.5px] text-neutral-500 sm:px-6">
                {t("organization.user")}
              </th>
              <th className="px-4 py-3 text-left font-mono text-[10px] uppercase tracking-[1.5px] text-neutral-500">
                {t("organization.plan")}
              </th>
              <th className="px-4 py-3 text-left font-mono text-[10px] uppercase tracking-[1.5px] text-neutral-500">
                {t("organization.role")}
              </th>
              <th className="px-5 py-3 text-right font-mono text-[10px] uppercase tracking-[1.5px] text-neutral-500 sm:px-6">
                {t("organization.actions")}
              </th>
            </tr>
          </thead>
          <tbody>
            {members.map((member) => (
              <tr
                key={member.id}
                className="border-b border-neutral-800/50 last:border-0 hover:bg-white/[0.02]"
              >
                <td className="px-5 py-3.5 sm:px-6">
                  <div className="text-sm text-neutral-200">
                    {member.username || member.email || t("organization.unknown")}
                  </div>
                  <div className="text-xs text-neutral-500">{member.email}</div>
                  {member.id === currentUserId && (
                    <span className="text-xs text-neutral-400">
                      {t("organization.you")}
                    </span>
                  )}
                </td>
                <td className="px-4 py-3.5 text-sm text-neutral-400">
                  {planLabel(member.plan)}
                </td>
                <td className="px-4 py-3.5">
                  {member.is_org_admin ? (
                    <span className={`${chipClass} text-white`}>
                      {t("organization.admin")}
                    </span>
                  ) : (
                    <span className="text-sm text-neutral-500">
                      {t("organization.member")}
                    </span>
                  )}
                </td>
                <td className="px-5 py-3.5 text-right sm:px-6">
                  <div className="flex flex-wrap items-center justify-end gap-2">
                    {member.id !== currentUserId ? (
                      <button
                        type="button"
                        data-org-member-role
                        onClick={() =>
                          onChangeMemberRole(
                            member.id,
                            member.username || member.email || "this user",
                            !member.is_org_admin,
                          )
                        }
                        disabled={
                          changingRoleMember === member.id ||
                          removingMember === member.id
                        }
                        className={dangerBtnClass}
                      >
                        {member.is_org_admin
                          ? t("organization.makeMember")
                          : t("organization.makeAdmin")}
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() =>
                        onRemoveMember(
                          member.id,
                          member.username || member.email || "this user",
                        )
                      }
                      disabled={
                        removingMember === member.id ||
                        changingRoleMember === member.id
                      }
                      className={dangerBtnClass}
                    >
                      {member.id === currentUserId
                        ? t("organization.leave")
                        : t("organization.remove")}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
