import SetupPage from "../../pages/setup-page";
import type { SetupPageProps } from "../../modules/setup-page/interface/setup-page.interface";

export type SetupRouteProps = SetupPageProps;

export const SetupRoute = (props: SetupRouteProps) => {
  return <SetupPage {...props} />;
};
