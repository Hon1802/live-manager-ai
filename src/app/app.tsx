import { useState } from "react";
import AppShell from "../components/AppShell";
import Toast from "../components/Toast";
import WorkspaceHeader from "../components/layout/WorkspaceHeader";
import ShopInfoPanel from "../components/layout/ShopInfoPanel";
import TopStatusBar from "../components/layout/TopStatusBar";
import { AuthRoute } from "../common/route/auth.route";
import { IndexRoute } from "../common/route/index.route";
import { useFeedbackHook } from "../common/hook/use-feedback.hook";
import { usePermissionHook } from "../common/hook/use-permission.hook";
import { useAuthHook } from "../modules/auth-page/hook/use-auth.hook";
import { useSessionLifecycleHook } from "../modules/studio-page/hook/use-session-lifecycle.hook";
import { useProductManagerHook } from "../modules/product-page/hook/use-product-manager.hook";
import { useCommentManagerHook } from "../modules/comment-page/hook/use-comment-manager.hook";
import { useShopeeLiveHook } from "../modules/studio-page/hook/use-shopee-live.hook";
import { tabPlatform } from "../common/constant/role-permission.constant";
import {
  mockAccounts,
  initialCommentsByPlatform,
  seedProducts,
} from "../common/constant/mock-data.constant";
import { shopInfoByPlatform } from "../common/constant/shop-info.constant";
import { managementPlatformOptions } from "../common/constant/management-platform.constant";
import type { ActiveTab, MockAccount, ManagementPlatform } from "../common/type/app.type";
import {
  buildCommentRouteProps,
  buildProductRouteProps,
  buildReportRouteProps,
  buildSetupRouteProps,
  buildStudioRouteProps,
} from "./util/build-route-props.util";
import {
  guardCommentActions,
  guardProductActions,
  guardSessionActions,
  guardShopeeLiveActions,
} from "./util/apply-permission.util";

export default function App() {
  const [darkMode, setDarkMode] = useState<boolean>(true);
  const { appError, setAppError, toast, logs, addLog, showToast } = useFeedbackHook();

  const auth = useAuthHook({
    mockAccounts,
    showToast,
    setAppError,
    onLoginSuccess: (account) => resetWorkspaceFor(account),
  });

  const [selectedTab, setActiveTab] = useState<ActiveTab>("overview");
  const [selectedPlatform, setManagementPlatform] = useState<ManagementPlatform>(auth.currentUser.defaultPlatform);

  function resetWorkspaceFor(account: MockAccount) {
    setManagementPlatform(account.defaultPlatform);
    setActiveTab("overview");
  }

  const permission = usePermissionHook({ currentUser: auth.currentUser, showToast, addLog });

  // Never let a user operate a platform / tab outside their account scope.
  const allowedPlatforms = managementPlatformOptions.filter((p) => auth.currentUser.platforms.includes(p));
  const managementPlatform = auth.currentUser.platforms.includes(selectedPlatform)
    ? selectedPlatform
    : auth.currentUser.defaultPlatform;
  const visibleTabs = permission.allowedTabs.filter((tab) => {
    const onlyFor = tabPlatform[tab];
    return !onlyFor || onlyFor === managementPlatform;
  });
  const activeTab: ActiveTab = visibleTabs.includes(selectedTab) ? selectedTab : "overview";
  const shopInfo = shopInfoByPlatform[managementPlatform];

  const product = useProductManagerHook({
    seedProducts,
    addLog,
    showToast,
    setAppError,
  });

  const session = useSessionLifecycleHook({
    managementPlatform,
    addLog,
    showToast,
    setAppError,
  });

  const comment = useCommentManagerHook({
    initialComments: initialCommentsByPlatform[managementPlatform],
    managementPlatform,
    currentUserEmail: auth.currentUser.email,
    addLog,
    showToast,
    setAppError,
  });

  const handleLogout = () => {
    auth.handleLogout();
    setActiveTab("overview");
  };

  const shopeeLive = useShopeeLiveHook({
    enabled: auth.isAuthenticated && managementPlatform === "Shopee",
    hostName: auth.currentUser.name,
    addLog,
    showToast,
  });

  const guardedSession = guardSessionActions(session, permission.guard);
  const guardedShopeeLive = guardShopeeLiveActions(shopeeLive, permission.guard);
  const guardedProduct = guardProductActions(product, permission.guard);
  const guardedComment = guardCommentActions(comment, permission.guard);

  const studioProps = buildStudioRouteProps({
    darkMode,
    session: guardedSession,
    product: guardedProduct,
    comment: guardedComment,
    logs,
    shopInfo,
    currentUser: auth.currentUser,
    managementPlatform,
    shopeeLive: guardedShopeeLive,
  });

  const productProps = buildProductRouteProps({
    darkMode,
    product: guardedProduct,
  });

  const commentProps = buildCommentRouteProps({
    darkMode,
    comment: guardedComment,
    session: guardedSession,
    currentUser: auth.currentUser,
    managementPlatform,
  });

  const reportProps = buildReportRouteProps(darkMode, managementPlatform);
  const setupProps = buildSetupRouteProps(darkMode, showToast, addLog);

  if (!auth.isAuthenticated) {
    return (
      <AuthRoute
        isLoggingIn={auth.isLoggingIn}
        darkMode={darkMode}
        setDarkMode={setDarkMode}
        loginForm={auth.loginForm}
        setLoginForm={auth.setLoginForm}
        onLogin={auth.handleLogin}
        loginError={auth.loginError}
      />
    );
  }

  return (
    <AppShell darkMode={darkMode}>
      <WorkspaceHeader
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        allowedTabs={visibleTabs}
        darkMode={darkMode}
        setDarkMode={setDarkMode}
        onLogout={handleLogout}
      />
      {toast ? (
        <div className="fixed right-4 bottom-4 z-50 w-[min(320px,90vw)] pointer-events-none">
          <Toast message={toast.message} type={toast.type} />
        </div>
      ) : null}

      <div className="workspace-width workspace-grid">
        <main className="min-w-0 space-y-5">
          <TopStatusBar
            darkMode={darkMode}
            sessionState={session.sessionState}
            viewers={session.realtimeMetrics.viewers}
            connectionStatus={session.streamHealth.connectionStatus}
            managementPlatform={managementPlatform}
            appError={appError}
          />

          <IndexRoute
            activeTab={activeTab}
            studioProps={studioProps}
            productProps={productProps}
            commentProps={commentProps}
            reportProps={reportProps}
            setupProps={setupProps}
          />
        </main>

        <ShopInfoPanel
          darkMode={darkMode}
          managementPlatform={managementPlatform}
          managementPlatformOptions={allowedPlatforms}
          setManagementPlatform={setManagementPlatform}
          shopInfo={shopInfo}
          currentUser={auth.currentUser}
          marketplaceShopProfile={session.marketplaceShopProfile}
          isLoadingMarketplaceShopProfile={session.isLoadingMarketplaceShopProfile}
        />
      </div>
    </AppShell>
  );
}
