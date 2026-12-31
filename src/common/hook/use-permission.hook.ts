import { useCallback, useMemo } from "react";
import { permissionLabels, rolePermissions, tabPermission } from "../constant/role-permission.constant";
import type { ActiveTab, MockAccount, Permission } from "../type/app.type";

type UsePermissionHookArgs = {
  currentUser: MockAccount;
  showToast: (message: string, type?: "success" | "error" | "info") => void;
  addLog: (action: string, detail: string, meta?: { result?: "success" | "error" | "info"; errorCode?: string }) => void;
};

export const usePermissionHook = ({ currentUser, showToast, addLog }: UsePermissionHookArgs) => {
  const permissions = useMemo(() => rolePermissions[currentUser.role] ?? [], [currentUser.role]);

  const can = useCallback((permission: Permission) => permissions.includes(permission), [permissions]);

  const allowedTabs = useMemo(
    () =>
      (Object.keys(tabPermission) as ActiveTab[]).filter((tab) => {
        const required = tabPermission[tab];
        return required === null || permissions.includes(required);
      }),
    [permissions]
  );

  /**
   * Wrap an action so it only runs when the current user holds `permission`.
   * Denied calls show a toast + an audit log entry instead of running.
   */
  const guard = useCallback(
    <Args extends unknown[], R>(permission: Permission, action: (...args: Args) => R) =>
      (...args: Args): R | undefined => {
        if (permissions.includes(permission)) return action(...args);

        const message = `Role ${currentUser.role} is not allowed to ${permissionLabels[permission]}.`;
        showToast(message, "error");
        addLog("Permission denied", `${currentUser.email}: ${message}`, {
          result: "error",
          errorCode: "PERMISSION_DENIED",
        });
        return undefined;
      },
    [permissions, currentUser.role, currentUser.email, showToast, addLog]
  );

  return { permissions, can, allowedTabs, guard };
};
