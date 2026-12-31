import type { ActiveTab } from "../type/app.type";
import { CommentRoute, type CommentRouteProps } from "./comment.route";
import { ProductRoute, type ProductRouteProps } from "./product.route";
import { ReportRoute, type ReportRouteProps } from "./report.route";
import { StudioRoute, type StudioRouteProps } from "./studio.route";
import { SetupRoute, type SetupRouteProps } from "./setup.route";

type IndexRouteProps = {
  activeTab: ActiveTab;
  studioProps: StudioRouteProps;
  productProps: ProductRouteProps;
  commentProps: CommentRouteProps;
  reportProps: ReportRouteProps;
  setupProps: SetupRouteProps;
};

export const IndexRoute = ({
  activeTab,
  studioProps,
  productProps,
  commentProps,
  reportProps,
  setupProps,
}: IndexRouteProps) => {
  if (activeTab === "setup") {
    return <SetupRoute {...setupProps} />;
  }

  if (activeTab === "overview") {
    return <StudioRoute {...studioProps} />;
  }

  if (activeTab === "products") {
    return <ProductRoute {...productProps} />;
  }

  if (activeTab === "report") {
    return <ReportRoute {...reportProps} />;
  }

  return <CommentRoute {...commentProps} />;
};
