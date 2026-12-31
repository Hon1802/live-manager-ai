import type { ActiveTab, ManagementPlatform, Permission, UserRole } from "../type/app.type";

export const rolePermissions: Record<UserRole, Permission[]> = {
  Admin: ["controlStream", "manageProducts", "moderateComments", "viewReports"],
  Operator: ["controlStream", "manageProducts", "moderateComments", "viewReports"],
  Moderator: ["moderateComments"],
  Viewer: ["viewReports"],
};

export const permissionLabels: Record<Permission, string> = {
  controlStream: "control livestream / OBS",
  manageProducts: "manage products",
  moderateComments: "post & refresh comments",
  viewReports: "view reports",
};

/** Tab -> permission required to open it. `null` = every logged-in user. */
export const tabPermission: Record<ActiveTab, Permission | null> = {
  overview: null,
  products: "manageProducts",
  comments: "moderateComments",
  report: "viewReports",
  setup: "controlStream",
};

/** Tabs that only exist for one platform. */
export const tabPlatform: Partial<Record<ActiveTab, ManagementPlatform>> = {
  setup: "Shopee",
};
